A worked block in the shape of this skill's template: three findings from three lenses on one block of someone else's work. The names and numbers in its examples are made up. Its shape is what carries over; its content belongs to one review.

## 2. `app/api/promotions.py:212` How a run becomes a draft run

Correctness: Important · Simplification: Important, author's call · Conventions: Nitpick

#### Comment

Post at: `app/api/promotions.py:212` on the head commit

**Version 1**

> "Writes nothing" rests on an `if` at each writer, and the tests only watch `record_preview`. A writer added to the dry-run path later would run during admin previews with every test green. Please make the connection read-only for a draft run, and add a test asserting no write method was called.
>
> Separately, the two calls below don't show that they are draft calls. What they do depends on this assignment coming first. A `with job.draft_overlay(drafts):` block around them would make that visible.
>
> Nit: the loop variable `d` reads better as `draft`.

**Version 2**

> Is there a test that a draft preview issues no write at all? I only found the `record_preview` recorder. Would a read-only wrapper on the connection for draft runs be worth it, so a writer added later can't slip through?
>
> Also, wouldn't it be simpler to put the run and the reach read in a `with job.draft_overlay(drafts):` block? As it is, what those two calls do depends on statement order.
>
> Nit: would `draft` be clearer than `d` for the loop variable?

Something like this: (post it with either version, or leave it out)

For the first point:

```python
def test_draft_preview_writes_nothing(job):
    job.draft_promotions = [_promotion("Spring Sale", percent_off=20, min_total=30)]
    job.run_store_pricing("acme", promotion_names=["Spring Sale"], dry_run=True)
    job.db.execute.assert_not_called()
    job.db.executemany.assert_not_called()
    job.db.transaction.assert_not_called()
```

For the second point:

```python
with job.draft_overlay(drafts):      # ordinary again after the block
    results = job.run_store_pricing(store_id, dry_run=True, promotion_names=preview_names)
    reach = job.customer_reach(store_id)
```

How they fit: the `with` block from the second point is a natural place for the first point's read-only wrapper.

### Correctness: Nothing enforces or proves that a draft preview writes nothing

{the finding from `../shared/template/code-review-finding-example.md`, copied whole, with its `Comment` part replaced by the line below}

#### Comment

In the block comment above.

Source: [correctness.md](correctness.md)

### Simplification: The call sites don't show that a run is a draft run

Important · Author's call: yes: keep setting the field as its sibling `preview_as_of` does, or make the draft scope visible · Confirmed

Where: `app/api/promotions.py:212-221`, `:228`, `:281` on the head commit

#### TL;DR

`job.run_store_pricing(...)` and `job.customer_reach(...)` behave differently depending on a field set some lines earlier. Reorder or add a call and you get the ordinary behaviour, stamp included, with no error.

#### In depth

**The flow today.** The API handler turns a job into a draft job by assigning a field, then calls two ordinary methods.

```
 Promotions API
    |
    |   job.draft_promotions = [draft]      the only sign of a draft run
    |
    |-- job.run_store_pricing(...)   -->  PricingJob reads the field in about ten places
    |-- job.customer_reach(...)      -->  PricingJob reads the field again
```

**One draft moving through it.**

```
job.draft_promotions = [ Spring Sale = { 20% off orders over $30 } ]
job.run_store_pricing(...)    prices the draft: 412 orders, $3,090 off, no stamp
job.customer_reach(...)       reach of the draft
```

**The issue.** Neither call says it is a draft call, so what they do depends on the order of the statements. The PR has a test, `test_preview_draft_overlay_is_set_before_the_run`, whose only job is to guard that order.

```
before = job.customer_reach(store_id)     added after the assignment, to show a "before" figure
                                          returns the draft's reach: before == after
```

**Better: a block that shows the scope.** A call outside the block is visibly an ordinary one. It costs moving the two `try` blocks inside one `with`.

```python
with job.draft_overlay(drafts):      # ordinary again after the block
    results = job.run_store_pricing(store_id, dry_run=True, promotion_names=preview_names)
    reach = job.customer_reach(store_id)

before = job.customer_reach(store_id)     # outside the block: the saved promotions
```

#### Comment

In the block comment above.

Source: [simplification.md](simplification.md)

### Conventions: The loop variable `d` says too little

Nitpick · Author's call: no · Confirmed

Where: `app/api/promotions.py:212-221` on the head commit

#### TL;DR

The comprehension that builds the draft list names each draft `d`.

#### In depth

**The issue.** `d["rules"]`, `d["name"]`, `d["priority"]` and `d["active"]` are read from a one-letter name across ten lines.

**Better: `draft`.** `draft["name"]` says what it is at every use. It costs a rename inside one comprehension.

#### Comment

In the block comment above.

Source: [conventions.md](conventions.md)
