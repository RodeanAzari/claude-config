#!/usr/bin/env node
// install.js — apply this repo's shared settings to this machine's Claude Code settings.
// Run once per environment (Windows and WSL each have their own ~/.claude/settings.json),
// and again whenever settings.base.json changes:
//   node install.js
// It does two things, and is safe to run again:
//   1. merges settings.base.json into settings.json (see merge below);
//   2. registers hooks/context-handoff.js, with this machine's path to it.
// Before it changes anything it copies the old file to settings.json.bak.
// Tests: node --test install.test.js
const fs = require('fs');
const os = require('os');
const path = require('path');

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const show = (v) => (v === undefined ? '(not set)' : JSON.stringify(v));

// Put the base settings into the machine's settings. Objects merge key by key; a list gains
// the base items it lacks; for any other value the base wins. Keys only the machine has are
// kept. Each change is described in `changes`.
function merge(local, base, changes, where = '') {
  for (const [key, value] of Object.entries(base)) {
    const at = where ? `${where}.${key}` : key;
    if (isObject(value) && isObject(local[key])) {
      merge(local[key], value, changes, at);
    } else if (Array.isArray(value) && Array.isArray(local[key])) {
      for (const item of value) {
        if (local[key].some((x) => same(x, item))) continue;
        local[key].push(item);
        changes.push(`${at}: added ${show(item)}`);
      }
    } else if (!same(local[key], value)) {
      changes.push(`${at}: ${show(local[key])} -> ${show(value)}`);
      local[key] = JSON.parse(JSON.stringify(value));
    }
  }
  return local;
}

// Register the context-handoff hook for both events, unless it is already there.
function addHook(settings, command, changes) {
  settings.hooks = settings.hooks || {};
  for (const event of ['PostToolUse', 'UserPromptSubmit']) {
    const groups = (settings.hooks[event] = settings.hooks[event] || []);
    const present = groups.some((g) => (g.hooks || []).some((h) => String(h.command || '').includes('context-handoff.js')));
    if (present) continue;
    groups.push({ hooks: [{ type: 'command', command, timeout: 10 }] });
    changes.push(`hooks.${event}: added the context-handoff hook`);
  }
  return settings;
}

function main() {
  const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const settingsFile = path.join(configDir, 'settings.json');
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'settings.base.json'), 'utf8'));
  const command = `node "${path.join(__dirname, 'hooks', 'context-handoff.js').replace(/\\/g, '/')}"`;

  // A settings file that is not valid JSON stops the run here, untouched.
  const existed = fs.existsSync(settingsFile);
  const settings = existed ? JSON.parse(fs.readFileSync(settingsFile, 'utf8')) : {};
  const changes = [];
  merge(settings, base, changes);
  addHook(settings, command, changes);

  if (!changes.length) {
    console.log(`${settingsFile}: already up to date`);
    return;
  }
  fs.mkdirSync(configDir, { recursive: true });
  if (existed) fs.copyFileSync(settingsFile, settingsFile + '.bak');
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + '\n');
  console.log(`${settingsFile}: ${changes.length} change(s)${existed ? ', old file kept as settings.json.bak' : ''}`);
  for (const c of changes) console.log(`  ${c}`);
  console.log('Sessions that are already open keep their old settings; start a new one.');
}

if (require.main === module) main();
module.exports = { merge, addHook };
