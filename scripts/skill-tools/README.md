# skill-tools

CLI for skills. Needs Node.js 22.18 or later, which runs the `.ts` files directly.

Setup once per machine, in this folder: `npm install && npm run link`. This links `skill-tools` into `~/.local/bin`, which must be on your `PATH`.

## Skill config

A skill can have an `agents-config.yaml` next to its `SKILL.md`:

```yaml
config:
  engagement:
    value: ai-leads
    precedence: flexible   # absolute: never changes | flexible: a caller can change it
    enforce_lower: true    # true: force this value on skills I call
```

## Rules

- A skill passes its values down to the skills it calls. Only values; `precedence` and `enforce_lower` never pass down or change.
- A called skill takes the caller's value when:
  - it has no value for that key, or
  - the caller enforces it and the called skill is `flexible`.
- Otherwise the called skill keeps its own value. An `absolute` value never changes.
- A value a skill got from its caller but doesn't set itself is passed on not enforced.

## Use in a skill

```markdown
---
arguments: [config_override]
allowed-tools: Bash(skill-tools *)
---

My config: !`skill-tools select-skill-config ${CLAUDE_SKILL_DIR} "$config_override"`
```

- `select-skill-config` prints the skill's config: `key=value:mode,...` (`--key <key>` prints one value).
- The skill reads its values from it, and passes the same string as `config_override` when it calls another skill.
- `mode` is the skill's own `enforce_lower`: `enforce` or `default`.
- Keep `config_override` as the last argument.

## Check links

`skill-tools check-skill-links [path ...]` checks that markdown links in `.md` files point to files that exist. Default: the nearest `.claude/skills`.

- Relative links resolve from the file they're in. `${CLAUDE_PROJECT_DIR}` and `${CLAUDE_SKILL_DIR}` resolve as Claude Code fills them in.
- Skips web links, `#anchor`-only links and links inside code. Doesn't check anchors.
- Lists broken links and exits 1 if any.
