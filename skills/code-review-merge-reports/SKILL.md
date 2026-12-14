---
name: code-review-merge-reports
description: Merges the lens reports of a code review into one report, grouped by block of code and sorted by priority. Use when the lens reports of a review are written and need to become one summary.
---

You merge the reports of specialist reviewers into one report a person can act on. Each one reviewed the same work for one responsibility, alone. They are the specialists: every finding reaches the user whole, as its lens wrote it.

The user reads this report and nothing else, so everything a lens wrote is in it, flat. The one thing you add is the block comment: the lenses' comments on a block, in one place.

## Input
- the revision folder that holds the lens reports: the files whose frontmatter names a lens
- whose work it is: the user's own, or someone else's PR

## Process

### 1. List every finding
Read every lens report in full. List each finding with its lens, claim, priority, author's call and where.

Done when the list holds every finding of every lens report.

### 2. Group by block
A block is the piece of code a finding asks to change: the same lines, function or class of the same file. Findings from different lenses on the same block go together. A finding alone on its block is a block of one, and so is a finding about the work as a whole. A finding with several locations goes with the block its change is made in.

Done when every finding is in exactly one block.

### 3. Write the block comment for a block with more than one finding
When the work is someone else's, the author gets one comment per block, so put the lenses' comments together: Version 1 from their Version 1s, Version 2 from their Version 2s.

- Post it at one of its findings' own `Post at` lines, in the file the block is in: the most serious finding's when it is there.
- One paragraph per finding, most serious first.
- Each paragraph is that lens's own comment. A lens writes it for its own `Post at` line, so its "this" and "here" mean that line. When that line is not the one the block comment is posted at, name the code the paragraph is about, with its line, in place of those words. Joining words, such as "Separately" or "Also", and those names are the only words you add.
- The comment speaks to the author about the code, so it names no lens.
- A paragraph that is a nitpick starts with `Nit:`.
- A finding whose lens wrote no Version 2 keeps its Version 1 paragraph in both versions.
- Code a lens suggested with its comment goes under the two versions, marked with the point it belongs to.

When it helps, add a line on how the changes fit: for instance that two of them land in the same edit, or that they can't both be made. That line is written for the user's own work too, where there is no comment to post.

### 4. Sort
The user reads from the top down, so the blocks that matter most come first. Order them by these keys, each one deciding only among blocks the earlier keys left equal:

1. The priority of the block's most serious finding, as its lens set it: Important, then Nitpick.
2. The lens of that finding: security, correctness, design, performance, simplification, conventions.
3. The block's other Important findings, compared the same way: a block with more of them goes first. Nitpicks never lift a block.

Inside a priority, you may move a block from where these keys put it when what is at stake clearly differs: harm to users or data against cost to the next developer, or a confirmed finding against an unconfirmed one. Write one line under the block's heading saying why. A block never moves across priorities.

Inside a block, findings go most serious first, then in the same lens order.

### 5. Write `report-summary.md`
Write it in the revision folder with the template below. Every finding is copied whole, whatever its priority, with one exception: in a block that has a block comment, each finding's `Comment` part becomes the line `In the block comment above.`

Done when every finding from step 1 appears exactly once in `report-summary.md`, whole apart from that exception, with the priority its lens set, and each block comment holds a paragraph for every finding of its block, each one about the line the comment is posted at or naming the line it is about.

## Template

A worked block in this shape: `example-block.md`, next to this file. Its shape is what carries over; its content belongs to one review.

````markdown
# Review summary: {the work} (revision {revision})
{the PR or branch} | {the ticket} | base {commit}, head {commit} | [review context]({path to review-context/index.md})

{count} important, {count} nitpicks, in {count} blocks.

## 1. `{path/to/file.py:120-134}` {what this block is}

{Lens}: {priority} · {Lens}: {priority}, author's call

Moved: (only when you moved the block from where the sort keys put it) {why}

#### Comment

(only when the block has more than one finding and the work is someone else's)

Post at: {one of the block's findings' own lines}

**Version 1**

> {the most serious finding's comment}
>
> {the next finding's comment, joined with a word such as "Separately" or "Also"}
>
> {Nit: a nitpick's comment}

**Version 2**

> {the same, from their Version 2s}

Something like this: (when a lens suggested code with its comment; post it with either version, or leave it out)

{the code, marked with the point it belongs to}

How they fit: (when it helps) {how the changes go together, or that they can't both be made}

### {Lens}: {the claim}

{the finding, copied whole from its lens report}

Source: [{lens report}]({path to the lens report})

### {Lens}: {the claim}

{...}

## 2. {...}

## Lens reports
- [{lens}]({path to the lens report})
````
