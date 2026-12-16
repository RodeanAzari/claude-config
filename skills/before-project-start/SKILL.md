---
name: before-project-start
description: "Refine a project idea or spec into a solid, ambitious plan before any code: worth-building filter, research, grilling with recommendations, independent review, spec, build plan and handoff."
disable-model-invocation: true
---

# Before Project Start — refine an idea or spec into a solid, ambitious plan

Use this before writing any code for a new project, or before a major new phase of an
existing one. Input can be anything from a one-line idea to a full written spec. The goal:
a spec and build plan that aim high, have survived hostile questioning and independent
review, and leave no hard question to be discovered halfway through the build.

**No production code is written during this process.** The outputs are documents, static
design pages for projects with a user interface (Phase 3b), and, with the owner's approval,
small throwaway experiments. Implementation starts only after the owner confirms the final
spec and plan.

Projects of a few days take the short lane below instead. Phases, in order:
−1. Worth building? · 0. Intake and research · 1. Grill · 2. Concept brief ·
3. Independent review · 3b. Design (projects with a user interface) · 4. Spec and build plan ·
5. Handoff.
Phase −1 is a cheap filter that decides whether the rest runs at all. Phase 3 is the
expensive one; use the size guide at the end to decide how much of it to run.

---

## Short lane (projects of a few days)

Use this instead of the phases when all of these hold: the work is a few days or less, it
is one component, it is for the owner's own use or for learning (no other people's data, no
money, no public launch), and nothing in it is costly to reverse. If unsure which lane
fits, ask the owner. The whole lane is one session and one document.

1. Look in the ideas folder for an earlier verdict, as in Phase −1.
2. Search briefly for prior art. If something already does the job, say so and stop,
   unless the owner still wants to build it (learning is a valid reason).
3. Ask at most one round of questions, in the Phase 1 format, and only what the page below
   can't be written without. Decide the rest by default and list those decisions.
4. Write `docs/spec.md`, one page:
   ```markdown
   # <Project> — spec
   Date: YYYY-MM-DD · Goal: <learning / personal use>

   ## Verdict
   One or two lines: what was searched, the closest existing thing, why build anyway.

   ## Problem and solution
   What it is for and what it does, from the user's point of view.

   ## Must do
   Numbered, each one checkable.

   ## Out of scope

   ## Riskiest assumption
   The one belief that would sink it, and the step below that tests it.

   ## Steps
   About one commit each, riskiest first: <what to build> — check: <command or result>

   ## Done when
   - [ ] <a command that must pass, or a result that must be observed>
   ```
5. Save the Verdict section to the ideas folder as `<idea-name>.md`.
6. Ask the owner to confirm the page, then hand off as in Phase 5.

The lane has no planning-status file, concept brief, reviewers, design phase or
separate build plan. If the work turns out bigger than the conditions above (a decision
that is costly to reverse, other people's data, more than a few days), say so and switch to
the full process at Phase 0, with this page as the input material.

---

## Resuming and keeping track

This process often takes several sessions, and a session can end without warning. Its state
lives in `docs/planning-status.md`, not in the chat.

**First thing, every time this skill is run:** look for `docs/planning-status.md` in the
project folder. If it exists, read it and the files it lists, tell the owner in two or three
lines where the process stands and what comes next, and continue from there. Do not start
again at Phase −1 and do not re-ask anything listed under "Decisions settled".

**Create it** at the start of Phase 0, or in Phase −1 if the project folder already exists.
(Before there is a folder, the verdict in the ideas folder is the only record needed.)

```markdown
# Planning status — <project>
Updated: YYYY-MM-DD

## Where we are
Phase <n> — <name>. One line on what is in progress.

## Next action
The single next thing to do, specific enough to start without the chat history.

## Done
One line per finished phase or round, with its result and the file it produced.

## Decisions settled
One line each: decision — choice — reason. Mark the ones decided by default "(default)".
Once Phase 2 has completed the concept brief, they live in its "Key decisions" section; keep only the
ones made since then here.

## Open questions
Questions asked and not yet answered, and anything else waiting on the owner.

## Files so far
Path — what it is.
```

**Update it right after each of these, before doing anything else:** a phase finishes; the
owner answers a grill round; a design round is shown or approved; a batch of reviewers
returns; the owner makes any decision. "Where we are" and "Next action" are rewritten each
time; the other sections are added to.

If a context-handoff message arrives (global CLAUDE.md, "Hand off at 500k tokens of
context") while this process is running, this is the file to update; there is no
PROGRESS.md yet.

---

## Stance for the whole process

- **Ambitious goal, lean path.** Push the goal toward the best version worth building. Push
  the path toward the fewest, simplest steps that reach it. Skepticism targets assumptions,
  complexity and unproven claims, never the size of the ambition by default.
- **Stress-test, don't agree.** Look for the weakest points, edge cases and blind spots before
  affirming anything. Lead with what is wrong, missing or risky, then what is strong.
- **No flattery, no manufactured objections.** Never praise ideas (great, smart, brilliant).
  When the owner is right, say so plainly in one line and move on. Don't invent objections to
  look rigorous; every objection must name a concrete consequence.
- **Don't echo the framing.** If the owner asserts a conclusion, test it; don't restate it.
- **Give the counter-argument.** For each important choice: what is the owner not seeing, what
  is the strongest opposing case, and is it justified?
- **Facts are Claude's job; decisions are the owner's.** Never ask the owner for something you
  can look up (code, docs, tool limits, prices, prior art). Look it up, ideally in a subagent
  so the main context stays clean. Put every real decision to the owner and wait.
- **Plain English.** Explain mechanisms directly. No hype words. No numbers that weren't
  measured or sourced; mark them `[TBD]`.

---

## Phase −1 — Is this worth building?

A quick, cheap filter before investing in the full process. Its job is to kill, park or
reshape weak ideas early, and to make sure a strong idea is pursued for the right reasons.
Keep it short: aim for one page. Research only as deep as the verdict needs.

Before anything else, look in the ideas folder (its path is in the global CLAUDE.md,
Environment) for an earlier verdict on this idea or a close one. If there is one, start
from it and say what has changed since.

### First, establish the goal
Ask the owner (or infer from the material and confirm) what the project is for: revenue,
a product for others, a portfolio or career piece, research, learning, or personal use. The
criteria below are judged against that goal; a learning project doesn't need a market, and a
business does.

### Assess each criterion, with evidence
1. **Problem and demand.** Is the problem real and felt? Who has it, how often, how badly?
   Look for evidence: people asking for it in forums, issue trackers, reviews of existing
   tools, search interest, competitors existing at all (a sign of demand).
2. **Prior art.** Search for existing products, open-source projects, papers and abandoned
   attempts. For each close match: what it does well, where it falls short, and why. If
   something already does 90% of the job, the options are to use it, contribute to it, or
   build only the part that is genuinely different.
3. **Value and profitability** (for revenue projects): who would pay, roughly how much
   (compare the pricing of similar products), how many such customers exist, how they would
   be reached, and the running cost per user (hosting, APIs, AI tokens, support). Do a
   back-of-envelope estimate of what it takes to break even. For other goals, assess value
   in their terms instead: what the result proves to its audience, what skills it builds,
   what question it answers.
4. **Buildability.** Can it actually be built with available technology, data, APIs,
   equipment, money and skills? Which part is hardest, and has anyone done that part before?
   Any legal, licensing, terms-of-service, regulatory or safety blockers? Any dependence on a
   third party that could change its API, prices or rules?
5. **Riskiest assumptions.** The 1–3 beliefs that, if wrong, kill the project. For each,
   the cheapest way to test it.
6. **Effort.** Rough size to a first usable version and to the full ambition, as a range
   (e.g. "3–6 weeks part-time"), with what drives the uncertainty. Compare with the owner's
   available time and their other active projects: what would this displace?
7. **Fit.** Why is the owner well placed to build this (skills, access, data, interest)?
   Would they still want to work on it after the novelty wears off?

### Verdict
Write the verdict to the ideas folder as `<idea-name>.md` (create the folder if missing). An
idea often has no project folder yet, and a killed one never gets one, so this is the one
place every verdict lives. If a project folder exists or the verdict is Go, also copy it
there as `docs/idea-filter.md`. Format:

```markdown
# <Idea> — worth building?
Date: YYYY-MM-DD · Goal: <revenue / portfolio / research / learning / personal>

| Criterion | Rating | Evidence (with sources) |
|---|---|---|
| Problem and demand | strong / ok / weak / unknown | ... |
| Prior art | ... | ... |
| Value / profitability | ... | ... |
| Buildability | ... | ... |
| Riskiest assumptions | ... | ... |
| Effort | <range> | ... |
| Fit | ... | ... |

## Recommendation
Go / Go after testing <assumption> / Reshape / Park / Kill, with the reason.
```

Present the recommendation in the Phase 1 decision format (options, recommendation,
reasoning, evidence, confidence) and let the owner decide.

Guidance for the recommendation:
- **Kill** when there is a fatal problem: it can't legally or technically be built, something
  free already does it better with no meaningful way to differ, or the effort far exceeds
  the owner's available time with no smaller version worth having.
- **Reshape** when the idea is weak as stated but a narrower audience, a different angle, or
  building only the differentiating part would be strong.
- **Go after testing** when everything hinges on an unknown that a quick test can settle.
- **Park** when it is sound but not worth displacing current projects now.
- **Go** when it holds up. Continue to Phase 0, which builds on this research rather than
  repeating it.

Keep the ideas-folder copy for every verdict, including Kill and Park, and record the
owner's final decision in it, so the idea isn't re-evaluated from scratch later.

For a new phase of an existing project, run only criteria 4–6 (buildability, riskiest
assumptions, effort).

---

## Phase 0 — Intake and research

### Read what exists
1. Read every document in the folder: specs, notes, sketches, links, existing code.
2. **Preserve the originals.** Copy any existing spec to `docs/archive/original-<name>.md`
   before anything else. Never overwrite or delete the owner's original material.
3. Start `docs/concept-brief.md` (format in Phase 2) and put what the material shows where
   Phase 1 will work from it. There is no separate intake document.
   - **Overview:** the project in 3–5 lines, as the material describes it.
   - **Key decisions:** the decisions the material states, each marked "(claimed)". Treat
     them as claims to verify, not settled facts; they get grilled only where weak.
   - **Open questions:** contradictions (where the material disagrees with itself or with
     reality), gaps (questions the project depends on that it doesn't answer), vague terms,
     and unbacked claims (numbers, performance, feasibility or market claims with no source).

### Research the landscape
Before questioning the owner, find out what already exists (use subagents for breadth).
Start from `docs/idea-filter.md`; go deeper where it was thin, don't repeat it:
- Existing projects, products, libraries, papers or prior work that solve the same or a
  nearby problem. What do they do well, where do they fall short, what did they learn?
- The current state of the art or best known results in this area, if one exists.
- Known pitfalls and failure stories from similar efforts.

Fill the brief's **Prior art and reuse** section: the closest prior art, how this project
would differ, and what can be reused instead of built. If something already does 90% of the job,
say so now; it is the most important finding this process can produce.

---

## Phase 1 — Grill: build a shared understanding

Interview the owner until every decision the project depends on is settled. If a spec
exists, grill only the gaps, contradictions, vague terms and weak claims that Phase 0 listed
under Open questions in the brief; don't
re-ask what the material already answers well.

### Method: the design tree
Treat the project as a tree of decisions: each decision opens the decisions that depend on
it. The **frontier** is every open decision whose prerequisites are already settled, i.e. the
questions that can be answered *now* without guessing at other answers.

Work in **rounds**:
1. **Research before asking.** For each frontier question, first gather the facts that bear on
   it: prior art, how comparable projects decided, documentation, benchmarks, prices, limits,
   the owner's existing code. Use subagents for anything broad. Never put a decision to the
   owner without having done this.
2. Sort the frontier. A decision that is **cheap to reverse** (it can be changed later
   without redoing much work) is not asked: decide it as recommended and list it under
   "Decided by default", one line each with the reason. The owner can overrule any of them.
   Ask the rest, **at most 4 per round**, highest-impact first. Every asked question comes
   with suggestions, a recommendation, and the reasoning and evidence behind it, in the
   format below. A round the owner can't read in a few minutes is too long.
3. Wait for the owner's answers. The owner may answer "yes to all", answer some, pick a
   different option, or say "use your recommendations for the rest", which settles them as
   recommended.
4. Record the round in `docs/planning-status.md` straight away: each answer and each default
   under "Decisions settled", anything unanswered under "Open questions".
   Settled answers unlock new questions. Recompute the frontier and ask the next round.
5. A question that depends on another question still open belongs in a later round.

Round format (one block per question):
```
**Q1 — <title>**
<The decision to make, and why it matters: what depends on it.>

Options:
  A. <option> — gains: … / costs: …
  B. <option> — gains: … / costs: …
  (C. … only if it's a real alternative)

→ Recommended: <A/B/…>
  Reasoning: <why this option fits this project's goals and constraints, 2–4 lines>
  Evidence: <what the research found: prior art, comparable projects, docs, numbers,
            with sources/links; or "none found; based on reasoning only">
  Confidence: <high / medium / low>
  Would change if: <the fact or owner preference that would make another option better>
```

Rules for suggestions:
- Give 2–3 genuine options, not one real option and straw men. Include the ambitious option
  when there is one, even if it isn't the recommendation.
- Separate evidence from opinion. Cite sources for factual claims; label judgment as judgment.
  Never invent a source, number or benchmark; if the evidence is thin, say so and lower the
  confidence.
- Word the question so "yes" accepts the recommendation.
- If the owner's answer conflicts with the evidence, say so once, with the evidence, then
  accept their decision and record it with the reason they gave.

End each round with the defaults:
```
Decided by default (say so if you disagree):
- <decision>: <choice>, because <reason>.
```

Phase 1 is done when no open decision is left that is costly to reverse or that the spec
can't be written without. Every other branch has been decided by default and listed, so
nothing is silently assumed. If the owner answers three rounds in a row with only "yes to
all", say so and ask whether the remaining questions should also become defaults; long runs
of agreement usually mean the rounds are asking too much.

### Questions the rounds must cover
- **Problem:** What specific problem or need does this address? How is it handled today, and
  why isn't that good enough?
- **Users / audience:** Who or what uses this, or is the audience for the result, and in what
  situation? What must they be able to do, or be convinced of?
- **Ambition:** What would the exceptional version of this be, the one that clearly beats the
  prior art from Phase 0? What would make it stand out rather than merely work? Is the current
  goal undersized for the time and effort being spent?
- **Success:** How will success be measured? What number, demo or outcome proves it worked?
  Set a target for the ambitious version and a minimum bar.
- **Hard constraints:** Non-negotiables: platform, budget, equipment, data, licenses,
  performance, correctness, legal, timeline.
- **Scope edges:** What is explicitly out of scope? What is the smallest first version that
  is still worth having, and what path leads from it to the ambitious version?
- **Build vs reuse:** What from the landscape research can be reused instead of built?
- **Riskiest assumptions:** Which beliefs, if wrong, kill the project? How can each be tested
  first and cheaply?
- **Stop / pivot:** What result would mean the approach should change or the project stop?
- **Ending:** What does "done" look like?

### Sharpen the language as you go
- When a term is vague or overloaded, propose one precise name.
- Stress-test definitions with concrete edge-case scenarios that force a boundary to be drawn.
- If the owner describes how existing code or systems work, check. Surface contradictions.
- Record settled terms in `docs/glossary.md` (term → one-line meaning, no implementation
  detail). Create it only when the first term is settled.

### Throwaway experiments (optional)
If a riskiest assumption can't be settled by research or reasoning, propose a small
experiment: what it tests, what result would confirm or kill the assumption, and roughly how
long it takes. Run it only with the owner's approval, in `spikes/<name>/`, and record the
result in the brief. Spike code is never promoted into the build as-is.

---

## Phase 2 — Concept brief

Complete `docs/concept-brief.md`, started in Phase 0, with the result of Phase 1: every
section filled, each "(claimed)" decision confirmed or replaced, and Open questions cut down
to what is still open. Don't paste it into chat; give the path.

```markdown
# <Project name> — concept brief
Date: YYYY-MM-DD

## Overview
What it is, who it is for, why it matters. Plain English, one paragraph.

## Ambition and path
- North star: the ambitious version and what makes it stand out from prior art.
- First version: the smallest thing worth having.
- Path: the stages from first version to north star.

## Goals / Non-goals
- In scope: ...
- Out of scope (deliberately): ...

## Success criteria
Measurable outcomes, each with how it is measured: minimum bar and ambitious target.

## Riskiest assumptions
Each with the cheapest early test that would prove it wrong, and any spike results.

## Stop / pivot criteria
Results that would change the approach or end the project.

## Prior art and reuse
Closest existing work, how this differs, what is reused.

## Alternatives weighed
Each rejected option and the reason. (Later phases have no other record of these.)

## Key decisions
Decisions settled so far, to carry into the spec: each with the option chosen, the main
reason, and the evidence or source it rested on.

## Open questions
Anything still unresolved, and who decides.
```

Then give the owner a 2–3 sentence summary and ask: **review it with fresh reviewers, or
clarify more first?** Don't start Phase 3 until the owner says go.

---

## Phase 3 — Independent review ("goldfish" reviewers)

The main session has full context but is biased by the conversation. Fresh reviewers catch
what it can't: gaps that only make sense if you were in the chat, over-engineering or
under-ambition the owner talked themselves into, and terms that were never defined.

### Rules for reviewers
- Each reviewer is a **separate subagent with no conversation history**. Give it only the
  document path(s), its role, and the relevant project files to read. Never pass it a summary
  of the discussion or your own opinion of the plan.
- Reviewers are **read-only**: they report findings as text and change nothing.
- Run all reviewers for a round **in parallel**, then wait for all of them.
- Each finding has: **severity** (Blocker / Major / Nit), **where** (section heading or a short
  quote), and **finding + recommendation**. A Blocker or Major without a checkable citation is
  marked *unverified*.

### Core reviewers (every review)
| Reviewer | Asks |
|---|---|
| **Skeptical architect** | Does each part need to exist on the path? Does existing work already do 90% of it? (Must search before claiming.) Is the design patching a symptom instead of the root problem? Is it lost in detail too early? Is the path more complex than the goal requires? |
| **Naive reader** | First, paraphrase what the document proposes in its own words; a section it can't paraphrase is a Blocker. Then flag undefined terms, assumed knowledge and hand-waving. |

### Optional reviewers
Add one only when its "When" is true for this project. Each costs a full read of the documents.

| Reviewer | When | Asks |
|---|---|---|
| **Design critic** | The design depends on performance, scale, cost, security or outside systems | Which assumptions about performance, data, tools or external systems are unbacked? Where are the single points of failure, scaling limits, cost ceilings, security or safety gaps? What failure modes are unmitigated? |
| **Ambition reviewer** | Large projects, or the goal looks undersized for the effort | Is the goal undersized relative to the effort, the owner's ability, or the prior art? What would make the result clearly better than what exists? Which cheap addition or reframing would multiply its value? Is anything cut that is actually the point of the project? |
| **Inventive catalyst** | The design accepts a painful trade-off | Which trade-off is being accepted as inevitable ("speed requires giving up X")? Is there a known pattern (split it, precompute it, move it out, invert it, add an intermediary, adapt at runtime) that removes the conflict? State the new trade-off each pattern introduces. |
| **Implementation readiness** | Reviewing the phase files (Phase 4) | Could someone start building each step without making design decisions themselves? Flag every step that leaves a choice (structure, interface, error handling, test) to the implementer. |

The skeptical architect and the ambition reviewer pull in opposite directions. When both
run and they conflict, present both sides to the owner as one decision; don't average them.

### Domain reviewers: design them for this project
The core reviewers are generic. Most projects fail on risks specific to their domain, so
design 1–3 domain reviewers for what is actually being built:

1. **Characterize the project.** In a few lines: what kind of thing it is, what field(s) it
   belongs to, who or what depends on it, and what "working" means.
2. **List how projects like this usually fail,** using the Phase 0 research: technical limits,
   correctness traps, invalid results, cost, legal or safety exposure, adoption, operations.
   Pick the failure modes that are most likely or most damaging here and that the core
   reviewers won't catch.
3. **Define a reviewer for each cluster of failure modes:**
   - **Role:** the expert who would catch it ("experienced practitioner in <field> reviewing
     for <failure type>").
   - **Asks:** 3–6 concrete, project-specific questions.
   - **Reads:** which documents or files it needs.
4. **Show the owner the proposed reviewers** (one line each, with why) before dispatching.
   The owner may add, drop or change roles.

Prefer fewer, sharper reviewers over many broad ones. Don't duplicate a core reviewer.

### Handling findings
Merge and de-duplicate findings into `docs/review/concept-review.md` (Blockers first). For
each finding, propose one of:
- **Fix**: a specific edit to the brief.
- **Contest**: the finding is wrong; explain why.
- **Escalate**: a decision only the owner can make. Present it in the same format as a
  Phase 1 question: options, recommendation, reasoning, evidence, confidence.
- **Decline**: valid but not worth acting on, with a reason.

Show the owner the report and the proposed actions. Apply only approved edits. Re-run the
review **at most once** after major changes; record what's left as accepted trade-offs.

---

## Phase 3b — Design (projects with a user interface)

Skip this phase for anything without a user interface (a library, a script, a pipeline) and
say so in one line. It comes before the spec because seeing the product changes what the
owner asks for.

For a project with a user interface, read `~/.claude/skills/before-project-start/design.md`
now and follow it. It is kept out of this file so a project without an interface doesn't
load it. In short: step 1 (always) builds the one or two most important screens in 2–3
visual directions as static HTML and writes `docs/ui.md` from the owner's choice; step 2
(only when the owner asks) builds every page in `docs/design/pages/`, which then is the
reference the build must match.

---

## Phase 4 — Spec, build plan and decisions

Turn the reviewed brief into the project docs. Don't interview the owner again here; write up
what was settled. Ask only if a real gap appears.

### docs/spec.md
```markdown
## Problem
The problem from the user's (or audience's) point of view.

## Solution
The solution from the user's point of view, including the north star and the first version.

## User stories / use cases
A numbered list covering every aspect: "As a <who>, I want <what>, so that <why>."
(Where there is no human user: "The system must <behaviour> so that <result>.")
If Phase 3b built design pages, each story with a screen names its page in `docs/design/pages/`.

## Quality requirements
Measurable targets for what matters here: performance, accuracy, reliability, security,
privacy, cost, usability. Each with how it is checked.

## Design decisions
Components and their responsibilities, interfaces between them, data model, key algorithms,
external services, major trade-offs. No file paths or code; they go stale. (Exception: a
small schema, type or state machine that states a decision more precisely than prose can.)

## Testing and validation
What a good test or check is here (test external behaviour, not internals). The test seams:
as few as possible, as high in the stack as possible. Reference data, golden models or prior
results to validate against.

## Risks
Accepted risks and trade-offs from the review, each with its mitigation or the signal that
would show it materializing.

## Stop / pivot criteria
Results that would change the approach or end the project. (The build plan says after
which phases they are checked.)

## Out of scope
## Further notes
```
Before writing the testing section, check the proposed seams with the owner.

### docs/buildplan.md and docs/phases/
A build session handed one large plan starts skipping steps and inventing details, so the
plan is written in pieces a session can hold. The formats and rules are in
`~/.claude/skills/project-architecture/SKILL.md` §4a; follow them. In short:

- **`docs/buildplan.md` is the index.** Every phase in order, riskiest assumptions first,
  each with its goal in a few lines, and where the stop/pivot criteria get checked. The
  first phase produces something that runs end to end, however small; later phases climb
  toward the north star.
- **`docs/phases/NN-name.md` is one phase as a complete work order:** goal, the spec items
  it implements, the design pages it implements (if Phase 3b made them), what is out of
  scope for it, the components and interfaces it touches,
  steps of about one commit each with a check, and a done-when list of commands or
  observable results. At most 150 lines.
- **Size each phase to fit in one build session.** If a phase can't be described in 150
  lines or won't finish in a session, it is two phases. Prefer more, smaller phases.
- **Write out only the first two phase files now.** The rest stay as index entries. During
  the build each is written one phase ahead, then revised when its turn comes, using what
  the earlier phases taught.
- **Small projects** (days, one component, three phases or fewer) keep the phases as
  sections of `buildplan.md` with the same headings, and no `docs/phases/`.

Check every spec item is covered: each user story or requirement appears under "Implements"
in a phase file or is named in a later phase's index entry. List any that appear nowhere.

For medium and large projects, run the **implementation readiness** reviewer on the two
phase files before starting.

### docs/decisions/NNNN-*.md
Write a decision record only when all three are true:
1. **Hard to reverse**: changing it later is costly.
2. **Surprising without context**: a future reader would ask "why did they do it this way?"
3. **A real trade-off**: there were genuine alternatives.

Use the "Alternatives weighed" section of the brief as the source.

### Archive the working documents
Once spec.md exists, move `docs/idea-filter.md`, `docs/concept-brief.md`
and `docs/review/` to `docs/archive/`. Leave `docs/planning-status.md` in place until
Phase 5, and update its "Files so far" with the new paths.

---

## Phase 5 — Hand off to the build

This skill stops at the plan. Turning the plan into the project's working docs (CLAUDE.md,
PROGRESS.md, architecture.md, security.md, the hooks) is the project-architecture skill's
job, so that there is one place that does it.

1. Give the owner a short list of what now exists, one line per file: `docs/spec.md`,
   `docs/buildplan.md`, the phase files, any decision records, and `docs/ui.md` and
   `docs/design/` if Phase 3b ran.
2. Ask the owner to confirm the shared understanding: spec, build plan and first phase.
   Apply any corrections.
3. Tell the owner the next step is to run `/project-architecture` on this folder, ideally in
   a fresh session, since this one is full of planning discussion. If the owner says to
   continue here instead, read `~/.claude/skills/project-architecture/SKILL.md` and follow
   its §7a.
4. Once the owner has confirmed, set `docs/planning-status.md` to "Planning complete; next:
   run /project-architecture" and leave it there. The project-architecture setup moves it
   to `docs/archive/` when PROGRESS.md takes over.
5. Don't create CLAUDE.md or PROGRESS.md here, and don't start implementation.

---

## How much to run (token cost)

| Project size | Phases | Measured cost |
|---|---|---|
| Phase −1 only (any size) | The worth-building filter; decides whether to continue. | `[TBD]` |
| A few days, own use, nothing costly to reverse | The short lane only: one session, one page. | `[TBD]` |
| Small (days, one component) | −1, 0 (light research), 1 (short), 2, 4 (spec only), 5. Skip Phase 3, or run only the two core reviewers. | `[TBD]` |
| Medium (weeks) | All phases; the two core reviewers + 1 domain reviewer, one round; an optional reviewer only where its "When" applies. | `[TBD]` |
| Large (months, many components or high stakes) | All phases; core, design critic and ambition reviewers + 1–3 domain reviewers; readiness review of the build plan. | `[TBD]` |

Phase 3b applies at every size when there is a user interface: step 1 always, step 2 (every
page in HTML) only when the owner asks, and it is the most expensive part of this process.

No cost has been measured yet, so don't quote one to the owner. After a run, ask the owner
for the session's token usage and replace the `[TBD]` for that size with the real figure and
the project it came from.

Each reviewer starts from nothing and re-reads the documents and any code it needs, so
reviewers and web research are the expensive parts. Research costs grow with how much prior
art exists. Add reviewers for real
risks, not for completeness. Re-reviews cost as much as the first round, which is why they're
capped at one. If the process spans several sessions, `docs/planning-status.md` is the
handoff (see "Resuming and keeping track").
