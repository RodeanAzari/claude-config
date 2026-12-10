#!/usr/bin/env bash
# test-check-docs.sh — tests for templates/check-docs.sh.
# Expected results come from the limits table and history rules in SKILL.md §9,
# not from the script. Run: bash test-check-docs.sh
here="$(cd "$(dirname "$0")" && pwd)"
script="$here/templates/check-docs.sh"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
pass=0; failed=0

lines() { for ((i = 0; i < $1; i++)); do echo "line $i"; done; }
bytes() { head -c "$1" /dev/zero | tr '\0' 'x'; }

# run <name> <expected exit code> <text the output must contain, or ''>
# The fixture is the current directory, prepared by the caller.
run() {
  local out rc
  out=$(bash "$script" 2>&1); rc=$?
  if [ "$rc" -ne "$2" ]; then
    echo "FAIL $1: exit $rc, expected $2"; echo "$out" | sed 's/^/     /'; failed=$((failed + 1))
  elif [ -n "$3" ] && ! grep -qF -- "$3" <<<"$out"; then
    echo "FAIL $1: output lacks '$3'"; echo "$out" | sed 's/^/     /'; failed=$((failed + 1))
  else pass=$((pass + 1)); fi
}

# fixture: start a fresh project with a small valid CLAUDE.md and PROGRESS.md
fixture() {
  cd "$work" && rm -rf proj && mkdir -p proj/docs proj/.claude/rules && cd proj || exit 1
  git init -q . 2>/dev/null
  printf '# Project\n@docs/PROGRESS.md\n\n## Hard rules\n- one\n' > CLAUDE.md
  printf '# Progress\n## Handoff\n- next\n' > docs/PROGRESS.md
}

fixture;                                             run "valid project passes" 0 ''
fixture; rm CLAUDE.md;                               run "missing CLAUDE.md" 2 'CLAUDE.md is missing'

# Line limits: exactly at the limit passes, one over fails.
fixture; lines 200 > CLAUDE.md;                      run "CLAUDE.md at 200 lines" 0 ''
fixture; lines 201 > CLAUDE.md;                      run "CLAUDE.md at 201 lines" 2 '201 lines (limit 200)'
fixture; lines 100 > docs/PROGRESS.md;               run "PROGRESS at 100 lines" 0 ''
fixture; lines 101 > docs/PROGRESS.md;               run "PROGRESS at 101 lines" 2 '101 lines (limit 100)'
fixture; lines 40 > CLAUDE.local.md;                 run "local at 40 lines" 0 ''
fixture; lines 41 > CLAUDE.local.md;                 run "local at 41 lines" 2 '41 lines (limit 40)'
fixture; lines 60 > .claude/rules/a.md;              run "rule at 60 lines" 0 ''
fixture; lines 61 > .claude/rules/a.md;              run "rule at 61 lines" 2 '61 lines (limit 60)'
fixture; mkdir docs/phases; lines 150 > docs/phases/01-a.md; run "phase at 150 lines" 0 ''
fixture; mkdir docs/phases; lines 151 > docs/phases/01-a.md; run "phase at 151 lines" 2 '151 lines (limit 150)'
fixture; mkdir docs/phases; lines 10 > docs/phases/01-a.md; lines 151 > docs/phases/02-b.md
                                                     run "second phase file over" 2 'docs/phases/02-b.md has 151 lines'
fixture; mkdir -p docs/archive/phases; lines 400 > docs/archive/phases/01-a.md
                                                     run "archived phase files are not checked" 0 ''

# Byte limits (lines of 100 bytes so the line-length rule is not what fails).
hundred() { for ((i = 0; i < $1; i++)); do bytes 99; echo; done; }
fixture; hundred 120 > CLAUDE.md;                    run "CLAUDE.md at 12000 bytes" 0 ''
fixture; { hundred 120; echo; } > CLAUDE.md;         run "CLAUDE.md at 12001 bytes" 2 'bytes (limit 12000)'
fixture; { hundred 60; echo; } > docs/PROGRESS.md;   run "PROGRESS at 6001 bytes" 2 'bytes (limit 6000)'
fixture; { hundred 20; echo; } > CLAUDE.local.md;    run "local at 2001 bytes" 2 'bytes (limit 2000)'
fixture; { hundred 30; echo; } > .claude/rules/a.md; run "rule at 3001 bytes" 2 'bytes (limit 3000)'
fixture; mkdir docs/phases; hundred 90 > docs/phases/01-a.md; run "phase at 9000 bytes" 0 ''
fixture; mkdir docs/phases; { hundred 90; echo; } > docs/phases/01-a.md; run "phase at 9001 bytes" 2 'bytes (limit 9000)'

# Single-line limit: 600 characters passes, 601 fails.
fixture; { bytes 600; echo; } >> CLAUDE.md;          run "600-char line" 0 ''
fixture; { bytes 601; echo; } >> CLAUDE.md;          run "601-char line" 2 'lines over 600 chars'

# Combined always-loaded size: CLAUDE.md + CLAUDE.local.md + imports, limit 24000.
big() { # CLAUDE.md 12000 + PROGRESS 6000 + local 2000 + extra import of $1 bytes
  fixture
  { echo '@docs/PROGRESS.md'; echo '@docs/extra.md'; hundred 119; bytes 64; echo; } > CLAUDE.md
  hundred 60 > docs/PROGRESS.md; hundred 20 > CLAUDE.local.md
  { hundred $(($1 / 100)); } > docs/extra.md
}
big 4000;                                            run "combined at 24000 bytes" 0 ''
big 4100;                                            run "combined at 24100 bytes" 2 'always-loaded docs total'
fixture; echo '@docs/nope.md' >> CLAUDE.md;          run "import of a missing file" 2 'does not exist'

# History in CLAUDE.md is rejected.
fixture; echo 'Rule added 2026-03-04.' >> CLAUDE.md;      run "ISO date" 2 'contains history'
fixture; echo 'Since 4 March 2026 we do X.' >> CLAUDE.md; run "day month year" 2 'contains history'
fixture; echo 'Since March 4, 2026 we do X.' >> CLAUDE.md; run "month day, year" 2 'contains history'
fixture; echo 'Updated 2026: use tabs.' >> CLAUDE.md;     run "amendment note" 2 'contains history'
fixture; echo 'Amended (on 2026) to allow X.' >> CLAUDE.md; run "amendment note, bracketed" 2 'contains history'
for h in 'Status' 'Changelog' 'History' 'Session log' 'Current status' 'Recent changes' 'status:'; do
  fixture; echo "## $h" >> CLAUDE.md;                run "heading '$h'" 2 'contains history'
done

# Things that are not history pass.
fixture; echo '## HTTP status codes' >> CLAUDE.md;        run "heading containing 'status'" 0 ''
fixture; echo '## Git history rewriting is banned' >> CLAUDE.md; run "heading containing 'history'" 0 ''
fixture; echo '## Status codes the API returns' >> CLAUDE.md; run "heading starting with 'Status'" 0 ''
fixture; echo 'Check the status page before deploying.' >> CLAUDE.md; run "'status' in prose" 0 ''
fixture; echo 'Updated dependencies need a full test run.' >> CLAUDE.md; run "'Updated' without a year" 0 ''
fixture; echo 'Header: anthropic-version: 2023-06-01 <!-- check-docs:allow-date -->' >> CLAUDE.md
                                                     run "marked date" 0 ''
# The marker covers the date check only, and only its own line.
fixture; echo 'Updated 2026-03-04: new rule <!-- check-docs:allow-date -->' >> CLAUDE.md
                                                     run "marker on an amendment note" 2 'contains history'
fixture; printf 'v 2023-06-01 <!-- check-docs:allow-date -->\nAdded 2026-03-04.\n' >> CLAUDE.md
                                                     run "marker does not cover other lines" 2 'contains history'
# Dates are allowed outside CLAUDE.md.
fixture; echo '# Progress — updated 2026-03-04' >> docs/PROGRESS.md; run "date in PROGRESS.md" 0 ''

echo "check-docs tests: $pass passed, $failed failed"
[ "$failed" -eq 0 ]
