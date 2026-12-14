A worked finding in the shape of `code-review-finding-template.md` (the finding only; the report's frontmatter is in the template). The names and numbers in its examples are made up. Its shape is what carries over; its content belongs to one review.

### Nothing enforces or proves that a draft preview writes nothing

Important · Author's call: no · Confirmed

Where: `app/api/promotions.py:212` (where a run becomes a draft run) and `app/pricing_job.py:1480` (the `if` that skips the write), on the head commit

#### TL;DR

A draft preview must never write to the database. Today it doesn't, but only because one `if` skips the single write. No test checks that nothing was written, and nothing stops a write that someone adds later.

#### In depth

**The flow today.** A promotion is a saved rule set that decides which orders get a discount. The admin app lets a merchant try new rules for a promotion (a draft) and see what they would have done to last month's orders, without saving.

```
 Admin app
    |
    |  1. "preview this draft of Spring Sale"
    v
 Promotions API
    |
    |  2. marks the job as a draft run
    v
 PricingJob (dry run)                            Postgres
    |
    |-- 3. read the saved promotions  <-- read ---   promotions
    |-- 4. swap in the draft
    |-- 5. price last month's orders  <-- read ---   orders
    |-- 6. stamp "previewed"          --- write -->  promotions (last_preview_*)
    |        draft run? then skip step 6
    v
 7. numbers go back to the admin app
```

**One draft moving through it.**

```
1. app sends      { action: "preview_draft", store_id: "acme",
                    drafts:  [ { name: "Spring Sale", rules: { 20% off orders over $30 } } ],
                    preview: [ "Spring Sale" ] }
3. saved row      Spring Sale = { 10% off orders over $50 }    last_preview_* = 12 Nov
4. job now holds  Spring Sale = { 20% off orders over $30 }    saved row untouched
5. totals         412 orders, $3,090 off
6. stamp          skipped                                       last_preview_* still 12 Nov
7. app receives   412 orders, $3,090 off
```

**The issue.** Step 6 matters because the stamp is what allows a saved promotion to go live (SHOP-214, Promotions must be previewed before they go live). If a draft run wrote it, the saved "Spring Sale" would count as previewed using numbers from rules nobody saved.

The stamp is skipped by an `if` at `app/pricing_job.py:1480`, one of about ten such checks in `PricingJob`. Two things are missing:

- **No refusal:** the connection accepts a write during a draft run.
- **No proof:** the tests replace the stamp function with a recorder (`tests/test_draft_preview.py:137-142`) and check only that. No test checks the connection.

Suppose a later change adds a step that records every dry run:

```
    |-- 6.  stamp "previewed"      skipped by the `if`
    |-- 6b. NEW: write audit row   --- write -->  pricing_audit

6b. written       pricing_audit += { promotion: "Spring Sale", status: dry_run, 412 orders, $3,090 off }
                  numbers from rules nobody saved; every test still passes
```

The discount budget alert (`app/promotions/budget.py:35`) and a finance report read that table.

**Better: refuse writes at the connection.** Every write goes through three methods (`app/db/connection.py:208`, `:253`, `:271`), so one small wrapper covers every writer, old or new. Precedent: none in this repo. It has one connection class (`app/db/connection.py:62`) and nothing wraps it, so the wrapper would be the first. Relying on an `if` at each writer is pre-existing: every dry run already skips writes that way. The work adds the draft run to that path, with one more `if` for the stamp. It costs one small class.

```
 PricingJob (draft run)
    |
    |  every read and write
    v
 +-- read-only connection --+
 | read:  passes -----------+--> Postgres
 | write: raises            |
 +--------------------------+

6b. audit row     raises "a draft preview is read-only"; the app gets a 500, nothing is written
```

**Also, or at least: add this test.** It is missing today. Precedent: `test_reprice_dry_run_reads_but_never_writes` (`tests/test_reprice_job.py:143`) asserts that a reprice dry run calls no `execute`. It passes on today's code, because today nothing writes; its job is to fail the day someone adds a write on the draft path. Not run.

```python
def test_draft_preview_writes_nothing(job):
    job.draft_promotions = [_promotion("Spring Sale", percent_off=20, min_total=30)]
    job.run_store_pricing("acme", promotion_names=["Spring Sale"], dry_run=True)  # stamp function not replaced
    job.db.execute.assert_not_called()
    job.db.executemany.assert_not_called()
    job.db.transaction.assert_not_called()
```

```
6b. audit row     this test fails in CI
```

The test alone catches the mistake before merge. The wrapper also stops it in production if a path has no test.

#### Comment

Post at: `app/api/promotions.py:212` on the head commit

- **Version 1:** "Writes nothing" rests on an `if` at each writer, and the tests only watch `record_preview`. The `if`s predate this PR (every dry run here relies on them); the PR adds the draft path to them. A writer added to the dry-run path later would run during admin previews with every test green. Please make the connection read-only for a draft run, and add a test asserting no write method was called. The read-only connection would be new: nothing in this repo does it yet. The test has a model in `test_reprice_dry_run_reads_but_never_writes`.

- **Version 2:** Is there a test that a draft preview issues no write at all? I only found the `record_preview` recorder; `test_reprice_dry_run_reads_but_never_writes` does it for the reprice dry run. Would a read-only wrapper on the connection for draft runs be worth it, so a writer added later can't slip through? Nothing in this repo does that yet, and every dry run relies on an `if` at each writer, so it would be a first rather than something this PR skipped.

Something like this:

```python
def test_draft_preview_writes_nothing(job):
    job.draft_promotions = [_promotion("Spring Sale", percent_off=20, min_total=30)]
    job.run_store_pricing("acme", promotion_names=["Spring Sale"], dry_run=True)
    job.db.execute.assert_not_called()
    job.db.executemany.assert_not_called()
    job.db.transaction.assert_not_called()
```
