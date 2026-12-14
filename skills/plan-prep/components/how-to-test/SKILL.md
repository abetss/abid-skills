# What to test

> Define all the test cases and how this work can be verified, whether they are manual or automatic.

## Need

Surface every "when X happens, expect Y" scenario from requirements and any available desired-flow designs, so that:
- Missing requirements are caught before implementation begins
- Edge cases shape the design, not just the testing
- Implementers know exactly what success looks like for every path


## Process

### Step 1: Write down cases

Write down all the cases. You can mark which ones are code test adn which ones need to verified manually.



### Step 2: Present items needing user input

Present ONLY:
- Scenarios marked `[NEEDS DECISION]`
- Missing requirements discovered
- Architecture points surfaced

```
**Items needing your input:**

**Needs Decision ([N]):**
- [NEEDS DECISION] When [condition], expect [???] — [why this is ambiguous]

**Missing Requirements ([N]):**
- [description of undefined behavior]

**Architecture Points ([N]):**
- [description] — multiple decent approaches exist

Everything else has been written to plan-prep.md.
```

## Key Principles

- **Verifiable from the consumer** — Observable outcomes only. If you can't verify it without checking the database, rewrite it.
- **AI-driven** — Write all scenarios autonomously. Only involve the user for genuine ambiguity.

## Output

Document in the `## What to test` section of `plan-prep.md`:

```markdown
## What to test

### Flow: [Name]

**Happy Path:**
- When [action], expect [observable outcome] [code]
...
- When [action], expect [observable outcome] [manual]

**Edge Cases:**
- When [boundary condition], expect [observable behavior] [code]

**Error States:**
- When [failure condition], expect [what user sees][code]

**Permissions:**
- When [wrong role does action], expect [what user sees][code]

**Data States:**
- When [empty collection], expect [what user sees] [code]

**Accessibility:** (if UI work)
- When [keyboard/screen reader action], expect [accessible behavior] [code]

... and more categories if needed per cases

---

(Repeat for each flow)



### Decisions Needed
- [NEEDS DECISION] [scenario] — [why ambiguous]

### Architecture Points Surfaced
- [topic] — [brief description]
```
