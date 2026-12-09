# claude-config

Single source for my Claude Code global setup, shared by Windows and WSL.

| Path | What |
|---|---|
| `CLAUDE.md` | Global rules, loaded in every session |
| `skills/before-project-start/` | `/before-project-start`: worth-building filter, research, grilling, review, spec and build plan |
| `skills/project-architecture/` | `/project-architecture`: project doc layout, build loop, enforced doc limits and secret scan |
| `skills/final-review/` | `/final-review`: pre-launch stress test, report, after-launch |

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
