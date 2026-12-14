---
name: piagent
description: Dispatch, steer, and await pi-harness delegate agents in herdr tabs or panes via the piagent CLI. Use when asked to run a kimi k3 or a got model, or a pi subagent, delegate a task to a non-Claude model CLI, steer a running pi delegate mid-task, or coordinate several pi delegates at once. Everything except `dispatch` requires running inside herdr (HERDR_ENV=1).
---

# piagent — pi delegates in herdr panes and tabs

`piagent` (in `~/.local/bin`) runs subagents on the **pi harness**, either as visible panes in your own tab or as their own tab in your workspace (not necessarily the tab the user is active in). See [Placement](#placement--pane-or-tab) for which one you get.

Run `piagent --help` for full flags; this skill covers coordination patterns and the gotchas that aren't obvious.

Delegates receive the contract in `~/.pi/agent/prompts/pi-delegate.md`: stay in scope, obey steering immediately, and end with a four-line report (`STATUS: / SUMMARY: / EVIDENCE: / BLOCKERS: / RETURN:`). Parse that report, and verify claims independently — don't trust self-report.

Models — pass to `-m`, effort to `-t`:


## Placement — pane or tab

`spawn` decides by **how many delegates the batch needs**, not by what feels
tidy. Pass `-N <count>` when you already know the batch size; without it the
count is inferred from the panes already sharing your tab.

| Delegates | Placement |
| --- | --- |
| 1 | splits your pane to the **right** |
| 2 | #1 right split, #2 splits that right pane **down** — two stacked panes on the right |
| 3+ | **tabs only**, one per delegate |

Tabs open in the same workspace as your current tab and are labelled
`subagent-<name>`. Never mix: a batch of 3+ goes entirely to tabs, so pass
`-N 3` (or higher) on the *first* spawn of the batch — otherwise the first two
land as panes before the count is known.

```bash
piagent spawn -p "$ME" -n reviewer -N 1 "..."     # right pane
piagent spawn -p "$ME" -n reviewer -N 3 "..."     # tab: subagent-reviewer
```

The user can override the rule by explicitly asking for a pane or a tab — pass
`--pane` or `--tab`, which beats the count. `--pane` still falls back to a tab
(with a warning on stderr) when your tab already holds two delegate panes;
there is no third pane slot.

## One-shot (no steering needed)

```bash
piagent dispatch [-m provider/model] [-d dir] "task"
```

Prints the answer on stdout and a `tokens/cost/log` line on stderr. Works outside herdr too. The pi session persists (cwd-scoped under `~/.pi/agent/sessions/`); its `model_change` record proves which model ran.

## Steerable delegates

```bash
ME="${HERDR_PANE_ID:?HERDR_PANE_ID is required for steerable delegates}"
A=$(piagent spawn -p "$ME" -n api-review -d /path/to/repo "review src/api error handling" | tail -1)
piagent await api-review          # blocks until finished (idle OR done)
piagent read  api-review 60       # read its output / final report
piagent close api-review
```

- `spawn` prints the child pane id on stdout (last line) and the resolved placement on stderr, and blocks until the child's first turn starts, so an immediate `await` is safe.
- `-n <unique-name>` registers the name with herdr; every verb then accepts the name instead of the pane id. Names must be unique — default-name spawns are addressable by pane id only.
- Always pass `-p` with your own pane id from `$HERDR_PANE_ID`.
- Never derive your pane id from the `focused` entry in `herdr pane list`. Focus is global across Herdr and may belong to the user or another workspace while your agent runs in the background. If `$HERDR_PANE_ID` is unavailable, stop instead of falling back to the focused pane.

## Steering a running delegate

```bash
piagent steer api-review "skip the tests folder; focus on auth middleware"
piagent interrupt api-review      # Escape: abort current turn, then steer a replacement
```

Steers are queued and delivered after the delegate's current tool turn. Both behaviors are empirically verified on k3, including selective routing with multiple delegates open.

## Coordinating N delegates

One pane or tab per delegate, parent-mediated communication (read A, summarize to B — never let them talk directly). Receive is pull-based: `await` one delegate, or poll all at once:

```bash
piagent list      # every live pi delegate: name, pane, tab, status, cwd
herdr agent list  # same data as raw JSON, all agent kinds
```

React to whichever flips to `done` (`done` = finished but unviewed; it only becomes `idle` when focused — never wait on `idle` alone). Delegates that edit files concurrently need separate git worktrees.

For 3+ delegates every one lives in its own tab, so the coordinator never sees them; `piagent list` plus by-name `steer`/`await`/`read` is the whole interface. Steering stays selectively routed across panes and tabs alike.

## Verify the toolkit still works

Run the regression self-tests after changing `piagent` (exit 0 = green):

```bash
bash ~/.local/share/piagent/selftest/run.sh          # route 1: delegate a bug-fix to k3, verify gate from disk (free, fast)
bash ~/.local/share/piagent/selftest/route2/run.sh   # route 2: codex review catches planted defects (paid ~$0.2, few min)
```

## Gotchas (each was hit in practice)

- Don't detect completion by matching pane text — the marker matches the echoed command instantly. Use `piagent await` / agent status.
- Never `--no-extensions` with k3 (pi's Kimi OAuth refresher is an extension). `spawn` already uses `--no-skills` for fast startup (~17s vs ~90s).
- k3 thinking is adaptive; `--thinking` flags don't stick and don't matter for it.
- Pane ids compact when panes close — re-list before acting, or address by name.
- `piagent close` on the only pane of a `subagent-*` tab closes the tab too. No extra cleanup needed.
- Placement counts *every* pane sharing your tab, not just delegates. If you already split your own tab for other work, a delegate that would have been a pane becomes a tab instead — that's intended, there is no room left.
