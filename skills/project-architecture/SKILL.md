---
name: project-architecture
description: "Standard project doc layout: lean CLAUDE.md with build loop, PROGRESS.md, docs/, decision records, path-scoped rules, and enforced doc limits plus secret scanning. Use when creating or restructuring a project."
disable-model-invocation: true
---

# Project documentation architecture

This is the standard layout for every project. Use it when creating a project, and when
restructuring an existing one. It exists to keep always-loaded context small, keep facts
current, and let any new session pick up work without re-discovering it.

The principle: **load what every session needs automatically; load everything else only when
a specific trigger says so.** Anything always loaded must be short and current.

---

## 1. Layout

```
project/
├── CLAUDE.md                 # ≤200 lines, tracked in git; imports @docs/PROGRESS.md
├── CLAUDE.local.md           # gitignored: IPs, local tool paths, SSH hosts, machine quirks
├── .claude/
│   ├── settings.json         # shared permissions allowlist and hooks
│   └── rules/                # path-scoped rules, auto-loaded when matching files are touched
│       ├── security.md       #   e.g. paths: app/auth/**, app/api/**
│       └── ui.md             #   e.g. paths: templates/**, apps/mobile/**
└── docs/
    ├── PROGRESS.md           # ≤100 lines, always loaded: state, active constraints, handoff
    ├── spec.md               # WHAT is being built (stable)
    ├── buildplan.md          # HOW and in what order: phases + done criteria
    ├── architecture.md       # modules, data flow, boundaries, interfaces
    ├── ui.md                 # optional: UI projects only
    ├── security.md           # optional: auth, user data, secrets, payments, public deploy
    ├── decisions/NNNN-*.md   # one decision record per file, never edited after the fact
    └── archive/              # finished plans, superseded specs; never loaded
```

Small projects can skip files that would be empty. A 1-day tool may need only CLAUDE.md and
PROGRESS.md. Don't create placeholder docs.

## 2. What each file is for

| File | Loaded | Contains | Never contains | Updated |
|---|---|---|---|---|
| CLAUDE.md | Always | Invariants, real commands, code map, gotchas, definition of done, build loop, routing table | Status, history, changelogs, dated amendments, specs, completed task lists | When a rule, command or path changes |
| CLAUDE.local.md | Always (local) | Machine-specific facts | Anything other machines need | As needed |
| docs/PROGRESS.md | Always (via `@` import) | Current phase, active constraints, verified state, handoff | History of how we got here, finished-step narratives | **Rewritten** at end of each session, never appended to |
| .claude/rules/*.md | When matching files are touched | Short must-follow rules for that area (≤60 lines each) | Long rationale (that goes in docs/) | When the rules change |
| docs/spec.md | On trigger | Product/system requirements, scope, out-of-scope | Implementation order, status | Rarely; record changes as decisions |
| docs/buildplan.md | On trigger | Phases, steps, done criteria per phase | Status narratives (status lives in PROGRESS) | Finished phases collapse to one line |
| docs/architecture.md | On trigger | Components, data flow, interfaces, invariants with reasons | Code that can be read directly | When structure changes |
| docs/ui.md | On trigger | Visual language, components, accessibility rules | — | When design changes |
| docs/security.md | On trigger | Threat model, data classes, auth model, secret handling, review checklist | Actual secrets | When the attack surface changes |
| docs/decisions/ | On trigger | Context, decision, rejected options, consequences | — | New decision means a new file; never rewrite old ones |
| docs/archive/ | Never | Anything superseded | — | Move things here; don't delete history |

## 3. CLAUDE.md skeleton (≤200 lines)

```markdown
# <Project> — CLAUDE.md
@docs/PROGRESS.md

## What this is
3–5 lines: purpose, users, current maturity. Current phase: see PROGRESS.md.

## Hard rules
Invariants that must never break, each with a one-line reason.
Project-specific overrides of the global CLAUDE.md go here, stated explicitly.

## Commands (verified working)
setup · fast tests · full tests · lint/typecheck · run · build · deploy
Include required env vars, slow-test markers, how long the slow ones take.

## Code map
10–20 lines: where things live and which module owns what.

## Gotchas / known failure modes
Traps that have cost time before: tool quirks, flaky tests, environment issues,
ordering requirements. Add one every time a session loses time to something.

## Definition of done
Which checks must pass, what must be updated (PROGRESS.md, decision record, README).

## How we work (build loop)
**Session start**
1. Read PROGRESS.md (already loaded). Check the repo matches its "Verified state"
   (branch, uncommitted work, last checks). If it doesn't, report the difference first.
2. Confirm the next step with the owner if the handoff is unclear or more than a few days old.

**Each step**
3. Read the build plan section for the current phase, plus any doc the "Where to look"
   table points to for this kind of change.
4. Work in small steps: change → run the relevant checks → next. Never leave the build broken
   between steps.
5. Commit each logical change with its tests (global Rule 13).

**End of each phase**
6. Run the full definition of done.
7. Review the phase's changes: `/code-review`, `/simplify`, and `/security-review` if the
   phase touched <the sensitive areas for this project>. Fix or record findings.
8. Drift check: does the code still match docs/spec.md and docs/architecture.md? Update the
   doc, or flag the difference to the owner. Never leave them silently out of sync.
9. Collapse the finished phase to one line in docs/buildplan.md.
10. Check the stop/pivot criteria if the build plan marks this phase for it.

**Session end** (whenever something changed)
11. Rewrite PROGRESS.md: current phase, active constraints, verified state, handoff.
12. Write a decision record for any hard-to-reverse choice made this session.
13. Add any trap that cost time to Gotchas. Fix any command or path here that proved wrong.
14. Run `scripts/check-docs.sh`. It must pass before the session ends; trim, never raise limits.

**Project end**
15. Run `~/.claude/skills/final-review/SKILL.md` before launch or release.
16. Retrospective: 5–10 lines in docs/decisions/ or PROGRESS on what worked and what wasted
    time; propose changes to the global guides if a lesson applies beyond this project.

## Where to look
| Before you… | Read |
|---|---|
| start or plan a phase | docs/buildplan.md (that phase only) |
| change module boundaries or data flow | docs/architecture.md |
| touch auth, uploads, secrets, user data | docs/security.md |
| change UI | docs/ui.md |
| question a past choice | docs/decisions/ |
```

Adapting the build loop to a project:
- Keep the loop's steps; fill in the project-specific parts: which checks run after each
  step (fast tests, lint, a simulation), which areas trigger `/security-review`, and any
  extra phase-end check the domain needs (e.g. a benchmark, a visual check, a measurement
  against a target). Drop steps that don't apply and say why in one line.
- Keep it under ~35 lines. It loads every session, so it must stay a checklist, not prose.
- The loop replaces per-project "how to work" essays. Don't add a second process section.

Rules for writing CLAUDE.md:
- Every command, path and claim must be true *today*. If one turns out wrong, fix it in the
  same session.
- No dates, "Added 2026-…", "Amendment", or "Status" sections. State the current rule only.
- Don't restate the global CLAUDE.md (fail loud, tests in same commit, etc.).
- Don't document what the code already says clearly: schemas, full directory trees, every
  make target. Point to the source instead.
- Repeated standards shared by several repos go in one shared file imported with
  `@~/path/to/STANDARDS.md`, not pasted into each project.

## 4. PROGRESS.md skeleton (≤100 lines)

```markdown
# Progress — updated YYYY-MM-DD

## Current phase
Phase N, step M of K (buildplan §N). One line on the goal of this phase.

## Active constraints
≤15 lines. Only decisions that change what the next session should do, one line each,
linking to the decision record. Remove a line when it stops affecting the work.
- Sector scores hidden from UI (decisions/0031).

## Verified state
- Branch / last commit:
- Last passing checks: (e.g. `make test` 412 passed; formal NOT run)
- Uncommitted or in-flight work:

## Handoff
- Next steps: 1–3 concrete actions, in order.
- Open questions for the owner:
- Traps hit this session (move to CLAUDE.md Gotchas if they will recur):
```

Rules for PROGRESS.md:
- Rewrite it at the end of every session that changed something. Never append a log.
- History belongs in git and decisions/, not here.
- When a phase finishes, summarize it in one line in buildplan.md and drop it from PROGRESS.
- When the project is finished, shrink PROGRESS to ~10 lines: final state + future work.

## 5. Decision records (docs/decisions/NNNN-short-title.md)

```markdown
# NNNN — <title>
Date: YYYY-MM-DD · Status: accepted | superseded by NNNN
## Context        what forced a choice
## Decision       what was chosen
## Rejected       alternatives and why not
## Consequences   what this constrains going forward
```
Write one for any choice a future session might reasonably undo or question.
To change a decision, write a new record that supersedes the old one.

## 6. Path-scoped rules (.claude/rules/*.md)

Use these for rules that must be followed whenever certain files are edited, so they don't
depend on Claude remembering to open a doc.

```markdown
---
paths:
  - "app/auth/**"
  - "app/api/**"
---
# Security rules for auth and API code
- Every query is tenant-scoped; never bypass RLS.
- Validate all input with the schema layer; never trust client IDs.
- Never log tokens, passwords, or personal data.
Full threat model: docs/security.md
```
Keep each under ~60 lines: the rules, plus a pointer to the full doc.

## 7. Lifecycle

| Stage | What changes |
|---|---|
| New project | Write spec.md first. Then a minimal CLAUDE.md (what, hard rules, routing) + PROGRESS.md. Add commands and code map as soon as they exist. |
| Building | Each phase: read its section of buildplan.md, work, rewrite PROGRESS, write decision records as choices are made, add gotchas as they're found. |
| Phase finished | Collapse the phase in buildplan.md to one line with its result. Remove its constraints from PROGRESS if no longer relevant. |
| Project finished | Move buildplan/spec to archive/ if nothing else refers to them. PROGRESS → ~10 lines. CLAUDE.md keeps commands, code map, gotchas. |
| Restarted later | Read PROGRESS, verify commands still work, fix CLAUDE.md before doing new work. |

## 8. Parallel sessions and worktrees

- Only the main session rewrites PROGRESS.md. Worktree or subagent sessions report back what
  they did, verified and left open; the main session merges that into PROGRESS.
- Decision records are safe to write in parallel (separate files).
- Delete finished worktrees; stale copies of CLAUDE.md pollute searches.

## 9. Enforcement (mandatory)

Every "keep it lean" rule written only as prose has eventually been broken. Leanness and
secret safety are therefore enforced by code, in every project, from the first commit.

### Non-negotiable rules
- **Never bypass the checks:** no `git commit --no-verify`, no disabling hooks, no skipping
  them in CI.
- **Never raise a limit or weaken a check** to make it pass. Trim the docs instead. Changing
  a limit needs the owner's explicit approval, recorded in a decision record.
- **Fix violations by moving content, not deleting it:** status → PROGRESS.md, history →
  git or docs/decisions/, specs and long rules → docs/. The owner's material is never lost.
- A failing check is a Blocker: fix it before any other work in that session.

### The limits
| File | Lines | Bytes |
|---|---|---|
| CLAUDE.md | 200 | 12,000 |
| docs/PROGRESS.md | 100 | 6,000 |
| CLAUDE.local.md | 40 | 2,000 |
| each .claude/rules/*.md | 60 | 3,000 |
| any single line in these files | — | 600 characters |
| CLAUDE.md + CLAUDE.local.md + all their `@` imports, combined | — | 24,000 (~6k tokens) |

CLAUDE.md also may not contain history: dates, "Added / Amended / Updated <year>" notes, or
Status, Changelog, History or Session-log headings.

### Three layers
1. **Claude Code hook:** runs the doc check after every file edit, so Claude sees a violation
   immediately and fixes it in the same session.
2. **Git pre-commit hook:** runs the doc check and a secret scan on staged changes. Nothing
   bloated or secret can be committed.
3. **CI** (if the project has CI): repeats both, catching clones without the hook installed.

### Setup (once per project; part of the before-project-start skill, Phase 5, and of restructuring)
1. Add `scripts/check-docs.sh` and `.githooks/pre-commit` (below).
2. Mark them executable in git: `git update-index --chmod=+x scripts/check-docs.sh .githooks/pre-commit`.
3. Point git at the hooks: `git config core.hooksPath .githooks`. This is per clone, so list
   it under "setup" in CLAUDE.md Commands.
4. Install gitleaks on every machine that commits (Windows and WSL separately):
   https://github.com/gitleaks/gitleaks/releases. Without it, the pre-commit hook blocks
   commits rather than skip the scan.
5. Scan the full history once: `gitleaks git --redact -v`. Any real secret found must be
   rotated, not just removed.
6. Add the Claude Code hook to `.claude/settings.json` (below).
7. Prove it works: add a 201st line to CLAUDE.md and confirm both the Claude hook and a
   test commit reject it; then remove the line.

For an existing project whose docs are already over the limits, restructure first (§10),
then install the hooks, so they start from a passing state.

### scripts/check-docs.sh
```bash
#!/usr/bin/env bash
# check-docs.sh — keep always-loaded Claude docs lean. Exit 2 on any violation.
# Limits are deliberate. Raising one needs the owner's explicit approval; trim instead.
MAX_CLAUDE_LINES=200;   MAX_CLAUDE_BYTES=12000
MAX_PROGRESS_LINES=100; MAX_PROGRESS_BYTES=6000
MAX_LOCAL_LINES=40;     MAX_LOCAL_BYTES=2000
MAX_RULE_LINES=60;      MAX_RULE_BYTES=3000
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

# No history in CLAUDE.md: dates, amendment notes, status/changelog sections.
if [ -f CLAUDE.md ]; then
  mon='(January|February|March|April|May|June|July|August|September|October|November|December)'
  hits=$(grep -nE "[0-9]{4}-[0-9]{2}-[0-9]{2}|\b[0-9]{1,2} $mon [0-9]{4}|\b$mon [0-9]{1,2},? [0-9]{4}|\b(Added|Amended|Amendment|Clarification|Updated|Changed) \(?(on )?[0-9]{4}|^#+ .*(Status|Changelog|Change log|History|Session log|Update log)" CLAUDE.md | cut -c1-80)
  [ -z "$hits" ] || err "CLAUDE.md contains history (move it to PROGRESS.md, docs/decisions/ or git):
$hits"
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
```

### .githooks/pre-commit
```bash
#!/usr/bin/env bash
# pre-commit — lean docs + no secrets. Never bypass with --no-verify.
root="$(git rev-parse --show-toplevel)" || exit 1
bash "$root/scripts/check-docs.sh" || exit 1
if ! command -v gitleaks >/dev/null 2>&1; then
  echo "pre-commit: gitleaks is not installed, so the secret scan cannot run." >&2
  echo "Install it (https://github.com/gitleaks/gitleaks/releases), then commit again." >&2
  exit 1
fi
gitleaks git --pre-commit --redact --staged --verbose || {
  echo "pre-commit: possible secret in staged changes. Remove it; if it was real, rotate it." >&2
  exit 1; }
```
If gitleaks flags something that is not a secret (a test fixture, a public key), add a
narrow allow rule in `.gitleaks.toml` or a `.gitleaksignore` entry for that one finding.
Never disable the scan.

### .claude/settings.json (Claude Code hook)
```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/scripts/check-docs.sh\"" }
        ]
      }
    ]
  }
}
```
Exit code 2 sends the script's message back to Claude, which must fix the violation before
continuing. The check takes milliseconds, so running it after every edit costs nothing. Merge
this into any existing settings rather than replacing them.

### CI (if the project has CI)
Run `bash scripts/check-docs.sh` and a full `gitleaks git --redact -v` on every push. A
failure blocks merging.

## 10. Restructuring an existing project

1. Measure: line and byte counts of CLAUDE.md and everything it imports.
2. Move status, history and dated notes out of CLAUDE.md. Current state goes to PROGRESS.md;
   past choices go to decisions/ (or stay in git history).
3. Move specs, phase breakdowns and long standards to spec.md, buildplan.md, security.md, ui.md.
4. Verify every command and path still in CLAUDE.md against the repo; fix or remove wrong ones.
5. Add the missing sections: commands, code map, gotchas, definition of done, routing table.
6. Add path-scoped rules for areas with must-follow rules.
7. Install the enforcement (§9) once the docs pass the check, and prove it rejects a
   violation.
8. Show the owner a before/after size comparison and the list of moved sections before
   deleting anything. Move content, don't drop it.

## 11. Anti-patterns

- CLAUDE.md as the build spec: fine on day 1, stale weight by week 3.
- Status paragraphs or changelogs in CLAUDE.md.
- PROGRESS.md as an append-only session log.
- "Read X when needed" without a concrete trigger.
- Documented commands that don't exist, or real commands that aren't documented.
- The same standards pasted into many repos instead of imported from one file.
- CLAUDE.md gitignored and backed up by hand. Track it; put machine-specific facts in
  CLAUDE.local.md.
- Misnamed files (e.g. `DMA.md.md`): Claude Code only auto-loads `CLAUDE.md` and
  `CLAUDE.local.md`.
