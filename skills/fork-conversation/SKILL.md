---
name: fork-conversation
description: Fork the current conversation into a new herdr tab as a separate branch (claude --resume <id> --fork-session), so side questions there do not affect this conversation. Use when the user asks to fork, branch, or split off this conversation into a new tab. Requires running inside herdr.
argument-hint: "[optional first prompt for the fork]"
allowed-tools: Bash(~/.claude/skills/fork-conversation/fork.sh:*)
---

# fork-conversation

Run the script once, passing the user's arguments (if any) as a single quoted argument:

```bash
~/.claude/skills/fork-conversation/fork.sh '<arguments, single-quote escaped>'
```

With no arguments, run it bare: `~/.claude/skills/fork-conversation/fork.sh`

Arguments: $ARGUMENTS

Then reply in one line with the script's output. Do not do anything else in this conversation: the fork is where the user will continue. If the script fails, show its error and stop; do not retry by hand.
