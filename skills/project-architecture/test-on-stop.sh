#!/usr/bin/env bash
# test-on-stop.sh — tests for templates/on-stop.sh.
# Expected results come from the behaviour table at the top of on-stop.sh and SKILL.md §9
# ("The Stop hook"), not from the script's code. Run: bash test-on-stop.sh
here="$(cd "$(dirname "$0")" && pwd)"
script="$here/templates/on-stop.sh"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
pass=0; failed=0
unset CLAUDE_PROJECT_DIR ON_STOP_TIMEOUT
export TMPDIR="$work/tmp"; mkdir -p "$TMPDIR"

# The fake check lives in the project; what it does is controlled from outside the
# project, so controlling it never counts as a change to the working tree.
export CTL="$work/ctl"
FIRST='{"hook_event_name":"Stop","stop_hook_active":false}'
AGAIN='{"hook_event_name":"Stop","stop_hook_active": true}'

# fixture [nogit]: a fresh project whose check passes
fixture() {
  cd "$work" && rm -rf proj ctl tmp/* && mkdir -p proj/scripts ctl && cd proj || exit 1
  cat > scripts/check.sh <<'EOF'
echo $(( $(cat "$CTL/runs" 2>/dev/null || echo 0) + 1 )) > "$CTL/runs"
[ -f "$CTL/sleep" ] && sleep "$(cat "$CTL/sleep")"
[ -f "$CTL/lines" ] && seq 1 "$(cat "$CTL/lines")"
echo "check output marker"
exit "$(cat "$CTL/rc" 2>/dev/null || echo 0)"
EOF
  echo 'v1' > app.txt
  if [ "$1" != nogit ]; then
    git init -q . 2>/dev/null
    git -c user.name=t -c user.email=t@t -c core.autocrlf=false add -A 2>/dev/null
    git -c user.name=t -c user.email=t@t commit -qm init 2>/dev/null
  fi
}
check_exits() { echo "$1" > "$CTL/rc"; }
runs() { cat "$CTL/runs" 2>/dev/null || echo 0; }

# hook <stdin json>: runs the hook; sets rc, out (stdout), err (stderr)
hook() {
  out="$(bash "$script" 2>"$work/err" <<<"$1")"; rc=$?
  err="$(cat "$work/err")"
}
ok() { pass=$((pass + 1)); }
bad() { echo "FAIL $1"; failed=$((failed + 1)); }
# expect <name> <exit code> <check runs so far>
expect() {
  if [ "$rc" -ne "$2" ]; then bad "$1: exit $rc, expected $2 (stderr: $err)"
  elif [ "$(runs)" -ne "$3" ]; then bad "$1: check ran $(runs) times, expected $3"
  else ok; fi
}
has() { if grep -qF -- "$3" <<<"$2"; then ok; else bad "$1: lacks '$3' in: $2"; fi; }
hasnt() { if grep -qF -- "$3" <<<"$2"; then bad "$1: must not contain '$3'"; else ok; fi; }

# --- nothing to check
fixture; rm scripts/check.sh; hook "$FIRST";  expect "no check.sh lets Claude stop" 0 0
[ -z "$out$err" ] && ok || bad "no check.sh prints nothing"

# --- pass and fail
fixture; hook "$FIRST";                       expect "passing check lets Claude stop" 0 1
fixture; check_exits 1; hook "$FIRST";        expect "failing check (exit 1) sends Claude back" 2 1
has "failure shows the check's output" "$err" "check output marker"
has "failure says which try it is" "$err" "try 1 of 3"
fixture; check_exits 7; hook "$FIRST";        expect "any non-zero exit sends Claude back" 2 1

# --- only the end of a long output is passed on
fixture; check_exits 1; echo 500 > "$CTL/lines"; hook "$FIRST"
has "long output keeps its end" "$err" "check output marker"
if grep -qx 1 <<<"$err"; then bad "long output drops its start"; else ok; fi
[ "$(wc -l <<<"$err")" -le 110 ] && ok || bad "long output is cut to about 100 lines, got $(wc -l <<<"$err")"

# --- unchanged tree: the check is not run again
fixture; hook "$FIRST"; hook "$FIRST";        expect "unchanged after a pass: not run again" 0 1
[ -z "$out" ] && ok || bad "unchanged after a pass prints nothing"
fixture; hook "$FIRST"; echo v2 > app.txt; hook "$FIRST"
                                              expect "tracked file edited: runs again" 0 2
fixture; hook "$FIRST"; echo new > new.txt; hook "$FIRST"
                                              expect "new untracked file: runs again" 0 2
fixture; echo a > new.txt; hook "$FIRST"; echo b > new.txt; hook "$FIRST"
                                              expect "untracked file's content changed: runs again" 0 2
fixture; hook "$FIRST"; rm app.txt; hook "$FIRST"
                                              expect "file deleted: runs again" 0 2
fixture; echo 'ignored.log' > .gitignore; hook "$FIRST"; echo x > ignored.log; hook "$FIRST"
                                              expect "ignored file changed: not run again" 0 1
fixture; hook "$FIRST"; echo v2 > app.txt; check_exits 1; hook "$FIRST"
                                              expect "a change after a pass can fail" 2 2
fixture; hook "$FIRST"; echo v2 > app.txt; git -c user.name=t -c user.email=t@t commit -qam c 2>/dev/null; hook "$FIRST"
                                              expect "committed change: runs again" 0 2
fixture; hook "$FIRST"; echo v2 > app.txt; hook "$FIRST"; echo v1 > app.txt; hook "$FIRST"
                                              expect "back to an earlier content still runs (only the last stop counts)" 0 3

# --- a failure is never remembered as a pass
fixture; check_exits 1; hook "$FIRST"; hook "$FIRST"
                                              expect "unchanged after a failure: runs again" 2 2

# --- three tries, then Claude may stop
fixture; check_exits 1
hook "$FIRST";                                expect "try 1 sends Claude back" 2 1
hook "$AGAIN";                                expect "try 2 sends Claude back" 2 2
has "try 2 is numbered" "$err" "try 2 of 3"
hook "$AGAIN";                                expect "try 3 lets Claude stop" 0 3
has "giving up warns the owner" "$out" '"systemMessage"'
has "giving up says the work is not verified" "$out" "not verified"
hook "$FIRST";                                expect "unchanged after giving up: not run again" 0 3
has "unchanged after giving up still warns" "$out" "was failing"
echo v2 > app.txt; hook "$FIRST";             expect "a change after giving up starts over" 2 4
has "starting over counts from 1" "$err" "try 1 of 3"

# --- fixing it on a later try
fixture; check_exits 1; hook "$FIRST"; check_exits 0; echo fix > app.txt; hook "$AGAIN"
                                              expect "pass on try 2 lets Claude stop" 0 2
check_exits 1; echo v3 > app.txt; hook "$FIRST"; hook "$AGAIN"
                                              expect "a pass resets the count" 2 4
has "count after a pass restarts" "$err" "try 2 of 3"

# --- a new turn starts a new count, even with tries left over from an interrupted one
fixture; check_exits 1; hook "$FIRST"; hook "$AGAIN"; echo v2 > app.txt; hook "$FIRST"
                                              expect "new turn after 2 failures sends Claude back" 2 3
has "new turn counts from 1" "$err" "try 1 of 3"

# --- timeout
if timeout --version >/dev/null 2>&1; then
  fixture; echo 5 > "$CTL/sleep"; export ON_STOP_TIMEOUT=1; hook "$FIRST"; unset ON_STOP_TIMEOUT
                                              expect "a check that hangs sends Claude back" 2 1
  has "timeout is named" "$err" "timed out after 1s"
else
  echo "SKIP timeout tests: no coreutils timeout here"
fi

# --- CLAUDE_PROJECT_DIR is used when the hook starts somewhere else
fixture; check_exits 1; cd "$work"; export CLAUDE_PROJECT_DIR="$work/proj"; hook "$FIRST"; unset CLAUDE_PROJECT_DIR
                                              expect "runs in CLAUDE_PROJECT_DIR" 2 1

# --- not a git repository: every stop runs the check, the three tries still apply
fixture nogit; hook "$FIRST"; hook "$FIRST";  expect "no git: runs every time" 0 2
fixture nogit; check_exits 1
hook "$FIRST";                                expect "no git: failure sends Claude back" 2 1
hook "$AGAIN"; hook "$AGAIN";                 expect "no git: try 3 lets Claude stop" 0 3
has "no git: giving up warns the owner" "$out" "not verified"

echo "$pass passed, $failed failed"
[ "$failed" -eq 0 ]
