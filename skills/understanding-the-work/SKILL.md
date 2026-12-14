---
name: understanding-the-work
description: To ensure the full scope and everything about the work is understood and aligned; user when starting a work
---
# Understanding What Needs to Be Done

> Know what we're building before anything else.

## Need

Fully understand the scope, intent, and constraints of the work so that every subsequent component is grounded in a clear picture of what we're trying to achieve.

## Methods

- **Read requirements.md** — Understand the feature, acceptance criteria, business rules, constraints
- **Ask clarifying questions** — Surface ambiguities, missing information, unclear acceptance criteria
- **Push back on requirements** — Flag requirements that seem problematic, contradictory, or unnecessarily complex
- **Research** — with subagents Look into unfamiliar domains, technologies, or patterns mentioned in the requirements
- **Engineer brings knowledge** — Apply technical knowledge to interpret requirements and identify implications

## Process

### Step 1: Read everything provided

Read the requirement
Read the given requirement (ex: `requirements.md`, ticket, or user ask )

Take note of:
- What is the feature trying to achieve for the user?
- What are the acceptance criteria?
- What constraints exist (technical, business, compliance)?
- What is NOT specified that should be?

Read the related work
- If the ticket is part of an epic, the remianing tickets
- if there are spec related to this work wither local or in claud fine and read them


### Step 2: Summarize understanding

Present to user:

```
Here's my understanding of what needs to be done:

**Feature:** [one-line summary]
**Goal:** [what this achieves for the user]
**Scope:** [what's in and out of scope]

**Key requirements:**
- [requirement 1]
- [requirement 2]
- ...

**Design artifacts:** (or "none" if no design artifacts found)

**[Sub-feature name]**
- [design-discovery-result.md](./sub-feature/design-discovery-result.md): [one-line description of what it defines]
- [view-model-props.md](./sub-feature/view-model-props.md): [one-line description of UI data contracts]
- [requirements.md](./sub-feature/requirements.md): [one-line description]
- [any other file found](./path): [one-line description]

(repeat for each design folder found)

**Open questions:**
- [anything unclear, ambiguous, or missing]

**Concerns / pushback:**
- [anything that seems problematic]

Does this match your understanding? Anything to correct or add?
```

**Get user approval**.

If the caller says to run without the user, don't wait for approval: write the open questions and concerns into the output and carry on.


## Output

Document in `understanding-the-work.md`:

```markdown
# Understanding the Work: [Feature Name]

## Understanding What Needs to Be Done

**Feature:** [summary]
**Goal:** [user-facing goal]
**Scope:** [in/out]

**Requirements:**
- [requirement 1]
- [requirement 2]

**Design Artifacts:** (or "none" for backend-only work)

**[Sub-feature name]**
- [design-discovery-result.md](./sub-feature/design-discovery-result.md): [one-line description of what it defines]
- [view-model-props.md](./sub-feature/view-model-props.md): [one-line description of UI data contracts]
- [requirements.md](./sub-feature/requirements.md): [one-line description]
- [any other file found](./path): [one-line description]

(repeat for each design folder found)

**Clarifications Resolved:**
- [question] → [answer]

**Open questions:**
- [anything unclear, ambiguous, or missing]

**Concerns / pushback:**
- [anything that seems problematic]
```
