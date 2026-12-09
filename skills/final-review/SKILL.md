---
name: final-review
description: "Stress-test a finished project before launch: functionality, security (OWASP), design and accessibility, performance, operations, legal; produces FINAL-REVIEW-REPORT.md with fixes; covers after-launch."
disable-model-invocation: true
---

# Final Review — stress-test a project before launch

Use this when a project is feature-complete and about to be launched, released, published or
handed to real users. The goal is to find what would break, leak, confuse or embarrass in
real use, and fix it before anyone else finds it.

This is a review, not a build phase. **No new features.** Fixes happen in a separate,
approved fix loop (Phase 10), each with a regression test.

**Output:** `FINAL-REVIEW-REPORT.md` in the project root, listing every problem found and how
to fix it (format in Phase 10). Working files and evidence go in `docs/review/`.

---

## Stance

- **Try to break it.** Assume bugs exist and go looking. Test the unhappy paths harder than
  the happy ones.
- **Evidence, not claims.** "It works" means it was run and observed: test output, a
  screenshot, a log, a measured number. Anything not actually run is reported as
  *not verified*, never as passing.
- **Severity by real impact.** Rate a finding by who can trigger it and what happens, not by
  how alarming the pattern looks. A pattern match is not a vulnerability until the path is
  traced.
- **No padding.** Don't list trivial items to look thorough; a long list buries the real
  findings. If an area is clean, say so in one line.
- **Never skip silently.** Every area below is either done, marked N/A with a reason, or
  listed as not tested with the reason.
- **Safe testing only.** Destructive, load or attack testing runs against a staging copy or a
  local environment, never production and never third-party systems.

---

## Phase 0 — Scope, inventory and plan

1. **Read the project docs:** spec, build plan, PROGRESS, decisions, README, CLAUDE.md.
2. **Freeze the candidate.** Record the exact commit or tag under review. Everything in this
   review applies to that version; if code changes, affected checks are re-run.
3. **Build the inventory** in `docs/review/launch-inventory.md`:
   - **What it is and who uses it:** product type, audience, where it runs, how it's deployed.
   - **Features and flows:** every user story or use case from the spec, plus every flow that
     actually exists in the code (they often differ).
   - **Services and integrations:** databases, queues, third-party APIs, payments, email,
     auth providers, AI models, storage, schedulers, hardware.
   - **Entry points and trust boundaries:** routes, forms, uploads, webhooks, CLI arguments,
     files read, API responses consumed, anything an LLM reads; where authentication and
     authorization are enforced.
   - **Data:** what is stored, how sensitive it is (personal, financial, credentials,
     proprietary), where it lives, who can see it.
   - **Quality targets:** the performance, accuracy, reliability and other requirements from
     the spec, with their numbers.
4. **Decide what applies.** Go through Phases 1–9 and mark each area as applies / N/A (with
   reason). A CLI library has no visual review; a static site has little backend security; a
   hardware or research project replaces UI testing with physical or result validation.
5. **Design project-specific checks.** The phases below are generic. Based on what this
   product is, list the 3–8 ways products of this kind most often fail at launch (use research
   on comparable products if useful) and add a concrete check for each one the phases don't
   already cover.
6. **Show the owner the plan:** areas in scope, project-specific checks, what needs staging
   or credentials, and the expected cost. Start after the owner agrees.

---

## Phase 1 — Automated baseline

Run everything that can be run mechanically, from a **clean checkout**, and record the output.
A failure here is a Blocker until explained.

- **Build** from scratch using only the documented steps.
- **Full test suite**, including slow and integration tests. Record pass / fail / skip
  counts; every skip needs a reason.
- **Lint and type checks** with the project's own configuration.
- **Coverage of critical paths:** confirm the most important flows (auth, payments, data
  writes, core algorithm) have tests that would fail if the logic broke. Spot-check by
  injecting a realistic bug into one or two and confirming a test catches it; then revert.
- **Dependency audit:** known vulnerabilities in direct and transitive dependencies
  (`npm audit`, `pip-audit`, `cargo audit`, `govulncheck`, or the ecosystem's equivalent).
  Also flag abandoned or archived dependencies and packages that run install-time scripts.
- **Secret scan:** the whole git history, not just the current tree (e.g. `gitleaks`,
  `trufflehog`). Any real secret ever committed must be rotated, not just deleted.
- **Enforcement in place:** `scripts/check-docs.sh` passes, the pre-commit hook (doc check +
  gitleaks) and the Claude Code hook are installed and working (see
  `~/.claude/skills/project-architecture/SKILL.md` §9). Missing or failing enforcement is a Blocker.
- **Static analysis** where tools exist for the stack (e.g. Semgrep or CodeQL with security
  rulesets). Triage results; don't paste raw tool output into the report.

---

## Phase 2 — Functional verification

Prove that every feature and service works as the spec says, including when things go wrong.

Build a test matrix in `docs/review/functional-matrix.md`: one row per feature/flow, with
columns for happy path, edge cases, invalid input, failure handling, and evidence.

For each feature or flow:
- **Happy path:** works end to end in a production-like environment, not just in unit tests.
- **Edge cases:** empty, single item, maximum size, very long text, special characters and
  Unicode, zero and negative numbers, boundaries of every limit.
- **Invalid input:** wrong types, missing fields, malformed files, out-of-order steps; each
  gives a clear error and leaves no corrupted state.
- **Repetition and concurrency:** double-clicks and double-submits, retries, two users or
  processes editing the same thing, the same job running twice.
- **Time:** time zones, daylight-saving changes, dates around month and year ends, expired
  sessions and tokens, scheduled jobs that are late or missed.

For each external service or integration:
- What happens when it is down, slow, times out, returns errors, rate-limits, or returns
  malformed or unexpected data? The product should degrade clearly, not hang or corrupt data.
- Credentials, quotas and billing for the production account are set up and correct.

For data:
- Create, read, update, delete and (if offered) export all work and respect ownership.
- Migrations run cleanly on a copy of realistic data, and can be rolled back.
- **Backups exist and a restore has actually been tested.**

For the full experience:
- Walk through the product as a brand-new user from first contact (install, sign-up or first
  run) to the core outcome. Note every point of confusion or friction.
- For web and mobile products, drive real flows in a real browser or device (e.g. with
  Playwright) and keep screenshots as evidence.
- Check every quality target from the spec against a measurement.

---

## Phase 3 — Security review

### 3.1 Threat model (short)
Write in a few lines: what's valuable (data, money, accounts, compute, reputation), who might
attack it (anonymous internet users, other customers, malicious insiders, automated bots), and
the entry points from the inventory. Focus the review where value and exposure meet.

### 3.2 Code review against OWASP Top 10:2025
Walk each category against the actual code and configuration:

| # | Category | Check |
|---|---|---|
| A01 | Broken Access Control (includes SSRF) | Deny by default; authorization enforced server-side on every route; users can't reach other users' or tenants' data by changing an ID; server-side URL fetches can't be pointed at internal addresses. |
| A02 | Security Misconfiguration | Debug off; default accounts and sample data removed; security headers, CORS, cookie flags (Secure, HttpOnly, SameSite) set; storage buckets and files not public by accident. |
| A03 | Software Supply Chain Failures | Versions locked; dependencies audited (Phase 1); CI and build pipeline can't be hijacked (pinned actions, no untrusted input in workflow scripts). |
| A04 | Cryptographic Failures | TLS everywhere; passwords hashed with Argon2 or bcrypt; no home-made crypto, ECB mode, missing IVs, or disabled certificate checks. |
| A05 | Injection | Parameterized queries; no user input reaching shell commands, `eval`, templates, or HTML without escaping. |
| A06 | Insecure Design | Rate limits on login, signup, password reset and expensive operations; business-logic abuse (negative quantities, skipped steps, replayed requests). |
| A07 | Authentication Failures | Session handling, logout, password reset flow, MFA where it matters, protection against credential stuffing. |
| A08 | Software or Data Integrity Failures | No unsafe deserialization of untrusted data; scripts from CDNs use integrity hashes; updates and uploads are verified. |
| A09 | Security Logging and Alerting Failures | Security events (logins, permission failures, admin actions) are logged and someone is alerted; logs contain no passwords, tokens or unnecessary personal data. |
| A10 | Mishandling of Exceptional Conditions | Errors fail closed; users never see stack traces or internals; error paths can't be used to bypass checks. |

For authentication, sessions and access control in depth, use OWASP ASVS 5.0 (Level 2 for most
products handling personal data) as the checklist.

### 3.3 If the product uses an LLM or AI agent
Check against the OWASP Top 10 for LLM Applications: prompt injection from any content the
model reads (documents, web pages, tool output); sensitive data the model can reach or reveal;
excessive agency (what tools and permissions the model has; destructive actions need human
approval); unbounded consumption (per-user rate and cost caps, timeouts); misinformation
(grounding and citations where answers matter); and assume the system prompt and tool
definitions can be extracted, so nothing secret lives there.

### 3.4 Dangerous-pattern sweep
Search the codebase for constructs that are often exploitable, then trace each hit:
`eval` / `new Function`; shell execution with user input (`os.system`, `subprocess` with
`shell=True`, `child_process.exec`); unsafe deserialization (`pickle`, `marshal`, `shelve`,
unsafe YAML loads, unsafe `torch.load`, unsafe XML parsing); raw HTML insertion (`innerHTML`,
`outerHTML`, `insertAdjacentHTML`, `document.write`, `dangerouslySetInnerHTML`); TLS
verification disabled; weak cipher modes; external scripts without integrity hashes; CI
workflows that interpolate untrusted input into commands.

### 3.5 Insecure defaults
Look for settings that are only safe if someone remembers to change them:
- **Fallback secrets:** `SECRET = env.get("KEY") or "dev-secret"`. A missing variable must
  crash, not fall back.
- **Default credentials:** seeded admin accounts or known passwords.
- **Fail-open switches:** security features that turn off when a variable is unset
  (`REQUIRE_AUTH` defaulting to false).
- **Weak crypto choices:** MD5 or SHA-1 for passwords, short keys.
- **Permissive access:** public storage, world-writable files, CORS `*` with credentials.
- **Debug leakage:** tracebacks, debug pages or verbose errors reachable in production.

### 3.6 Triage every candidate before reporting
A finding is reported only after checking all four:
1. **Is the input really attacker-controlled?** Trace it to a real entry point.
2. **Is the dangerous code reachable with that input?** Check for validation, ORMs, middleware
   or framework protections in between.
3. **What is the blast radius?** Who can trigger it, what do they get, which boundary does it
   cross?
4. **Can the attacker perform every step?** If one step needs a capability the attacker
   doesn't have, the finding is "needs verification", not High.

Report format:
```
[SEVERITY] Title (CWE-###, OWASP A##:2025)
Location:   file:line
Path:       entry point -> ... -> dangerous code
Impact:     who can trigger it, what they get
Fix:        the concrete change
Confidence: Confirmed | Likely | Needs verification (and what couldn't be seen)
```
Severity: **Critical** (unauthenticated takeover, auth bypass, mass data exposure) ·
**High** (authenticated attack crossing a trust boundary) · **Medium** (unusual preconditions
or limited impact) · **Low** (defense-in-depth gap, no exploit path) · **Info** (hardening;
say plainly it is not a vulnerability).

### 3.7 Dynamic testing (optional, for internet-facing products)
After code review, test the running product on **staging**: try the access-control and
injection findings for real, probe login and rate limits, check headers and TLS with a
scanner. For products with real users or payments, consider an automated pentest agent such
as Strix, run against staging only, with a written scope of what it may touch. It uses its
own AI API billing; estimate cost before running.

---

## Phase 4 — Design, visuals and content

Skip for products with no user interface (mark N/A).

- **Every screen in every state:** empty, loading, partial, full, error, offline, very long
  content, first-time and returning user, every permission level.
- **Layouts:** phone, tablet, laptop and wide desktop sizes; portrait and landscape where it
  matters; print or PDF output if the product has it.
- **Browsers and devices:** the ones the audience actually uses, at least current Chrome,
  Safari and Firefox for web; real iOS and Android devices for mobile apps.
- **Visual quality:** consistent spacing, alignment, type scale and colour; nothing clipped,
  overlapping or misaligned; images sharp and correctly sized; icons consistent. The design
  should look deliberate, not like an unmodified template.
- **Consistency with the design system** (e.g. `docs/ui.md`), if one exists.
- **Content and copy:** no placeholder or lorem ipsum, no typos, no developer jargon in user
  text, error messages say what happened and what to do, tone consistent; legal pages present.
- **Accessibility (WCAG 2.2 AA):** full keyboard use with visible focus; screen-reader labels
  on controls and images; colour contrast; text resizes to 200% without breaking; touch
  targets large enough; motion respects reduced-motion settings; forms have labels and clear
  errors.
- **Evidence:** capture screenshots of each key screen at each size into
  `docs/review/screens/`. A fresh reviewer (Phase 9) looks at these without the code.

---

## Phase 5 — Performance and reliability

- **Speed:** measure against the spec's targets on realistic data and a realistic network
  (e.g. page load on a mid-range phone and slow connection; API latency at p50 and p95).
- **Load:** run a load test on staging at the expected peak and at several times that. Find
  the breaking point and what breaks first.
- **Cost under load:** what each user or request costs (hosting, APIs, AI tokens). Make sure
  abuse or a traffic spike can't run up an unbounded bill; caps and alerts exist.
- **Failure handling:** restart each service mid-operation; cut a dependency; fill the disk;
  expire a certificate in staging. The product recovers or fails clearly, and no data is lost.
- **Resource leaks:** memory, connections and file handles stay flat over a long run.

---

## Phase 6 — Operational readiness

- **Deploy** is scripted and reproducible; secrets come from the environment or a secret
  store, never the repo.
- **Rollback** has been tested: the previous version can be restored, including database
  migrations.
- **Monitoring:** uptime checks, error tracking, and alerts that reach a person, tested by
  triggering one.
- **Logs** are useful for debugging and contain no secrets or unnecessary personal data.
- **Backups** run automatically, and a restore has been tested (Phase 2).
- **Runbook:** a short doc on how to deploy, roll back, rotate secrets, and handle the most
  likely incidents.
- **Renewals and limits:** domain, TLS certificates, API keys and quotas won't silently
  expire; cost alerts are set.
- **Abuse handling:** rate limits, a way to block bad actors, and a contact for security
  reports.
- **Support:** users have a way to report problems, and someone will see it.

---

## Phase 7 — Legal, privacy and compliance

Identify which of these apply to this product, its users and its jurisdictions. Flag anything
that needs a lawyer; this review is not legal advice.

- **Privacy:** the privacy policy matches what the product actually collects, stores, shares
  and for how long; consent where required; users can access and delete their data, and
  deletion actually deletes.
- **Applicable laws and rules:** data-protection law where the users live, consumer
  protection, accessibility law, industry rules (finance, health, children, education), app
  store guidelines.
- **Licenses:** every dependency's license is compatible with how the product is distributed;
  attributions present where required.
- **Third-party terms:** APIs, data sources, scraped sites, AI providers and fonts or assets
  are used within their terms and rate limits.
- **Claims:** marketing and in-product claims (performance, security, accuracy) are true and
  supported by evidence.

---

## Phase 8 — Documentation and first-run experience

- README or install guide works on a **clean machine** following only its own steps.
- Configuration and environment variables are all documented, with safe examples.
- Onboarding, help text and error messages are enough for a new user to succeed without
  asking the developer.
- Changelog or release notes describe what's in this version and any known limitations.

---

## Phase 9 — Independent fresh-eyes review

The main session knows how the product is supposed to work, which hides problems. Run
separate subagents with **no conversation history**, each read-only, given only what its role
would really have:

| Reviewer | Given | Looks for |
|---|---|---|
| **First-time user** | The running product (or screenshots and README), no code | Confusion, dead ends, unclear wording, anything that makes them give up. |
| **Attacker** | The code and the staging address, no explanation | The fastest path to someone else's data, money, account or the server. |
| **Domain expert** | The spec, the product, and the relevant code | The failure modes specific to this kind of product (from Phase 0, step 5). Design 1–3 of these roles for the project. |

Run them in parallel. Each finding has severity, location and evidence, and goes through the
same triage as Phase 3.6.

---

## Phase 10 — Report, fix loop and go / no-go

### The report: FINAL-REVIEW-REPORT.md
At the end of the review, always create `FINAL-REVIEW-REPORT.md` in the project root. It is
the single document the owner reads: every problem found in Phases 1–9, and how to fix each
one. Write it so the owner can act on it without reading the working files.

Structure:

```markdown
# Final Review Report — <project>
Version reviewed: <commit or tag> · Date: YYYY-MM-DD

## Recommendation
Go / Go with conditions / No-go, and a one-paragraph reason.

## Summary
| Severity | Count | Fixed | Accepted | Open |
|---|---|---|---|---|
(One table, then the 3–5 most important problems in one line each.)

## Findings
One block per problem, Blockers first, then Majors, then Minors.

### [ID] [SEVERITY] <short title>
- **Area:** functionality / security / design / performance / operations / legal / docs
- **Where:** file:line, screen, endpoint, or service
- **Problem:** what is wrong, in plain English.
- **Evidence:** how it was found and how to reproduce it (steps, test output, screenshot,
  request, log). Mark "needs verification" if it couldn't be confirmed.
- **Impact:** who is affected, when, and what happens to them.
- **Suggested fix:** the concrete change, specific enough to implement: what to change,
  where, and how. Include a short code or config snippet when it isn't obvious.
- **Alternatives:** other ways to fix it, if there are real ones, and why the suggested fix
  is preferred.
- **Effort:** small (< 1 hour) / medium (hours) / large (days).
- **Test to add:** the regression test or check that proves the fix and would fail without it.
- **Status:** open / fixed (with evidence) / accepted by owner (with reason) / deferred.

## Accepted risks
Each with the owner's decision and the reason.

## Not verified
Everything that couldn't be tested, why, and what would be needed to test it.

## Areas reviewed
Each phase: done / N/A (reason) / partial, with a one-line result. Clean areas get one line.

## Suggested fix order
The open findings in the order they should be fixed: Blockers first, then quick wins, then
the rest. Group fixes that touch the same code.

## Evidence index
Links to test output, the functional matrix, screenshots, scan results and other working
files in docs/review/.
```

Rules for the report:
- Every finding has a suggested fix. If the right fix is unclear, say so and give the options
  with their trade-offs instead of skipping it.
- Security findings keep the Phase 3.6 fields (path, CWE and OWASP IDs, confidence) inside
  the same block.
- No raw tool dumps and no padding; group many instances of the same problem into one
  finding listing the locations.
- Don't fix anything while writing the report. Fixing happens in the fix loop below.

Severity for non-security findings: **Blocker** (data loss, security hole, core flow broken,
legal exposure) · **Major** (important feature broken in some cases, serious usability or
accessibility failure, missing monitoring or backups) · **Minor** (cosmetic or rare-edge
issue).

### The fix loop
1. The owner chooses which findings to fix now.
2. Each fix gets a regression test that fails without it.
3. After fixing, re-run the checks for every affected area, plus the full automated baseline.
4. Update `FINAL-REVIEW-REPORT.md`: each finding's status set to fixed (with evidence),
   accepted (with the owner's reason) or deferred, and the summary table and recommendation
   refreshed.
5. Launch only when every Blocker is fixed and every Major is fixed or explicitly accepted.

---

## After launch

Set these up as part of the launch, not after the first problem. Adapt each to the product:
a public app, an internal tool, a library and a research result need different signals.

### What to measure
Pick 3–6 signals, no more, and write them in `docs/PROGRESS.md` under a "Live signals"
heading with where each is read from and its current baseline:
- **Outcome:** the success criteria from the spec. Is the product doing the job it was built
  for (active users completing the core flow, results reproduced, downloads used)?
- **Health:** error rate, uptime, failed jobs.
- **Speed:** the spec's performance targets, measured in production.
- **Cost:** spend per day or per user (hosting, APIs, AI tokens) against a budget, with an
  alert above it.
- **Feedback volume:** new reports and requests per week.

Check them on a fixed schedule (weekly at first). A signal nobody looks at should be removed,
not kept.

### Feedback
- **One place for everything:** an issue tracker or a single `docs/feedback.md`. Each entry
  records the source, what the person reported or asked for, how often it comes up, and the
  date.
- **Triage on a fixed schedule:** bugs go to the fix queue with severity; requests are counted
  and grouped, not built on first mention.
- **Usage and feedback decide what gets built next** (global Rule 14), not speculation. When
  something is built because of feedback, tell the people who asked.

### Incidents
When something breaks or leaks in production:
1. **Stop the damage:** roll back, switch the feature off, or block the abuse. Fix properly
   later.
2. **Communicate:** tell affected users what happened and what to expect, plainly. For
   security or data incidents, rotate exposed secrets, and check legal obligations to notify
   users or authorities, which can have short deadlines.
3. **Fix:** the root cause, with a regression test that fails without the fix.
4. **Write it up:** a short note in `docs/incidents/YYYY-MM-DD-<title>.md`: what happened,
   impact, timeline, root cause, fix, and what changes so it can't recur. Blame-free.
5. **Feed it back:** add the trap to CLAUDE.md Gotchas, update the runbook, and add a check
   to the monitoring if the incident wasn't caught by an alert.

### Ongoing maintenance
On a fixed schedule (monthly is a sensible default):
- Dependency updates and security advisories.
- Test a backup restore.
- Check renewals: domains, certificates, API keys, quotas.
- Review cost against budget.

### Changes after launch
- Small changes follow the build loop in the project's CLAUDE.md.
- Large features or a new direction go back through `~/.claude/skills/before-project-start/SKILL.md`
  (the small size is usually enough).
- Before each major release, re-run the phases of this review that the change touches, and
  update `FINAL-REVIEW-REPORT.md` or start a new one for that version.

### What the docs shrink to once the project is finished or in maintenance
| File | Becomes |
|---|---|
| CLAUDE.md | What this is, hard rules, commands (including deploy and rollback), code map, gotchas, definition of done. The build loop shrinks to a maintenance loop: session start, small verified change, session end. |
| docs/PROGRESS.md | ~10 lines: final state, known issues, live signals and where to read them, future work, date last verified. |
| docs/spec.md, docs/buildplan.md | Moved to `docs/archive/` once nothing refers to them. |
| docs/architecture.md, docs/decisions/ | Kept: they explain the system to whoever works on it next. |
| FINAL-REVIEW-REPORT.md | Moved to `docs/review/` with the version it applied to. |
| docs/incidents/, docs/feedback.md | Kept while the product is live. |

Also write the retrospective (build loop step 16) and propose any lessons that should change
the global guides.

### Shutting down
If the product is retired: tell users in advance, let them export their data, then delete
what the privacy policy promises to delete; revoke API keys and credentials; stop billing and
paid services; archive the repository with a README stating its final state.

---

## How much to run (token cost)

| Project | Scope | Rough cost |
|---|---|---|
| Small (internal tool, library, static site) | Phases 0–2, short 3, 8, 10. Others N/A or brief. | ~30–60k tokens |
| Medium (public app, some users) | All applicable phases; Phase 9 with first-time user + attacker. | ~100–200k tokens |
| Large (personal data, payments, AI features, many services) | All phases in full; Phase 9 with domain experts; optional dynamic pentest. | ~200–400k tokens, plus any external pentest tool billing |

Spread large reviews across sessions: the inventory, the functional matrix and
`FINAL-REVIEW-REPORT.md` (started early and filled in as findings come in) carry state
between them. Use subagents for independent areas so the main context holds
conclusions, not raw output.
