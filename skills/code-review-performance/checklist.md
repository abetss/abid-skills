---
lens: performance
---

# Performance reviewer checklist

Investigate these patterns, then emit a finding only when the evidence threshold in `reference.md` is met.

Stack markers: `[H]` frontend, `[P]` backend/API, `[Both]`. (Adapt to your repo's app boundaries.)

## Contents

1. N+1 queries and calls
2. Unbounded queries
3. Indexes
4. Large updates and index builds that lock tables
5. Database connections (serverless/autoscaling)
6. Sequential async
7. Over-fetching and duplicate requests
8. CPU and algorithmic cost on hot paths
9. Polling efficiency
10. Queue/worker efficiency
11. Caching
12. Memory
13. Re-renders and rendering
14. Bundle size
15. Core Web Vitals

---

## 1. N+1 queries and calls [Both]

- Sequential database queries inside loops: single-record lookups (`findUnique`/`findFirst` or equivalent) inside `for`/`map`/`forEach` when a single batched query with a `where: { id: { in: [...] } }` would work
- Loops of individual calls, API calls as well as database ones, where a bulk operation would work

## 2. Unbounded queries [P]

- List queries without `take`/`limit` that could return thousands of rows
- Pagination missing on list endpoints, user-facing ones in particular
- Unbounded result sets in memory (loading all rows then filtering in code)

## 3. Indexes [P]

- Missing database indexes for query patterns used in hot paths
- An index that doesn't cover the query shape (filter + sort), only one column in isolation; a composite index's column order is equality first, then range/sort
- A new index on a write-heavy table: every index taxes every `INSERT`/`UPDATE`
- An index added without a query plan before and after to justify it

## 4. Large updates and index builds that lock tables [P]

- A single `UPDATE` over millions of rows locks the table; chunk it and throttle, and backfill off the hot path
- A large index build that blocks writes; build it without blocking (e.g. Postgres `CREATE INDEX CONCURRENTLY`)

## 5. Database connections (serverless/autoscaling) [P]

- `instances × pool max` stays under the database's `max_connections`
- A connection timeout set so pool exhaustion fails fast instead of queueing forever
- Serverless / autoscaling fronted by a multiplexing proxy (pgbouncer, RDS Proxy) rather than a larger pool
- A pool size raised to fix exhaustion: bigger is not faster; it relocates the queue to the database where it is harder to see

## 6. Sequential async [Both]

- `await` inside loops when operations are independent and could use `Promise.all` or batching

## 7. Over-fetching and duplicate requests [Both]

- Over-fetching data "just in case"
- Redundant API calls where one would suffice; missing deduplication on parallel requests

## 8. CPU and algorithmic cost on hot paths [Both]

- Synchronous heavy computation in request handlers
- Regex backtracking
- A linear scan per row where a Set or a Map would work

## 9. Polling efficiency [Both]

- Polling intervals that are too aggressive
- Polling that continues in background tabs (doesn't pause when the tab is hidden)
- Polling that fetches full payloads when only a count is needed

## 10. Queue/worker efficiency [P]

- Worker concurrency settings; worker concurrency of 1 with no documented reason
- Job timeout configurations
- Retry strategies that could cause thundering herd

## 11. Caching [Both]

- Repeated identical queries that could be cached, computed values that could be memoized
- A cached call that wasn't measured as expensive first (caching a fast call adds a hop and buys nothing)
- A cache layer not picked deliberately (in-process, shared, CDN)
- No stampede protection on hot keys (coalescing, lock, or `stale-while-revalidate`)
- Origin errors cached; they never should be
- No eviction policy or memory ceiling: an unbounded cache is a memory leak
- Something cached whose staleness is a correctness bug (balances, permissions, inventory at checkout)

## 12. Memory [Both]

- Large objects held in closures
- Event listeners not cleaned up
- Growing arrays/maps without bounds

## 13. Re-renders and rendering [H]

- React components that re-render on every parent render due to missing `useMemo`, `useCallback`, or component splitting
- Inline object/array creation in JSX props
- `React.memo` / `useMemo` / `useCallback` wrapping everything "just in case": overuse is its own cost; reserve them for work the profile shows is expensive
- Over-eager `useEffect` dependencies causing redundant re-renders or update loops
- Long lists without virtualization (e.g., `react-window`)
- Layout thrashing (forced synchronous layouts)

## 14. Bundle size [H]

- Heavy, rarely-used features not lazy-loaded behind `Suspense`, or routes without route-level code splitting: that is where the real gains are
- Importing entire libraries when only one function is needed, but modern bundlers tree-shake ESM named imports on their own; profile before changing import styles
- Server-only code imported in client components

## 15. Core Web Vitals [H]

LCP (Largest Contentful Paint), INP (Interaction to Next Paint — replaced FID in 2024), and CLS (Cumulative Layout Shift).

- Long JS tasks (> 50ms) blocking interactions; breaking them up is the main lever for INP
- Non-critical work (e.g. analytics, logging) left in event handlers instead of deferred, delaying the response to the interaction
- Images shifting layout
- Delayed LCP elements
