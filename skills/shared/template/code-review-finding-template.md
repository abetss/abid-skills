## Meta
### What belongs in your report
The work you review is the files you were given, and the scope when one is named.

Findings whose claim is about your responsibility. You are the only reviewer of it on this work: what you miss there, nobody catches, so go as deep as it needs. What you notice outside your responsibility stays out of the report.

### TL;DR and In depth
The person reading your finding has not read the work and does not know this code. They come to understand the finding from it alone.

`TL;DR` says what goes wrong and for whom, in two or three sentences.

`In depth` shows it, in this order:
1. The flow today, as a diagram, when the problem sits in a flow. Say in a line what this code is for and what any term means that the reader needs.
2. One concrete object moving through that flow: real names and values at each step.
3. The issue: what goes wrong or is missing, with file and line, shown on the same object.
4. One or two better alternatives. Each has its explanation, its precedent, its own diagram or the same object after the change, and what it costs.

A diagram is boxes and arrows that show what talks to what, or what happens in what order, drawn in text so it reads in a terminal. An example shows data and need not be sentences. Depth follows the finding: a Nitpick is usually the issue and the change in a few lines.

A worked finding in this shape: `code-review-finding-example.md`, next to this file. Its shape is what carries over; its content belongs to one review.

### Evidence bars
- **Confirmed**: you can walk it through: input X reaches Y, and the result is Z. The walkthrough is the evidence; Z is what's at stake.
- **Unconfirmed**: a known problem class is present and you searched for its defense without finding it. Say where you looked. What's at stake is the class's typical impact.

### Precedent
Measure the work against what the codebase does today. A guide or checklist can describe more than the codebase does; what goes beyond today's practice is a proposal, not a defect of the work.

Before you suggest a change, look for its precedent: where the codebase already does it. Look as widely as the suggestion reaches. A suggestion about one function is checked in its module; a suggestion about how services talk to each other is checked across the services, beyond the files under review.

The finding says what you found:
- **Done somewhere**: point to where, so the author has something to follow.
- **Done nowhere**: it can still be suggested. Say it would be the first, and where you looked.
- **Pre-existing**: the problem was there before the work. Say so, and say what the work adds to it.

### Priority
What kind of finding it is: normal feedback or nitpicking. You are the specialist for your responsibility, so the priority you set is the one the user reads.
- **Important**: normal feedback. A problem, a risk, or an improvement in what the work does, promises, exposes or costs, or in how it is built.
- **Nitpick**: nitpicking. Polish where the work is right either way, such as style, a name, wording or layout. Fine to leave.

The kind of finding sets the level, whatever its size. A problem or a risk is Important however rare its path and however small its fix: a Nitpick tells the author they can leave it.

Your lens's own reference says which of these levels it uses and what each means for your responsibility: set the level from it.

### Author's call
Separate from priority. `yes` when whether or how to act depends on something only the author or the owner of the work knows: their intent, a rule nobody wrote down, a trade-off that is theirs to make. Set the priority by what happens if your reading is right, and say what they have to decide.

### Comment
For a finding on someone else's work: the comment to post on it.
- **Version 1** is direct: what is wrong and what to change.
- **Version 2** is a question that gives the author the benefit of the doubt, even though the answer is known. Write it when the point can be put as a question.
- A comment claims only what your evidence proves, worded no stronger than that.
- A comment makes sense read alone: it may be posted beside other comments on the same code.
- A comment keeps the finding's precedent, because the author reads it without the finding: it names a pre-existing problem as pre-existing, and an ask the codebase does not do yet as new.
- A comment for a Nitpick starts with `Nit:`.
- When showing the code makes the ask clearer, put it under the comment as `Something like this:` with the code, so it can be posted with the comment or left out.

## template (copy what is under here)
---
base-commit: {value}
head-commit: {value}
revision: {value}
lens: {lens name}
model: {model name - effort}
reviewed-scope:
- {file path}
- {file path}
- {maybe a url to a document}
- ...
context: (only if context was important for this review)
- {any file that adds context about requirements, design, decisions etc}
- ...
---

### <the claim: what is wrong, in one line>

{Important | Nitpick} · Author's call: {no | yes: what they have to decide} · {Confirmed | Unconfirmed}

Where: {`path/to/file.py:120-134` on the head commit, every location involved}

#### TL;DR

{two or three sentences: what goes wrong, and for whom}

#### In depth

**The flow today.** {a line on what this code is for, and any term the reader needs}

{the flow as a diagram, when the problem sits in a flow}

**One {object} moving through it.**

{real names and values at each step of the flow}

**The issue.** {what goes wrong or is missing, with file and line: the walkthrough (Confirmed), or where you searched for the defense and what you found (Unconfirmed)}

{the same object, showing what goes wrong}

**Better: {the change}.** {why it is better, its precedent, and what it costs}

{its diagram, or the same object after the change; code when it is a few lines}

**Or: {a second change}.** (when there is a real alternative)

{...}

#### Comment

(on someone else's work)

Post at: {`path/to/file.py:120` on the head commit | a reply in an existing thread | a general comment}

- **Version 1:** {direct}

- **Version 2:** {question}

Something like this: (when showing the code makes the ask clearer)

{the code}
