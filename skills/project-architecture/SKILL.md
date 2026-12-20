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
├── CLAUDE.md                 # ≤250 lines, tracked in git; imports @docs/PROGRESS.md
├── CLAUDE.local.md           # gitignored: IPs, local tool paths, SSH hosts, machine quirks
├── .claude/
│   ├── settings.json         # shared permissions allowlist and hooks
│   └── rules/                # path-scoped rules, auto-loaded when matching files are touched
│       ├── security.md       #   e.g. paths: app/auth/**, app/api/**
│       └── ui.md             #   e.g. paths: templates/**, apps/mobile/**
└── docs/
    ├── PROGRESS.md           # ≤150 lines, always loaded: state, active constraints, handoff
    ├── spec.md               # WHAT is being built (stable)
    ├── buildplan.md          # the ORDER: index of phases, one line or paragraph each
    ├── phases/NN-name.md     # ≤150 lines each: one phase as a complete work order (§4a)
    ├── architecture.md       # modules, data flow, boundaries, interfaces
    ├── ui.md                 # optional: UI projects only
    ├── design/pages/         # optional: approved static HTML design, the reference for the UI
    ├── security.md           # optional: auth, user data, secrets, payments, public deploy
    ├── decisions/NNNN-*.md   # one decision record per file; only its Status line ever changes
    ├── retrospective.md      # written once, at project end: what worked, what wasted time
    └── archive/              # finished plans, superseded specs; never loaded
```

Small projects can skip files that would be empty. A 1-day tool may need only CLAUDE.md and
PROGRESS.md. Don't create placeholder docs.

## 2. What each file is for

| File | Loaded | Contains | Never contains | Updated |
|---|---|---|---|---|
| CLAUDE.md | Always | Invariants, real commands, code map, gotchas, definition of done, build loop, routing table | Status, history, changelogs, dated amendments, specs, completed task lists | When a rule, command or path changes |
| CLAUDE.local.md | Always (local) | Machine-specific facts | Anything other machines need | As needed |
| docs/PROGRESS.md | Always (via `@` import) | Current phase, active constraints, verified state, handoff | History of how we got here, finished-step narratives | **Rewritten** after each completed step, never appended to |
| .claude/rules/*.md | When matching files are touched | Short must-follow rules for that area (≤60 lines each) | Long rationale (that goes in docs/) | When the rules change |
| docs/spec.md | On trigger | Product/system requirements, scope, out-of-scope | Implementation order, status | Rarely; record changes as decisions |
| docs/buildplan.md | On trigger | The ordered list of phases: goal and state of each, where stop/pivot is checked | Steps and detail (they live in the phase file); status narratives | When a phase finishes or the order changes |
| docs/phases/NN-name.md | The current one, at every session start | One phase as a work order: goal, spec items, out of scope, what it touches, steps, done-when (§4a) | Other phases; anything not needed to build this one | Written one phase ahead, revised when it becomes current; archived when it ends |
| docs/architecture.md | On trigger | Components, data flow, interfaces, invariants with reasons. Past ~300 lines, split into `docs/architecture/<component>.md` and keep this file as the index | Code that can be read directly | When structure changes |
| docs/ui.md | On trigger | Visual language, components, accessibility rules | — | When design changes |
| docs/design/pages/ | On trigger (the page being built) | The approved design as static HTML, one file per page, from before-project-start Phase 3b | Production code; anything the owner has not approved | Only with the owner's OK, and before the product changes |
| docs/security.md | On trigger | Threat model, data classes, auth model, secret handling, review checklist | Actual secrets | When the attack surface changes |
| docs/decisions/ | On trigger | Context, decision, rejected options, consequences | — | New decision means a new file; old ones change only their Status line |
| docs/archive/ | Never | Anything superseded | — | Move things here; don't delete history |

## 3. CLAUDE.md skeleton (≤250 lines)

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
ordering requirements. Add one every time a session loses time to something; remove
it when it stops being true (build loop, end of each phase).

## Definition of done
Which checks must pass (`scripts/check.sh` runs them; the Stop hook enforces it), what
must be updated (PROGRESS.md, decision record, README).

## How we work (build loop)
**Session start**
1. Read PROGRESS.md (already loaded). Check the repo matches its "Verified state"
   (branch, uncommitted work, last checks). If it doesn't, report the difference first.
2. Confirm the next step with the owner if the handoff is unclear or more than a few days old.

**Each step**
3. Read the current phase file in full (docs/phases/NN-*.md, named in PROGRESS.md), plus
   any doc the "Where to look" table points to for this kind of change. Build only that
   file's steps, in order. If something you need is not specified there or in the spec,
   look in docs/ or ask the owner. Never invent a requirement, an interface or a result.
4. Work in small steps: change → run the relevant checks → next. Never leave the build broken
   between steps.
5. Commit each logical change with its tests (global CLAUDE.md, "Hygiene and commits").
   When a step is complete, rewrite PROGRESS.md (current phase, active constraints, verified
   state, handoff) before starting the next one. A session can end without warning.
   Only the main session writes PROGRESS.md: a worktree or subagent session reports what it
   did, verified and left open, and the main session merges that in.

**End of each phase**
6. Run the full definition of done. Go through the phase file's done-when list and show
   the evidence for each item (command output, observed result). No evidence means not done.
7. Review the phase's changes: `/code-review`, `/simplify`, and `/security-review` if the
   phase touched <the sensitive areas for this project>. Fix or record findings.
8. Drift check: does the code still match docs/spec.md and docs/architecture.md? Update the
   doc, or flag the difference to the owner. Never leave them silently out of sync.
9. Mark the phase done in docs/buildplan.md with a one-line result. Move its file to
   docs/archive/phases/. Go through Gotchas and remove each one that no longer applies:
   the tool was fixed, a check now enforces it, or it has not come up since.
10. Check the stop/pivot criteria if the build plan marks this phase for it. Then revise
    the next phase's file with what this phase taught, and get the owner's OK on it before
    building. Write the file for the phase after that from its entry in buildplan.md and
    the spec: same headings, ≤150 lines, small enough to finish in one session (split it
    if not).

**Session end** (whenever something changed)
11. Check PROGRESS.md is current (step 5 keeps it so); add open questions for the owner.
12. Write a decision record for any choice made this session that is hard to reverse,
    surprising without context, and a real trade-off (all three). One file per decision,
    `docs/decisions/NNNN-short-title.md`: Date, Status, then Context, Decision, Rejected,
    Consequences. To change a decision, write a new record; the old one changes only its
    Status line ("superseded by NNNN").
13. Add any trap that cost time to Gotchas. Fix any command or path here that proved wrong.
14. Run `scripts/check-docs.sh`. It must pass before the session ends; trim, never raise limits.

**Project end**
15. Run `~/.claude/skills/final-review/SKILL.md` before launch or release.
16. Retrospective: 5–10 lines in docs/retrospective.md on what worked and what wasted
    time; propose changes to the global guides if a lesson applies beyond this project.

## Where to look
| Before you… | Read |
|---|---|
| start a session or a step | the current phase file in docs/phases/ |
| plan the next phase or check the order | docs/buildplan.md |
| change module boundaries or data flow | docs/architecture.md |
| touch auth, uploads, secrets, user data | docs/security.md |
| change UI | docs/ui.md, and the page's file in docs/design/pages/ (the UI must match it) |
| question a past choice | docs/decisions/ |
```

Adapting the build loop to a project:
- Keep the loop's steps; fill in the project-specific parts: which checks run after each
  step (fast tests, lint, a simulation), which areas trigger `/security-review`, and any
  extra phase-end check the domain needs (e.g. a benchmark, a visual check, a measurement
  against a target). Drop steps that don't apply and say why in one line.
- Keep it under ~50 lines. It loads every session, so it must stay a checklist, not prose.
- A small project with a single buildplan.md (§4a) has no phase files: in steps 3, 6, 9 and
  10 write "the current phase's section of docs/buildplan.md" instead.
- A short-lane project has only a one-page docs/spec.md: in steps 3 and 6 write "the Steps
  and Done-when sections of docs/spec.md", and drop steps 9 and 10.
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

## 4. PROGRESS.md skeleton (≤150 lines)

```markdown
# Progress — updated YYYY-MM-DD

## Current phase
Phase N, step M of K (docs/phases/NN-name.md). One line on the goal of this phase.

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
- Rewrite it after each completed step, not at session end: Claude is not told when a
  session is about to end. Never append a log.
- History belongs in git and decisions/, not here.
- When a phase finishes, summarize it in one line in buildplan.md and drop it from PROGRESS.
- When the project is finished, shrink PROGRESS to ~10 lines: final state + future work.

## 4a. Build plan and phase files

A session that is handed a whole large plan starts skipping steps and inventing details. So
the plan is cut into pieces a session can hold: `docs/buildplan.md` says only what the phases
are and in what order, and each phase gets its own file that is a complete work order. A
build session reads one phase file and builds only that.

### docs/buildplan.md (the index)
```markdown
# Build plan
| # | Phase | Goal | State |
|---|---|---|---|
| 01 | skeleton | Runs end to end with one hard-coded case | done: <one-line result> |
| 02 | <name> | <goal> | current: docs/phases/02-<name>.md |
| 03 | <name> | <a few lines: goal and the main things it must deliver> | not detailed yet |

Stop/pivot is checked after phases: NN, NN (criteria in docs/spec.md).
```

### docs/phases/NN-name.md (one phase)
```markdown
# Phase NN — <name>
Goal: what exists and works when this phase is done, in one or two lines.

## Implements
The spec items this phase delivers (story or requirement numbers from docs/spec.md).

## Design
The pages in docs/design/pages/ this phase implements. (Omit if the phase builds no UI or
the project has no design pages.)

## Out of scope for this phase
What is deliberately left for later, so it is not built now.

## Touches
Components and interfaces this phase adds or changes (names from docs/architecture.md),
and the ones it relies on but must not change.

## Steps
Each step is about one commit and can be checked on its own.
1. Write the acceptance tests for this phase in tests/acceptance/ — check: they run, and
   fail only because the feature does not exist yet. Owner reviews them before step 2.
2. <what to build> — check: <command or observable result>

## Done when
- [ ] <a command that must pass, or a result that must be observed>

## Open questions
Decisions the owner must make for this phase. Empty before building starts.
```

Rules:
- **A phase fits in one session.** If its file passes 150 lines, or the work clearly won't
  finish in one session, split it into two phases. The check enforces the line limit (§9).
- **Steps leave no design decisions.** Someone could build each step without choosing a
  structure, an interface or an error behaviour themselves. If a step needs such a choice,
  it goes under Open questions and is settled first.
- **Every done-when item is checkable:** a command or an observable result, never "works
  well". A phase that implements design pages has a done-when item per page: the built
  screen and its design page screenshotted at phone and desktop width (recipe in CLAUDE.md
  Commands), the images compared, and any difference listed for the owner.
- **Acceptance tests come first and stay fixed.** A phase that changes behaviour starts by
  writing tests in `tests/acceptance/` that check its done-when results the way a user
  would see them (the real flow, not internals), aimed at what could look fine and still
  be wrong. They are committed before the code, and `scripts/check.sh` runs them. After
  that an edit to that folder needs the owner's approval: the template `settings.json`
  makes Claude Code ask before each one (§9), so a failing test gets the code fixed, not
  the test. A phase with nothing to test this way (docs, setup) drops the step and says so.
- **Detail only the current phase and the next one.** Later phases stay as a few lines in
  the index. Each is written out one phase ahead and revised when it becomes current, with
  what the earlier phases taught (build loop step 10). A fully detailed phase 9 written
  before phase 1 exists goes stale.
- **Finished phase files move to `docs/archive/phases/`.** The index keeps the one-line result.
- **Small projects** (days, one component, three phases or fewer) can skip `docs/phases/`
  and keep the phases as sections of `buildplan.md`, each with the same headings.

## 5. Decision records (docs/decisions/NNNN-short-title.md)

```markdown
# NNNN — <title>
Date: YYYY-MM-DD · Status: accepted | superseded by NNNN
## Context        what forced a choice
## Decision       what was chosen
## Rejected       alternatives and why not
## Consequences   what this constrains going forward
```
Write one only when all three are true: the choice is hard to reverse, it would surprise a
future reader without context, and there were genuine alternatives. (The same test as the
before-project-start skill, Phase 4.) Anything less goes in a commit message.
To change a decision, write a new record that supersedes the old one. The only edit ever
made to an old record is its Status line.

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
| New project | The before-project-start skill writes the spec, build plan and phase files. Then follow §7a to create everything else. Add commands and code map as soon as they exist. |
| Building | Each phase: read its phase file, build only its steps, rewrite PROGRESS, write decision records as choices are made, add gotchas as they're found. |
| Phase finished | Mark it done in buildplan.md with a one-line result; archive its phase file; revise the next phase's file and write the one after it. Remove its constraints from PROGRESS if no longer relevant. |
| Project finished | Move buildplan, phases and spec to archive/ if nothing else refers to them. PROGRESS → ~10 lines. CLAUDE.md keeps commands, code map, gotchas. |
| Restarted later | Read PROGRESS, verify commands still work, fix CLAUDE.md before doing new work. |

## 7a. Setting up a new project

Use this when the plan exists and no build has started. It turns the plan into the docs and
checks a build session runs on. It writes no product code.

**Inputs** (from the before-project-start skill): `docs/spec.md`, `docs/buildplan.md`, the
phase files in `docs/phases/` (or phase sections in buildplan.md for a small project), any
`docs/decisions/`, and `docs/ui.md` and `docs/design/pages/` if a design was made. A short-lane project has only a
one-page `docs/spec.md`; its Steps and Done-when sections stand in for the build plan. If
`docs/spec.md` is missing, stop and tell the owner to run `/before-project-start` first; for
a tool of a day or two, offer instead to write a one-page spec with them now.

1. **Read all the inputs.** Don't interview the owner again. Ask only where the inputs
   contradict each other or leave out something a file below needs.
2. **Decide which files apply** (§1). Don't create a file that would be empty.
3. **Write `docs/architecture.md`** from the spec's design decisions: each component and
   what it is responsible for, the data flow, the interfaces between components, external
   services, and the invariants with their reasons. No file paths or code until code exists.
   The component and interface names here are the names the phase files use: check every
   phase file's "Touches" against it and fix whichever side is wrong.
4. **Write `docs/security.md`** if the project has sign-in, user data, secrets, payments or
   a public deployment: a short threat model, the classes of data, the auth model, how
   secrets are handled, and a review checklist. Take the requirements from the spec; where
   the spec is silent on something this file needs, ask.
5. **Complete `docs/ui.md`** if the project has a user interface. If the design phase wrote
   it, keep it and add what a build session needs (component rules, accessibility rules, the
   pointer to `docs/design/pages/`). If there is none, write it from the spec. Never alter
   the files in `docs/design/pages/`.
6. **Write `CLAUDE.md`** from the skeleton in §3: what this is, the hard rules (from the
   spec's constraints), the build loop adapted to this project, and a "Where to look" table
   listing only docs that exist. Commands, code map and gotchas stay empty until code
   exists. Don't invent them. One exception for projects with a user interface: put the
   screenshot recipe under Commands now, because build sessions need it to compare screens
   with the design. Copy it from "Looking at the pages" in
   `~/.claude/skills/before-project-start/design.md`, with this project's local address.
   The browser flag differs per machine (global CLAUDE.md, Environment), so point there
   instead of writing one in. Note that `.playwright-cli/` is gitignored.
7. **Write `docs/PROGRESS.md`** from §4, with the handoff pointing at the first phase file.
   If `docs/planning-status.md` exists, check it says planning is complete (if not, stop and
   tell the owner), then move it to `docs/archive/`: PROGRESS.md is the status from here on.
8. **Path-scoped rules** (§6) need real paths, so they usually can't be written yet. Put
   "add .claude/rules for <area> once its paths exist" in the PROGRESS handoff for each area
   that will need one (security, UI).
9. **Git:** `git init` if needed; add `CLAUDE.local.md` to `.gitignore`.
10. **Install the enforcement** (§9, all setup steps, including the proof in each
    environment).
11. **Cross-check before finishing:**
    - every spec item appears in a phase file or in a later phase's index entry;
    - every component a phase file names exists in architecture.md;
    - every design page is named by a phase file or an index entry;
    - every doc in the "Where to look" table exists;
    - `scripts/check-docs.sh` passes.
    List anything that fails instead of papering over it.
12. **Report to the owner:** the files created, one line each, and anything you had to
    assume. Building starts in a fresh session, after the owner confirms.

## 8. Parallel sessions and worktrees

- Only the main session rewrites PROGRESS.md. Worktree or subagent sessions report back what
  they did, verified and left open; the main session merges that into PROGRESS.
- Decision records are safe to write in parallel (separate files).
- Delete finished worktrees; stale copies of CLAUDE.md pollute searches.

## 9. Enforcement (mandatory)

Every "keep it lean" rule written only as prose has eventually been broken. Leanness,
secret safety and passing checks are therefore enforced by code, in every project, from
the first commit.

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
| CLAUDE.md | 250 | 15,000 |
| docs/PROGRESS.md | 150 | 9,000 |
| CLAUDE.local.md | 40 | 2,000 |
| each .claude/rules/**/*.md | 60 | 3,000 |
| each docs/phases/*.md | 150 | 9,000 |
| any single line in these files | — | 600 characters |
| Everything loaded in every session, combined: CLAUDE.md, CLAUDE.local.md, each rule with no `paths:` scope, and every file those import with `@`, however deep | — | 24,000 (~6k tokens) |

CLAUDE.md also may not contain history: dates (unless the line carries the allow-date
marker, see "The files"), "Added / Amended / Updated <year>" notes, or a heading that is
only Status, Changelog, History, Session log or similar. A heading that merely contains such
a word ("HTTP status codes") is fine.

An import is `@path` at the start of a line or after a space. `@` inside a code block or
backticks is not an import, as in Claude Code, so put package names such as
`@types/node` in backticks; the check reports a path-like `@` that points at no file.

### Three layers
1. **Claude Code hooks:** one runs the doc check after every file edit, so Claude sees a
   violation immediately and fixes it in the same session. One runs the project's own
   checks (`scripts/check.sh`: tests, lint) when Claude tries to finish, and sends it back
   to work while they fail.
2. **Git pre-commit hook:** runs the doc check and a secret scan on staged changes. Nothing
   bloated or secret can be committed.
3. **CI** (if the project has CI): repeats all of it, catching clones without the hooks
   installed.

### Setup (once per project; part of new-project setup, §7a, and of restructuring, §10)
1. Copy `check-docs.sh` to `scripts/check-docs.sh`, `on-stop.sh` to `scripts/on-stop.sh`
   and `pre-commit` to `.githooks/pre-commit` from the templates folder (see "The files"
   below).
2. Force LF line endings for them, or they break when checked out on Windows. Add to the
   project's `.gitattributes`: `*.sh text eol=lf` and `.githooks/* text eol=lf`.
3. Mark them executable in git:
   `git update-index --chmod=+x scripts/check-docs.sh scripts/on-stop.sh .githooks/pre-commit`.
4. Point git at the hooks: `git config core.hooksPath .githooks`. This is per clone, so list
   it under "setup" in CLAUDE.md Commands.
5. Install gitleaks on every machine that commits (Windows and WSL separately):
   https://github.com/gitleaks/gitleaks/releases. Without it, the pre-commit hook blocks
   commits rather than skip the scan.
6. Scan the full history once: `gitleaks git --redact -v`. Any real secret found must be
   rotated, not just removed.
7. Merge the template `settings.json` into `.claude/settings.json`.
8. Prove it works, in every environment that edits the project (Windows and WSL
   separately): add lines to CLAUDE.md until it has 251 and confirm both the Claude hook and a test
   commit reject it; then remove the line. If the Claude hook says nothing, it is not
   running; see "The Claude Code hook" below. Record that in CLAUDE.md Gotchas if it took
   a fix.
9. As soon as the project has a test or lint command, write `scripts/check.sh` (see "The
   Stop hook" below) and prove the Stop hook the same way, in every environment: break a
   test, ask Claude for a small change, and confirm it is sent back with the failure
   instead of finishing; then undo the break.

For an existing project whose docs are already over the limits, restructure first (§10),
then install the hooks, so they start from a passing state.

### Projects that use the pre-commit framework
If the project has a `.pre-commit-config.yaml` (the `pre-commit` tool, pre-commit.com), its
commit checks run from `.git/hooks/`. Setting `core.hooksPath` makes git stop reading that
folder, which switches those checks off without any message, and `pre-commit install`
refuses to run while it is set. In such a project, replace setup steps 1–4 with:

1. Copy only `check-docs.sh` to `scripts/check-docs.sh`, with LF line endings and the
   execute bit as in steps 2 and 3. Don't create `.githooks/` and don't set `core.hooksPath`.
2. Add the doc check to `.pre-commit-config.yaml` as a local hook:
   ```yaml
   - repo: local
     hooks:
       - id: check-docs
         name: check-docs (lean always-loaded docs)
         entry: bash scripts/check-docs.sh
         language: system
         pass_filenames: false
         always_run: true
   ```
3. Keep a secret scanner the config already runs (gitleaks, detect-secrets); don't add a
   second one. If it has none, add gitleaks from its own repository, pinned to a release
   tag, with the hook id that uses the installed binary (`gitleaks-system`).
4. Run `pre-commit install` in every clone, and make the project's setup command do it.
   Then check that `.git/hooks/pre-commit` exists: a config file with no installed hook
   checks nothing.

`on-stop.sh` is still copied to `scripts/on-stop.sh` (LF, execute bit). Steps 5–9 are
unchanged. The proof in step 8 is the same: a test commit with an over-limit CLAUDE.md
must be rejected.

### The files
The check, the git hook and the settings snippet are real files in
`~/.claude/skills/project-architecture/templates/`. Copy them; never retype them.

| Template | Goes to | What it does |
|---|---|---|
| `check-docs.sh` | `scripts/check-docs.sh` | Checks the limits above. Exits 2 on any violation. |
| `pre-commit` | `.githooks/pre-commit` | Runs the doc check, then gitleaks on staged changes. Blocks the commit if gitleaks is not installed. |
| `on-stop.sh` | `scripts/on-stop.sh` | Stop hook: runs `scripts/check.sh` when Claude tries to finish. Exits 2 while it fails. |
| `settings.json` | merged into `.claude/settings.json` | Registers both Claude Code hooks, and makes Claude Code ask the owner before any edit under `tests/acceptance/`. |

To change the check itself, change the template, run
`bash ~/.claude/skills/project-architecture/test-check-docs.sh` until it passes, then copy
the template into the projects again. Don't patch one project's copy. The same goes for
`on-stop.sh` and `test-on-stop.sh`.

**Dates that are not history.** The check flags every date in CLAUDE.md. If a line needs a
date that is not history (an API version string, a licence date), put
`<!-- check-docs:allow-date -->` on that line. The marker exempts that one line from the date
check only; amendment notes ("Updated 2026…") and history headings are still rejected. Never
use it to keep a dated status note.

**gitleaks false positives.** If gitleaks flags something that is not a secret (a test
fixture, a public key), add a narrow allow rule in `.gitleaks.toml` or a `.gitleaksignore`
entry for that one finding. Never disable the scan.

**The Claude Code hook.** Exit code 2 sends the script's message back to Claude, which must
fix the violation before continuing. The check takes milliseconds, so running it after every
edit costs nothing. Merge the snippet into any existing settings rather than replacing them.

A hook that cannot run at all exits with some other code, and Claude Code then carries on
without showing Claude anything: the check is off and nothing says so. Known causes: on
Windows `bash` resolves to `C:\Windows\System32\bash.exe` (the WSL launcher) instead of Git
Bash; the script was checked out with CRLF line endings; the execute bit is missing. Setup
step 8 is the only thing that catches this, so run it in every environment that edits the
project.

**The Stop hook.** `scripts/check.sh` is the project's own file, not a template: it runs
the checks in the definition of done (fast tests including `tests/acceptance/`, lint,
typecheck), prints what failed, and exits non-zero on any failure. Keep it under about two
minutes and able to run from a fresh clone; slower checks belong in CI. `on-stop.sh` runs
it each time Claude tries to end a turn:
- It fails: Claude gets the last 100 lines of output and keeps working. After the third
  failure in a row Claude is allowed to stop and the owner sees a warning that the work
  is not verified, so a check that cannot pass does not hold the session forever.
- Nothing changed since Claude was last allowed to stop (tracked and untracked files, not
  ignored ones): the check is not run again, so a turn that only answers a question costs
  nothing. Build output that changes on every run must be gitignored.
- There is no `scripts/check.sh` yet: it does nothing.
- The check takes longer than 300 seconds: it counts as a failure (`ON_STOP_TIMEOUT` to
  change it).
The hook's state is in `.git/claude-on-stop/`. Failing code can still get past it (three
tries, or a check that tests too little), so CI and the phase-end review still apply.

**The acceptance-test rule.** `Edit(/tests/acceptance/**)` under `permissions.ask` makes
Claude Code prompt the owner for every edit there, in auto mode too. Approve the
edits that write a phase's tests (phase step 1); question any later one. It covers Claude's
file tools; a shell command can still change those files, so review the diff of that
folder at phase end. An unattended session waits at that prompt.

### CI (if the project has CI)
Run `bash scripts/check-docs.sh`, `bash scripts/check.sh` and a full
`gitleaks git --redact -v` on every push. A failure blocks merging.

## 10. Restructuring an existing project

1. Measure: line and byte counts of CLAUDE.md and everything it imports.
2. Move status, history and dated notes out of CLAUDE.md. Current state goes to PROGRESS.md;
   past choices go to decisions/ (or stay in git history).
3. Move specs and long standards to spec.md, security.md, ui.md. Move phase breakdowns to
   buildplan.md (the index) and docs/phases/ (§4a): write out only the current and next
   phase; finished ones become one line in the index.
4. Verify every command and path still in CLAUDE.md against the repo; fix or remove wrong ones.
5. Add the missing sections: commands, code map, gotchas, definition of done, routing table.
6. Add path-scoped rules for areas with must-follow rules.
7. Install the enforcement (§9) once the docs pass the check, and prove it rejects a
   violation.
8. Show the owner a before/after size comparison and the list of moved sections before
   deleting anything. Move content, don't drop it.


