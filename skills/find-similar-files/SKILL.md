---
name: find-similar-files
description: Finds existing files in the repository that do the same job as the given files. Use when a review or another skill needs examples of how the repository already does something.
---

## Input
A list of files.

## Process
Send `Explore` subagents in parallel, grouping files from the same area into one subagent. Each one finds, for its files, the closest existing files in the repository: same job, layer, framework and directory. Files in the input list are not examples of each other.

## Output
For each file, its similar files, each with its path and a one-line reason. A file with none says `none`.

Done when every file has its similar files or `none`.
