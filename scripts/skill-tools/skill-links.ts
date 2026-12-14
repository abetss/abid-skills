/**
 * Check that markdown links in skill files point to files that exist.
 *
 * Paths resolve the way Claude Code reads them:
 *   relative               - from the folder of the file that contains the link
 *   ${CLAUDE_PROJECT_DIR}  - the folder that holds .claude/
 *   ${CLAUDE_SKILL_DIR}    - the nearest folder above the file that has a SKILL.md
 * Skipped: web links (http:, mailto:, ...), #anchor-only links, links inside code.
 * Anchors (#section) are not checked, only the file.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export const CHECK_LINKS_USAGE = "skill-tools check-skill-links [path ...]   (default: the nearest .claude/skills)";

// [text](target) or ![alt](target), with an optional "title". Target may be wrapped in <>.
const LINK = /!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+["'][^)]*)?\)/g;
const INLINE_CODE = /(`+)[\s\S]*?\1/g;
const FENCE = /^\s*(```|~~~)/;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const SKIP_DIRS = new Set(["node_modules", ".git"]);

type Broken = { file: string; line: number; target: string; problem: string };

function findDefaultRoot(): string {
  for (let dir = process.cwd(); ; dir = dirname(dir)) {
    const skills = join(dir, ".claude", "skills");
    if (existsSync(skills)) return skills;
    if (dirname(dir) === dir) throw new Error(`no .claude/skills found above ${process.cwd()}\nusage: ${CHECK_LINKS_USAGE}`);
  }
}

function markdownFiles(path: string): string[] {
  if (!existsSync(path)) throw new Error(`${path} not found`);
  if (statSync(path).isFile()) return path.endsWith(".md") ? [path] : [];
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => !SKIP_DIRS.has(entry.name))
    .flatMap((entry) => markdownFiles(join(path, entry.name)));
}

function projectDir(file: string): string | undefined {
  const marker = `${sep}.claude${sep}`;
  const index = file.lastIndexOf(marker);
  return index === -1 ? undefined : file.slice(0, index);
}

function skillDir(file: string): string | undefined {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (existsSync(join(dir, "SKILL.md"))) return dir;
    if (dirname(dir) === dir) return undefined;
  }
}

/** Returns a problem description, or undefined when the link is fine or not checked. */
function checkTarget(rawTarget: string, file: string): string | undefined {
  const target = rawTarget.replace(/^<|>$/g, "");
  const pathPart = target.split("#")[0] ?? "";
  if (pathPart === "" || SCHEME.test(pathPart)) return undefined;

  let path: string;
  try {
    path = decodeURIComponent(pathPart);
  } catch {
    path = pathPart;
  }

  if (path.includes("${CLAUDE_PROJECT_DIR}")) {
    const project = projectDir(file);
    if (!project) return "${CLAUDE_PROJECT_DIR} used outside a .claude folder";
    path = path.replaceAll("${CLAUDE_PROJECT_DIR}", project);
  }
  if (path.includes("${CLAUDE_SKILL_DIR}")) {
    const skill = skillDir(file);
    if (!skill) return "${CLAUDE_SKILL_DIR} used in a file with no SKILL.md above it";
    path = path.replaceAll("${CLAUDE_SKILL_DIR}", skill);
  }
  const unknown = /\$\{[^}]*\}/.exec(path);
  if (unknown) return `unknown variable ${unknown[0]}`;

  const resolved = isAbsolute(path) ? path : resolve(dirname(file), path);
  return existsSync(resolved) ? undefined : `not found: ${resolved}`;
}

function checkFile(file: string): { links: number; broken: Broken[] } {
  let links = 0;
  const broken: Broken[] = [];
  let inFence = false;
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((text, index) => {
      if (FENCE.test(text)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      for (const match of text.replace(INLINE_CODE, "").matchAll(LINK)) {
        const target = match[1] ?? "";
        links += 1;
        const problem = checkTarget(target, file);
        if (problem) broken.push({ file, line: index + 1, target, problem });
      }
    });
  return { links, broken };
}

/** Check links in the given files/folders; throws with the list when any are broken. */
export function checkSkillLinks(args: string[]): string {
  const roots = (args.length > 0 ? args : [findDefaultRoot()]).map((path) => resolve(path));
  const files = roots.flatMap(markdownFiles);

  let links = 0;
  const broken: Broken[] = [];
  for (const file of files) {
    const result = checkFile(file);
    links += result.links;
    broken.push(...result.broken);
  }

  if (broken.length > 0) {
    const show = (file: string) => {
      const rel = relative(process.cwd(), file);
      return rel.startsWith("..") ? file : rel;
    };
    const lines = broken.map((b) => `  ${show(b.file)}:${b.line}: ${b.target}\n      ${b.problem}`);
    throw new Error(`${broken.length} broken link(s) out of ${links} in ${files.length} files:\n${lines.join("\n")}`);
  }
  return `${links} links in ${files.length} files: all OK`;
}
