---
name: understanding-landscape
description: Maps how data moves through the current system where a work lands - where it starts, each hop, where it ends up, the files along the way, and the gaps. Use before planning or reviewing a change.
---

# Understanding the landscape

Build the picture of how the current system works where the work lands, so the plan or review rests on the code as it is today. The picture is the data flow: the source where data starts, each hop it takes, and every sink where it ends up. In a distributed system a flow often crosses repos, APIs, queues, buckets and databases; follow it across each boundary.

If the caller says to run without the user, don't ask the user anything: write open questions into `understanding-landscape.md` and finish.

## Process

### 1. Find the flows
Read what the work is: `understanding-the-work.md`, the requirement or ticket, and the changed files when there are any. When the requirement can't be read (for example, Jira is unreachable), stop and report it.

Read the docs for the area: the shared docs that span repos and what they link, the README and CLAUDE.md of each repo involved, ADRs, and the Confluence pages they point to.

Walk back the recent commit history of each repo involved (`git log`) to find the hot spots in the area, the files that keep changing. Trace from those first.

From these, list the flows the work touches. Name each flow's source: a user action, an API call, a scheduled job, a queue message, a file landing in a bucket, an incoming feed. When several sources reach the same code, each one is a flow.

A flow that reads data also has an origin: where that data was first produced. The flow runs from there, not from the store the work reads.

Present them to the user:

```
Flows I'll trace:
1. [flow] — source: [where it starts] — why: [how the work touches it]
2. ...

Any other areas I should look at?
```

Ask only when you have a specific question; otherwise start tracing.

### 2. Trace
Send one `Explore` subagent per flow, in parallel, with the explorer brief below. Branches they return that the work depends on become flows for the next round.

### 3. Confirm
Explorers locate; you confirm. Read the files behind every hop the map relies on. When the docs, the user or an explorer describe it one way and the code does another, the code is how it works today; record the conflict as an open question.

Mark each hop with how far its proof got:
1. **Said**: a doc, the user or an explorer says so.
2. **Read**: you read the line; `file:line`.
3. **Ruled out**: you showed the alternatives don't exist: no other writer, the other branch can't be reached.
4. **Ran**: a local script, a read query or a test against the real code or data shows it.
5. **Seen**: you saw it in the running system: logs, a stored record, the app.

Push each hop the work depends on as far up as is cheap, and say where it stopped. Running and seeing stay read-only.

Done when every flow runs from where its data originates to every sink with a file at each hop, each hop marked with its proof, every branch is traced, excluded with a reason, or listed as a gap, and every repo it crosses has been checked for in-flight changes.

### 4. Write the map
Write `understanding-landscape.md` in the folder the caller gives, otherwise the work folder, using the output template. Draw a flow of three or more hops as a series of diagrams: each one redraws the last and adds one hop, so the reader watches the flow assemble.

Illlustarte the flows, state machines and relevant architecture via `statechart` skill or `excalidraw` skill.

## Explorer brief
Give each explorer the work in a sentence, its flow and source, and the following.

Trace the flow from its source to every place its data ends up. Read the code; names alone mislead.
- **Upstream**: from the code the work touches, ask what calls it and with what data, until you reach the source. For data the work reads, keep going past the store it reads from, to what writes it and what feeds that writer, until the data's origin.
- **Downstream**: follow the data through each hop until it lands: a table, a bucket, a queue, a report, the UI, a third party.
- **Across boundaries**: when the data enters or leaves through an HTTP call, a queue, a bucket, a shared table or an ETL, find the code on the other side, in the repos you work on or the reference repos checked out to read, and keep going. A symbol search stops at the boundary; search for the endpoint path, the table or column name, the queue or bucket name, and the payload's field names.
- **Writers and readers**: find every place that writes the data the work touches, and every place that reads it.
- **In-flight changes**: in every repo the flow crosses, look for open PRs and unmerged branches that change its files, contracts or data, and read what they change at each hop.
- Record searches that found nothing, verbatim. An empty search is a finding.

Return:
- **Hops**, in order: file and line, what runs, data in, data out, and what changes (validated, transformed, stored, sent).
- **Boundaries**: what crosses, the contract (endpoint, schema, message, file format), and the code on each side.
- **Writers and readers** of the data.
- **Related files** off the hops: the schema of the data, the tests that cover the flow, and the config and infra that run it (schedules, queues, env vars, IaC).
- **In-flight changes**: per repo, the PR or branch, its state, and what it changes in the flow.
- **Branches** not followed, each with why.
- **Untraced**: what you couldn't follow, said plainly, with the searches you ran.
- **Gotchas**: surprises, leftovers, things a newcomer would get wrong.

## Output template

````markdown
# Landscape: {work}

## Overview
{What the system does in this area today, and where the work lands in it. A few lines.}

## Flows

### {flow}
Source: {where it starts} | Sinks: {where it ends up}

```mermaid
flowchart LR
  {source} --> {hop}
```

```mermaid
flowchart LR
  {source} --> {hop} --> {next hop}
```

{...one more hop per diagram, until the sink}

| # | Hop | File | Data in → out | Proof |
|---|-----|------|---------------|-------|
| 1 | {what runs} | `{path}:{line}` | {in} → {out} | {Said, Read, Ruled out, Ran or Seen} |

## Boundaries
- {repo or service} → {repo or service}: {contract}. `{path}` / `{path}`

## Writers and readers
- {table, bucket, queue}: written by `{path}`; read by `{path}`

## Related files
### {flow or area}
- `{path}`: {why the work needs it}

## In-flight changes
- {repo} {PR link} ({state}): {what it changes in the flow}. `{path}`

## Gotchas
- {what's non-obvious and where}

## Gaps
- {what the work needs that the system doesn't do today, or a hop that couldn't be traced}. Searched: {queries}

## Open questions
- {question}
````
