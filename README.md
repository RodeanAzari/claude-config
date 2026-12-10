# claude-config

Single source for my Claude Code global setup, shared by Windows and WSL.

| Path | What |
|---|---|
| `CLAUDE.md` | Global rules, loaded in every session |
| `skills/before-project-start/` | `/before-project-start`: worth-building filter, research, grilling, review, spec and build plan |
| `skills/project-architecture/` | `/project-architecture`: project doc layout, build loop, enforced doc limits and secret scan |
| `skills/project-architecture/templates/` | `check-docs.sh`, `pre-commit` and the Claude Code hook snippet that projects copy |
| `skills/project-architecture/test-check-docs.sh` | Tests for `check-docs.sh`; run after any change to it |
| `skills/final-review/` | `/final-review`: pre-launch stress test, report; `after-launch.md` is read at launch |

Edit files here, commit, push. Both environments read them through links.

## Linking

### Windows (PowerShell)
Windows file symlinks need admin or Developer Mode, so the global CLAUDE.md is a one-line
import; skill folders are junctions (no admin needed).
```powershell
Set-Content -Encoding utf8 $HOME\.claude\CLAUDE.md '@~/claude-config/CLAUDE.md'
foreach ($s in Get-ChildItem $HOME\claude-config\skills -Directory) {
  New-Item -ItemType Junction -Path "$HOME\.claude\skills\$($s.Name)" -Target $s.FullName
}
```

### WSL
```bash
ln -sfn /mnt/c/Users/rodea/claude-config/CLAUDE.md ~/.claude/CLAUDE.md
mkdir -p ~/.claude/skills
for s in /mnt/c/Users/rodea/claude-config/skills/*/; do ln -sfn "$s" ~/.claude/skills/"$(basename "$s")"; done
```

New skills added to the repo need the link step run again.

## This repo's own checks

Once per clone: `git config core.hooksPath .githooks`. Needs gitleaks installed (Windows and
WSL separately if you commit from both).

- `.githooks/pre-commit` runs the doc check on the global `CLAUDE.md` (200 lines, no
  history), the context-handoff tests, the doc check's own tests when it changed, and a
  gitleaks scan of staged changes. Never bypass it with `--no-verify`.
- `.claude/settings.json` runs the doc check after every edit Claude makes in this repo.

## Hooks

`hooks/context-handoff.js` enforces global Rule 18. After each tool call and each prompt it
reads the session's context size from the transcript; past 500k tokens it tells Claude to
write the handoff to `docs/PROGRESS.md` and tells you to start a fresh session.

Register it once in each environment (Windows and WSL have separate settings files). It
needs `node` on the PATH and is safe to run again:
```
node hooks/install.js
```
Tests: `node --test hooks/context-handoff.test.js`. To try it in a real session, start
Claude Code with `CLAUDE_HANDOFF_TOKENS=1` set; the message arrives after the second tool call.
