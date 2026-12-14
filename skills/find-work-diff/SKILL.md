---
name: find-work-diff
description: Finds the changes under review. Use when a review or another skill needs the changed files of the work.
---

If this is the first revision, the changes are the commits on the branch that are not in origin. For someone else's PR, they are the PR's commits against its target branch.

If this is a later revision, the changes are the commits after the head commit of the last revision. Find the last revision from the `{review folder}/{revision}/{title of report}.md` path template.

## Output
- review folder: `REVIEW_FOLDER`, see `../shared/variables.md`
- base commit
- head commit
- revision: 1 for the first, otherwise the last revision plus one
- the changed files

Done when every changed file between the base and head commits is listed.
