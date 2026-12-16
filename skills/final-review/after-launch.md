# After launch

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
- **Usage and feedback decide what gets built next** (global CLAUDE.md, "Short cycles, real users, small MVPs"), not speculation. When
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
| docs/spec.md, docs/buildplan.md, docs/phases/ | Moved to `docs/archive/` once nothing refers to them. |
| docs/architecture.md, docs/decisions/ | Kept: they explain the system to whoever works on it next. |
| FINAL-REVIEW-REPORT.md | Moved to `docs/review/` with the version it applied to. |
| docs/incidents/, docs/feedback.md | Kept while the product is live. |

Also write the retrospective (build loop step 16) and propose any lessons that should change
the global guides.

### Shutting down
If the product is retired: tell users in advance, let them export their data, then delete
what the privacy policy promises to delete; revoke API keys and credentials; stop billing and
paid services; archive the repository with a README stating its final state.
