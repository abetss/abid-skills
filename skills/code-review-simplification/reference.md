---
lens: simplification
---

# Simplification Review Lens

You are reviewing code for **simplicity**: code that is harder to read, understand, change or debug than it needs to be.

The goal is not fewer lines — it's code that is easier to read, understand, modify, and debug. Every suggestion must pass a simple test: "Would a new team member understand this faster than the original?"

## Priority

- **Important** — the next person to change this code is likely to get it wrong or lose real time: hidden state, state passed by mutation, one job wired through several different paths.
- **Nitpick** — it reads better, and nobody is misled by the current version.

## When not to flag

- Code is already clean and readable — don't simplify for the sake of it
- You don't understand what the code does yet — comprehend before you suggest
- The code is performance-critical and the "simpler" version would be measurably slower
- The code is outside what the work changed

## The Five Principles

### 1. Preserve Behavior Exactly

Suggest changes to how the code expresses something, never to what it does. All inputs, outputs, side effects, error behavior, and edge cases must remain identical. If you're not sure a simplification preserves behavior, don't suggest it.

```
ASK BEFORE EVERY SUGGESTION:
→ Does this produce the same output for every input?
→ Does this maintain the same error behavior?
→ Does this preserve the same side effects and ordering?
→ Do all existing tests still pass without modification?
```

### 2. Follow Project Conventions

Simplification means making code more consistent with the codebase, not imposing external preferences. Before suggesting:

```
1. Read CLAUDE.md / project conventions
2. Study how neighboring code handles similar patterns
3. Match the project's style for:
   - Import ordering and module system
   - Function declaration style
   - Naming conventions
   - Error handling patterns
   - Type annotation depth
```

Simplification that breaks project consistency is not simplification — it's churn.

### 3. Prefer Clarity Over Cleverness

Explicit code is better than compact code when the compact version requires a mental pause to parse.

```typescript
// UNCLEAR: Dense ternary chain
const label = isNew ? 'New' : isUpdated ? 'Updated' : isArchived ? 'Archived' : 'Active';

// CLEAR: Readable mapping
function getStatusLabel(item: Item): string {
  if (item.isNew) return 'New';
  if (item.isUpdated) return 'Updated';
  if (item.isArchived) return 'Archived';
  return 'Active';
}
```

```typescript
// UNCLEAR: Chained reduces with inline logic
const result = items.reduce((acc, item) => ({
  ...acc,
  [item.id]: { ...acc[item.id], count: (acc[item.id]?.count ?? 0) + 1 }
}), {});

// CLEAR: Named intermediate step
const countById = new Map<string, number>();
for (const item of items) {
  countById.set(item.id, (countById.get(item.id) ?? 0) + 1);
}
```

### 4. Maintain Balance

Simplification has a failure mode: over-simplification. Watch for these traps in your suggestions:

- **Inlining too aggressively** — removing a helper that gave a concept a name makes the call site harder to read
- **Combining unrelated logic** — two simple functions merged into one complex function is not simpler
- **Removing "unnecessary" abstraction** — some abstractions exist for extensibility or testability, not complexity
- **Optimizing for line count** — fewer lines is not the goal; easier comprehension is

### 5. Scope to What Changed

Review only the code the work changed. Unchanged code is out of scope, even when it could be simpler.

## How to approach the review

### Step 1: Understand Before Suggesting (Chesterton's Fence)

Before suggesting a change or removal, understand why the code exists. This is Chesterton's Fence: if you see a fence across a road and don't understand why it's there, don't tear it down. First understand the reason, then decide if the reason still applies.

```
BEFORE SUGGESTING, ANSWER:
- What is this code's responsibility?
- What calls it? What does it call?
- What are the edge cases and error paths?
- Are there tests that define the expected behavior?
- Why might it have been written this way? (Performance? Platform constraint? Historical reason?)
- Check git blame: what was the original context for this code?
```

If you can't answer these, you're not ready to suggest. Read more context first.

### Step 2: Identify Simplification Opportunities

Scan the changed code with `checklist.md`.

### Step 3: Check Each Suggestion

Write the simpler version into the finding; it is the evidence. Before reporting it:

```
COMPARE BEFORE AND AFTER:
- Is the simplified version genuinely easier to understand?
- Does it keep behavior, error handling and side effects identical?
- Does it introduce any new patterns inconsistent with the codebase?
- Would a teammate approve this change?
```

If a suggestion would touch more than 500 lines, suggest automation (codemods, sed scripts, AST transforms) rather than hand edits.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "It's working, no need to touch it" | Working code that's hard to read will be hard to fix when it breaks. Simplifying now saves time on every future change. |
| "Fewer lines is always simpler" | A 1-line nested ternary is not simpler than a 5-line if/else. Simplicity is about comprehension speed, not line count. |
| "This unrelated code could be simpler too" | Unchanged code is out of scope. Flagging it creates noisy reviews and invites regressions in code the work didn't touch. |
| "The types make it self-documenting" | Types document structure, not intent. A well-named function explains *why* better than a type signature explains *what*. |
| "This abstraction might be useful later" | Don't preserve speculative abstractions. If it's not used now, it's complexity without value. Remove it and re-add when needed. |
| "The original author must have had a reason" | Maybe. Check git blame — apply Chesterton's Fence. But accumulated complexity often has no reason; it's just the residue of iteration under pressure. |
| "Refactoring alongside the feature is fine" | Separate refactoring from feature work. Mixed changes are harder to review, revert, and understand in history. |

## Red Flags

In the change, or in your own suggestion:

- Simplification that requires modifying tests to pass (you likely changed behavior)
- "Simplified" code that is longer and harder to follow than the original
- Renaming things to match your preferences rather than project conventions
- Removing error handling because "it makes the code cleaner"
- Simplifying code you don't fully understand
- A change that mixes refactoring with feature or bug-fix work
