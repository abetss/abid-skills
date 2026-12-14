# CLAUDE.md

## What this repo is

A flat collection of Claude Code skills plus the helper scripts they call. People install a skill by symlinking or copying its folder into `~/.claude/skills/`. There is no plugin manifest or marketplace, and nothing to build.

## Layout

```text
skills/<skill>/SKILL.md   # one folder per skill; may hold references/, scripts/, templates/, agents-config.yaml
skills/shared/            # files several skills read through ../shared/ (not a skill, no SKILL.md)
scripts/                  # CLIs skills call: skill-tools (skill config, link check), bb-get (Bitbucket reads)
agents-config.yaml        # project-level skill config
v1/                       # read-only snapshot of the v1 release (also the `v1` branch); never edit
workflows/                # cheat sheets written for the v1 skills
```

## Writing a skill

- Load the `writing-for-agents` skill (`skills/writing-for-agents/`) before writing or substantially editing a SKILL.md.
- The folder name equals the `name:` in the frontmatter. Frontmatter needs `name:` and `description:`, with no angle brackets in the description.
- Link other files with plain relative Markdown links (`../shared/variables.md`) and forward slashes. Each skill must work from any machine, so no absolute paths and no employer- or project-specific material.
- A skill's config lives in an `agents-config.yaml` next to its SKILL.md and is read with `skill-tools select-skill-config`; the rules are in `scripts/skill-tools/README.md`.

## Validate

```bash
python3 v1/meta-skilling/skills/skill-creating/scripts/validate.py skills/<skill>
```

Exit 0 is clean (warnings allowed), 1 is errors. `skills/shared/` always fails the SKILL.md check; that is expected.

## Commits

Prefixes `feat:` / `fix:` / `chore:`, third-person present tense ("adds", not "added").
