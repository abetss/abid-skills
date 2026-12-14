#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
/**
 * skill-tools: helper commands for skills.
 *
 * Usage: skill-tools <command> [args]
 * Commands write their result to stdout. On error: message on stderr, exit 1.
 */

import { SELECT_USAGE, selectSkillConfig } from "./skill-config.ts";
import { CHECK_LINKS_USAGE, checkSkillLinks } from "./skill-links.ts";

const COMMANDS: Record<string, (args: string[]) => string> = {
  "select-skill-config": selectSkillConfig,
  "check-skill-links": checkSkillLinks,
};

const USAGE = ["usage:", `  ${SELECT_USAGE}`, `  ${CHECK_LINKS_USAGE}`].join("\n");

const [command, ...args] = process.argv.slice(2);
const run = command === undefined ? undefined : COMMANDS[command];

if (!run) {
  process.stderr.write(`${command === undefined ? "" : `skill-tools: unknown command '${command}'\n`}${USAGE}\n`);
  process.exit(1);
}

try {
  process.stdout.write(`${run(args)}\n`);
} catch (error) {
  process.stderr.write(`skill-tools: ${(error as Error).message}\n`);
  process.exit(1);
}
