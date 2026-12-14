---
lens: correctness
purpose: Full taxonomy of product-correctness concerns. Use as a lens, not a to-do list. The reviewer reads this, then decides which categories apply based on the diff, task intent, and product domain.
---

# Correctness reviewer checklist

This is the superset of correctness concerns for a typical full-stack product. The reviewing agent reads through it and applies judgment:

- Skip categories the diff doesn't touch
- Go deep on categories the diff is centered on
- Look opportunistically at categories adjacent to the diff
- Flag gaps where a category *should* apply to the feature but isn't addressed in code

Stack markers: `[H]` frontend, `[P]` backend/API, `[Both]`. (Adapt to your repo's app boundaries.)

> Some categories below (regulatory anchoring, patient/user safety, consent/disclosure/audit) only apply to products in regulated or safety-sensitive domains. If your product doesn't operate under those constraints, skip them. They're included because domain-correctness reviews in regulated domains depend on them.

## Contents

1. Business-rule correctness
2. State machines & transitions
3. Invariants
4. Business-layer data validation
5. Effective dates & timezones at the business level
6. User flows & journeys
7. Feature-intent alignment
8. Consent, disclosure, audit (product layer)
9. Cross-feature interactions
10. Domain vocabulary & naming
11. Lifecycle events & side effects
12. Regulatory / compliance anchoring — product commitments
13. Safety-critical correctness
14. Edge cases & boundary inputs
15. Error paths
16. Low-level computation
17. Concurrency, shared state & ordering
18. Changed contracts & their callers
19. Schema & data migrations
20. Masked bugs
21. Bug-fix changes
22. Unfinished work
23. Stale or proxy values
24. Dependency bumps

---

## 1. Business-rule correctness [Both]

*"Does the code compute what the product actually requires?"*

- Formulas and calculations produce the right number (scheduling, billing, pay, hours, quantities)
- Precedence / order of operations matches the spec (taxes before discounts vs after, etc.)
- Rounding rules consistent (money to 2dp, hours to quarters)
- Signed values handled (credits vs debits, overtime vs undertime)
- Threshold-sensitive rules hit the threshold correctly (≥ vs >)

## 2. State machines & transitions [Both]

*"Are the legal paths through this entity's lifecycle enforced?"*

- Valid transitions defined and enforced (can't go Archived → Active without elevation)
- Illegal transitions rejected with a clear error, not silent no-op
- Transitions atomic — no half-states visible
- Transition history logged (who, when, why)
- Terminal vs resumable states distinguished
- Rollback / reversal path defined when reversible
- Every state handled wherever states are matched on — a new variant can't go unhandled
- One source of truth per state — no second boolean that must stay in sync with the first

## 3. Invariants [Both]

*"What must always be true about this data, and is it enforced?"*

- Cross-record invariants ("one active subscription per account", "bookings don't overlap for the same resource")
- Cross-field invariants within a record (end after start, completed-at after created-at, no `completed: true` with no completion date)
- Accounting / balance invariants where relevant
- Uniqueness that the product requires but DB doesn't enforce
- Invariants that depend on timing, or cross async/state boundaries where values can diverge, are enforced rather than assumed
- Same-typed arguments that mean different things aren't swapped (a `UserId` passed as an `OrderId`)

## 4. Business-layer data validation [Both]

*"Does the validation match product language, not just schema constraints?"*

- Required vs optional matches product truth (not just "column has a default")
- Value ranges business-meaningful (age ≥ 0, identifiers valid-format, postal code valid)
- Enumerations match domain vocabulary
- Conditional required (field X required if Y is true)
- Cross-field validation at the product level

## 5. Effective dates & timezones at the business level [Both]

*"Does the product honor 'as-of' vs 'now'?"*

- Retroactive changes honor the effective date, not the change date
- Schedules, pay periods, billing periods anchored to the right timezone
- Historical views show data as it was, not as it is now
- Future-dated records handled correctly

## 6. User flows & journeys [Both]

*"Does the sequence of steps match what the product specified?"*

- Each product-required step exists in code
- No silent scope creep (extra steps not in the spec)
- No silent scope drop (missing steps from the spec)
- Navigation preserves required state across steps
- Cancel / save-and-continue / abandon paths defined
- Success states and failure states both designed

## 7. Feature-intent alignment [Both]

*"Does the code match the task file and the acceptance criteria?"*

- Every acceptance criterion in the task file is implemented
- Implemented but wrong: the right feature built the wrong way, or the wrong problem solved
- Exact values, formats, and stated relationships between components match the spec
- When the task lists files each with its own change, every listed file has that change
- No behavior added beyond the task's scope
- Copy matches the product voice (labels, buttons, errors)
- Product decisions referenced in task file are honored
- A defect the task or plan itself mandates, or an issue with the plan rather than the code, is still a finding — mark it **Author's call: yes**; the plan doesn't grade its own work

## 8. Consent, disclosure, audit (product layer) [Both, if applicable]

*"Does the feature respect the consent and audit model the product commits to?"*

- Consent captured before actions that require it; scoped to the action (not blanket)
- Consent revocation paths defined and honored
- Disclosure to third parties logged per the product's commitments
- The lens here is "does the product keep the promises it makes" — not the legal interpretation of any regulation

## 9. Cross-feature interactions [Both]

*"Does this feature play well with its neighbors?"*

- Does it break an existing flow? (new type affects scheduling, billing, reporting)
- Does it share data with adjacent features consistently?
- Does it respect assumptions other features make?
- Does it fire the events other features expect to hear?

## 10. Domain vocabulary & naming [Both]

*"Is the product's language reflected in the code a product person could read?"*

- Entity names match product terms (`Booking`, `Account`, not `Record`, `Entry`)
- Same concept uses the same name everywhere (UI, code, DB, docs)
- No inventing new terms for existing concepts
- Acronyms expanded where ambiguous

## 11. Lifecycle events & side effects [Both]

*"When this entity changes, what else should happen — and does it?"*

- Create-of-X triggers the right downstream effects (notifications, emails, linked records)
- Update-of-X triggers what the product requires (re-notify? re-validate? recompute billing?)
- Delete / archive triggers correct cascade (soft-delete, anonymize, retention countdown)
- Idempotent where the product requires (duplicate creation, webhook replays)
- Safe if a previous run crashed at any possible point
- Outbound calls handle three outcomes, not two: success, failure, and unknown (a timeout doesn't say whether the effect applied)
- Message handling idempotent — the broker's ack and the side effect are not in one transaction
- Idempotency keys stable across retries — not derived from a UUID, timestamp, or anything else regenerated per attempt

## 12. Regulatory / compliance anchoring — product commitments [Both, if applicable]

*"Does the feature meet the regulatory / compliance promises the product makes?"*

- Privacy / data-protection commitments (right of access, right to correction, right to know disclosures)
- Purpose limitation (collected data used only for stated purpose), retention limits
- Consent-based messaging with working unsubscribe, where the product sends messages
- Jurisdictional nuances (regional vs national, cross-border data)
- The lens here is "does the product fulfill its commitment" — not "does the law permit this"

## 13. Safety-critical correctness [Both, if applicable]

*"Could a mistake here hurt a real person or cause material harm?"*

- Alerts fire at the right thresholds
- Overrides require sign-off and log the override reason
- Safety-relevant data double-validated where the consequences require it
- Escalation paths exist and are testable

## 14. Edge cases & boundary inputs [Both]

*"What happens at the edges of the input?"*

- Empty inputs, null/undefined, and boundary values handled
- An empty value doesn't silently take on a default meaning (empty string as a path resolving to the current directory)

## 15. Error paths [Both]

*"When something fails, does the logic do the right thing?"*

- Errors caught or propagated, not silently swallowed (an empty `catch` turning a failure into silence)
- Both the happy path and the sad path work
- Invalid input, or an operation that can't proceed, fails visibly — not as a silent no-op or empty result (invalid dates silently returning no results)

## 16. Low-level computation [Both]

*"Is the arithmetic and type handling right?"*

- Off-by-one
- Type coercion
- Integer overflow
- String encoding

## 17. Concurrency, shared state & ordering [Both]

*"Does it stay correct when things run at once or in a different order?"*

- Race conditions, stale closures, dangling references
- Concurrent access to shared mutable state serialized structurally (locks, sequential phases, exclusive ownership), not by conventions that won't hold
- Check-then-act claimed atomically — a check followed by an act is a race
- Guards run before the side effect they protect, not after

## 18. Changed contracts & their callers [Both]

*"When a contract changes, does every consumer still hold?"*

- Call sites checked when the change alters a function or API contract, lock ordering, or shared mutable state
- Consumers a symbol search misses: the JSON an API returns, a DB column, a wire format, another language reading the same bytes, a feature flag, code three hops downstream
- Renames reach usages in strings, prose, and back-references
- No breaking changes to existing fields (type changes, removals)
- Observable behavior is contract too — if it's observable, somebody depends on it

## 19. Schema & data migrations [P]

*"Does the data change stay correct while old and new code run at once?"*

- A migration strategy exists when the schema changed
- Old and new code both valid during rollout — neither queries a column that doesn't exist
- Additive first, destructive last and alone (drops and renames in their own, later deploy)
- Backward compatibility considered

## 20. Masked bugs [Both]

*"Is the code hiding a problem instead of fixing it?"*

- Guard clauses that mask a deeper invariant violation
- Retry logic that hides a broken contract
- Type casts that silence a modeling error
- Silent fallbacks that paper over an unclear invariant
- A narrow error condition widened into a catch-all, so the fallback runs on a real failure and reports its own error, hiding the true one

## 21. Bug-fix changes [Both]

*"Does the fix address the cause, everywhere it occurs?"*

- Root cause fixed, not the symptom (adding a nil check to silence a crash is a symptom fix)
- The pattern checked, not just the instance — other occurrences fixed too
- Fixed in the right place, not in module A when it belongs in module B's contract

## 22. Unfinished work [Both]

*"Is anything left half-built?"*

- No stub that throws, no `TODO` standing where the implementation should be
- Nothing claimed as done (e.g. in the author's summary) that isn't implemented

## 23. Stale or proxy values [Both]

*"Does the code read the real value, or a stand-in?"*

- State (e.g. liveness) read from the actual value, not a proxy like file mtime or cached state

## 24. Dependency bumps [Both]

*"Does the upgraded dependency still behave the way the code relies on?"*

- Semver not taken on trust — a "patch" can carry a behavioral change
