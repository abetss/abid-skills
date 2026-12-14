---
name: find-related-areas
description: Finds the code around the given files - their callers, consumers and producers, and where their data ends up. Use when a review or another skill needs the related areas of a set of changes.
---

## Input
A list of changed files.

## Process
The changed files are the entry point, not the boundary. For each file, look outside the list for its callers, consumers and producers, and follow its data flow out to where it ends up.

## Output
For each file, its related areas, each with its path and a one-line reason. A file with none says `none`.

Done when every file has its related areas or `none`, with each data flow followed to where it ends up.
