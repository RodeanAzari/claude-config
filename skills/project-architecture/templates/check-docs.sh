#!/usr/bin/env bash
# check-docs.sh — keep always-loaded Claude docs lean. Exit 2 on any violation.
# Limits are deliberate. Raising one needs the owner's explicit approval; trim instead.
# This is a copy of ~/.claude/skills/project-architecture/templates/check-docs.sh.
# Do not edit it here. If the check itself is wrong, tell the owner; the fix goes in the
# template, where its tests are, and is then copied back into projects.
MAX_CLAUDE_LINES=200;   MAX_CLAUDE_BYTES=12000
MAX_PROGRESS_LINES=100; MAX_PROGRESS_BYTES=6000
MAX_LOCAL_LINES=40;     MAX_LOCAL_BYTES=2000
MAX_RULE_LINES=60;      MAX_RULE_BYTES=3000
MAX_PHASE_LINES=150;    MAX_PHASE_BYTES=9000  # a phase must fit in one session; split it instead
MAX_LINE_CHARS=600      # one huge line is a paragraph hiding from the line limit
MAX_LOADED_BYTES=24000  # CLAUDE.md + CLAUDE.local.md + every @import, combined

cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" || exit 2
fail=0
err() { echo "check-docs: $*" >&2; fail=1; }

check() { # file max_lines max_bytes
  [ -f "$1" ] || return 0
  local l b long
  l=$(wc -l < "$1"); b=$(wc -c < "$1")
  [ "$l" -le "$2" ] || err "$1 has $l lines (limit $2)"
  [ "$b" -le "$3" ] || err "$1 is $b bytes (limit $3)"
  long=$(awk -v m="$MAX_LINE_CHARS" 'length($0) > m {printf "%d ", NR}' "$1")
  [ -z "$long" ] || err "$1 has lines over $MAX_LINE_CHARS chars: $long"
}

[ -f CLAUDE.md ] || err "CLAUDE.md is missing"
check CLAUDE.md          "$MAX_CLAUDE_LINES"   "$MAX_CLAUDE_BYTES"
check CLAUDE.local.md    "$MAX_LOCAL_LINES"    "$MAX_LOCAL_BYTES"
check docs/PROGRESS.md   "$MAX_PROGRESS_LINES" "$MAX_PROGRESS_BYTES"
for f in .claude/rules/*.md; do check "$f" "$MAX_RULE_LINES" "$MAX_RULE_BYTES"; done
for f in docs/phases/*.md; do check "$f" "$MAX_PHASE_LINES" "$MAX_PHASE_BYTES"; done

# No history in CLAUDE.md: dates, amendment notes, status/changelog sections.
# A line whose date is not history (an API version, a licence date) may carry the marker
# "check-docs:allow-date". It exempts that line from the date check only.
if [ -f CLAUDE.md ]; then
  mon='(January|February|March|April|May|June|July|August|September|October|November|December)'
  date_re="[0-9]{4}-[0-9]{2}-[0-9]{2}|\b[0-9]{1,2} $mon [0-9]{4}|\b$mon [0-9]{1,2},? [0-9]{4}"
  note_re='\b(Added|Amended|Amendment|Clarification|Updated|Changed) \(?(on |in )?[0-9]{4}'
  # Headings that are only a history word, not headings that contain one ("HTTP status codes").
  head_re='^#+ *((Project|Current|Recent|Latest) )?(Status|Status updates?|Changelog|Change log|History|Session log|Update log|Amendments?|Recent changes)[[:space:]:]*$'
  hits=$( { grep -nE "$date_re" CLAUDE.md | grep -v 'check-docs:allow-date'
            grep -nE "$note_re" CLAUDE.md
            grep -niE "$head_re" CLAUDE.md; } | sort -t: -k1,1n -u | cut -c1-80)
  [ -z "$hits" ] || err "CLAUDE.md contains history (move it to PROGRESS.md, docs/decisions/ or git):
$hits
If a flagged date is not history (an API version, a licence date), add
<!-- check-docs:allow-date --> to that line. Never use it to keep a dated note."
fi

# Total always-loaded size, following @imports one level deep.
total=0
for f in CLAUDE.md CLAUDE.local.md; do
  [ -f "$f" ] || continue
  total=$((total + $(wc -c < "$f")))
  while read -r imp; do
    p="${imp#@}"; p="${p/#\~/$HOME}"
    if [ -f "$p" ]; then total=$((total + $(wc -c < "$p")))
    else err "$f imports $imp, which does not exist"; fi
  done < <(grep -oE '^@[^[:space:]]+' "$f")
done
[ "$total" -le "$MAX_LOADED_BYTES" ] || err "always-loaded docs total $total bytes (limit $MAX_LOADED_BYTES)"

[ "$fail" -eq 0 ] || { echo "check-docs: FAILED. Trim the docs; do not raise limits or bypass." >&2; exit 2; }
exit 0
