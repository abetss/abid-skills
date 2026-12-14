---
name: find-conventions
description: Maps files to the conventions that apply to them. Use when a review or another skill needs the conventions for a set of files.
---

## Input
A list of files.

## Process
1. Read the conventions table of contents: `${CLAUDE_PROJECT_DIR}/.claude/context/convensions/table-of-content.md`
2. For each file, decide from the convention summaries which conventions relate to it: its path and type, and what the file does. Open a convention when its summary alone doesn't settle it.

## Output
For each file, the conventions that apply, each with its path and a one-line reason. A file with none says `none`.

Done when every file has its conventions or `none`.
