#!/usr/bin/env bash
# Fork the current Claude Code conversation into a new herdr tab.
# Usage: fork.sh [first prompt for the fork...]
set -euo pipefail

die() { echo "fork-conversation: $*" >&2; exit 1; }

[[ "${HERDR_ENV:-}" == "1" ]] || die "not running inside herdr (HERDR_ENV is not 1)"
session_id="${CLAUDE_CODE_SESSION_ID:-}"
[[ -n "$session_id" ]] || die "CLAUDE_CODE_SESSION_ID is not set; cannot tell which conversation to fork"
command -v jq >/dev/null || die "jq is required"

prompt="$*"

# Current name, first found wins:
#   1. this herdr tab's label, unless it is still herdr's default number
#   2. the Claude session's /rename name (customTitle)
#   3. Claude's auto title (aiTitle)
transcript="$(find "$HOME/.claude/projects" -maxdepth 2 -name "$session_id.jsonl" 2>/dev/null | head -1)"
current=""
if [[ -n "${HERDR_TAB_ID:-}" ]]; then
  current="$(herdr tab get "$HERDR_TAB_ID" 2>/dev/null | jq -r '.result.tab.label // empty' 2>/dev/null || true)"
  [[ "$current" =~ ^[0-9]*$ ]] && current=""
fi
if [[ -z "$current" && -n "$transcript" ]]; then
  current="$(jq -r 'select(.type=="custom-title") | .customTitle // empty' "$transcript" 2>/dev/null | tail -1)"
  [[ -n "$current" ]] || current="$(jq -r 'select(.type=="ai-title") | .aiTitle // empty' "$transcript" 2>/dev/null | tail -1)"
fi
[[ -n "$current" ]] || current="fork"

# New name: <base>-N, where N is one more than the highest <base>-K already used in this project (min 2).
base="$(sed -E 's/-[0-9]+$//' <<<"$current")"
max=1
if [[ "$current" =~ -([0-9]+)$ ]]; then max="${BASH_REMATCH[1]}"; fi
# Names already used: Claude session names in this project, plus herdr tab labels.
used_names() {
  [[ -n "$transcript" ]] && cat "$(dirname "$transcript")"/*.jsonl 2>/dev/null \
    | jq -r 'select(.type=="custom-title") | .customTitle // empty' 2>/dev/null
  herdr tab list 2>/dev/null | jq -r '.result.tabs[]?.label // empty' 2>/dev/null
  true
}
while IFS= read -r t; do
  [[ "${t:0:${#base}}" == "$base" && "${t:${#base}}" =~ ^-([0-9]+)$ ]] || continue
  (( BASH_REMATCH[1] > max )) && max="${BASH_REMATCH[1]}"
done < <(used_names | sort -u)
name="$base-$((max + 1))"
[[ "${FORK_DRY_RUN:-}" == "1" ]] && { echo "dry run: \"$current\" -> \"$name\""; exit 0; }

tab_args=(tab create --cwd "$PWD" --label "$name" --focus)
[[ -n "${HERDR_WORKSPACE_ID:-}" ]] && tab_args+=(--workspace "$HERDR_WORKSPACE_ID")

created="$(herdr "${tab_args[@]}")"
pane_id="$(jq -r '.result.root_pane.pane_id // empty' <<<"$created")"
tab_id="$(jq -r '.result.tab.tab_id // .result.tab.id // empty' <<<"$created")"
[[ -n "$pane_id" ]] || die "could not read new pane id from: $created"

cmd="claude --resume $(printf '%q' "$session_id") --fork-session --name $(printf '%q' "$name")"
[[ -n "$prompt" ]] && cmd+=" $(printf '%q' "$prompt")"

herdr pane run "$pane_id" "$cmd" >/dev/null

echo "Forked \"$current\" into \"$name\" (tab ${tab_id:-?}, pane $pane_id)."
