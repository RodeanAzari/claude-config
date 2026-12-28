# claude-config

Single source for my Claude Code global setup, shared by Windows and WSL.

| Path | What |
|---|---|
| `CLAUDE.md` | Global rules, loaded in every session |
| `settings.base.json` | Settings shared by every machine: default model and its effort level, theme, when the context is compacted, deny and ask rules |
| `install.js` | Applies `settings.base.json` and registers the hooks in this machine's `~/.claude/settings.json` |
| `hooks/context-handoff.js` | Hook that tells Claude to hand off when the context passes 750k tokens |
| `agents/` | User-level subagents; `build-reviewer` is the Opus 5.5 reviewer for Rule 21 |
| `skills/before-project-start/` | `/before-project-start`: worth-building filter, research, grilling, review, spec and build plan; a short lane for projects of a few days; `design.md` is read only for projects with a user interface |
| `skills/project-architecture/` | `/project-architecture`: project doc layout, build loop, enforced doc limits and secret scan |
| `skills/project-architecture/templates/` | `check-docs.sh`, `on-stop.sh`, `pre-commit` and the Claude Code settings snippet that projects copy |
| `skills/project-architecture/test-check-docs.sh` | Tests for `check-docs.sh`; run after any change to it |
| `skills/project-architecture/test-on-stop.sh` | Tests for `on-stop.sh`; run after any change to it |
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

## Shared settings

Claude Code reads two kinds of global file. `CLAUDE.md` is the rules, in prose, and is
shared through the links above. `~/.claude/settings.json` is the machine configuration
(default model, hooks, permissions), and Windows and WSL each have their own copy. It can't
be one linked file: Claude Code writes to it (for example when you run `/model` or
`/effort`), and the hook command needs a different path on each side.

So the shared part lives here in `settings.base.json`, and `install.js` puts it into the
machine's own file:
```
node install.js        # run in Windows and in WSL, and again after settings.base.json changes
```
- For every key in `settings.base.json`, the base wins: objects merge key by key, a list
  (such as `permissions.allow`) gains the base items it lacks, any other value is replaced.
- Keys only the machine has are kept (effort levels, plugins, anything Claude Code wrote).
- It registers `hooks/context-handoff.js` with that machine's path to it.
- It prints every change it makes. Before changing anything it copies the old file to
  `settings.json.bak`; if nothing differs it writes nothing. A settings file that is not
  valid JSON stops it, untouched.

To change a setting on every machine: edit `settings.base.json`, commit, run
`node install.js` on each side, and start a new session. A setting changed only in
`~/.claude/settings.json` stays on that machine, and is overwritten by the next install if
the base holds the same key. That includes the default model and its effort level: a
change made with `/model` or `/effort` lasts on that machine until the next install. It
needs `node` on the PATH.

- `model` is the alias `opus`, so it follows the newest Opus and never goes stale. Which one
  that is depends on the installed Claude Code: Opus 5.6 needs 2.1.354 or later
  (`claude update`).
- Effort is set per model in `modelSettings`. A top-level `effortLevel` in this file does
  nothing: Claude Code ignores it in user settings for Opus 5.5 and every newer model.
- The handoff comes at 750k tokens and compaction at about 850k, so Claude writes the
  handoff before anything is summarized. Claude Code compacts about 33k tokens below
  `autoCompactWindow`, hence 883000. `idleCompaction` is off because it would compact any
  session over 200k that is left alone for about an hour, whatever the window is.
- `/autocompact` saves a window for the current model, which wins over the shared one, and
  the installer doesn't remove it. To return to the shared window, delete that model's
  `autoCompactWindow` from `~/.claude/settings.json`.
- The installer never removes a key. After deleting one here, delete it from each machine's
  `~/.claude/settings.json` too.

Tests: `node --test install.test.js`.

## Deny rules

`permissions.deny` in `settings.base.json` blocks, in every project and every permission
mode, what cannot be taken back: reading `.env`, `.env.local`, `~/.ssh` and `~/.aws`;
`git reset --hard` (any git command with `--hard`), `git clean`, `git checkout -- <path>`,
`git stash drop` and `clear`; force pushes; and commits or pushes that skip the hooks
(`--no-verify`, `-n`). Each git rule is there twice, for the Bash and the PowerShell tool.

- A deny rule blocks the command even when you ask Claude for it. Run it yourself: type
  `! <command>` in the prompt.
- The rules match the command text, so they stop accidents, not a determined bypass
  (`git -C . push --force`, a script). A commit message that contains `--no-verify` is
  blocked too.
- The installer only adds rules. To remove one, delete it here and from each machine's
  `~/.claude/settings.json`.
- Check them with `/permissions` in a new session.

## Ask rules

`permissions.ask` makes Claude Code stop and ask before setup or workflow changes, in every
permission mode, auto included (Rule 20 in `CLAUDE.md` asks the same in prose): editing any
`CLAUDE.md`, anything under a `.claude` folder (settings, skills, memory) or any
`package.json`; deleting files (`rm`, `Remove-Item` and its aliases); and
`git worktree remove`.

- File rules start with `//`, so they match in every folder; a bare pattern would match only
  under the folder the session started in. `Edit` covers `Write` too.
- They match tool calls and command text, so they stop accidents, not every route: a Python
  or Node script that writes or deletes files is not caught.
- A matching ask rule prompts even when an allow rule also matches.

## Agents

`agents/` holds user-level subagents. Link it once per machine (the installer doesn't):
Windows `New-Item -ItemType Junction -Path $HOME\.claude\agents -Target $HOME\claude-config\agents`
(a symlink needs admin rights; a junction doesn't), WSL
`ln -s /mnt/c/Users/rodea/claude-config/agents ~/.claude/agents`.

- `build-reviewer`: Opus 5.5 reviews a finished build session's work (Rule 21 in
  `CLAUDE.md`). Read-only tools. A full model ID in `model:` keeps it on 5.5 when the `opus`
  alias moves on.

## This repo's own checks

Once per clone: `git config core.hooksPath .githooks`. Needs gitleaks installed (Windows and
WSL separately if you commit from both).

- `.githooks/pre-commit` runs the doc check on the global `CLAUDE.md` (250 lines, no
  history), the context-handoff and installer tests, the doc check's and the Stop hook's own
  tests when they changed, and a gitleaks scan of staged changes. Never bypass it with `--no-verify`.
- `.claude/settings.json` runs the doc check after every edit Claude makes in this repo.

## Hooks

`hooks/context-handoff.js` enforces the global rule "Hand off at 750k tokens of context". After each tool call and each prompt it
reads the session's context size from the transcript; past 750k tokens it tells Claude to
write the handoff to `docs/PROGRESS.md` and tells you to start a fresh session.

`node install.js` registers it (see "Shared settings").
Tests: `node --test hooks/context-handoff.test.js`. To try it in a real session, start
Claude Code with `CLAUDE_HANDOFF_TOKENS=1` set; the message arrives after the second tool call.
