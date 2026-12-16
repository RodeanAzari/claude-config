#!/usr/bin/env node
// install.js — register context-handoff.js in this machine's ~/.claude/settings.json.
// Run once per environment (Windows and WSL each have their own settings file):
//   node install.js
// Safe to run again: it adds the hook only where it is missing and keeps other settings.
const fs = require('fs');
const os = require('os');
const path = require('path');

const settingsFile = path.join(os.homedir(), '.claude', 'settings.json');
const script = path.join(__dirname, 'context-handoff.js').replace(/\\/g, '/');
const command = `node "${script}"`;

const settings = fs.existsSync(settingsFile) ? JSON.parse(fs.readFileSync(settingsFile, 'utf8')) : {};
settings.hooks = settings.hooks || {};
let added = 0;
for (const event of ['PostToolUse', 'UserPromptSubmit']) {
  const groups = (settings.hooks[event] = settings.hooks[event] || []);
  const present = groups.some((g) => (g.hooks || []).some((h) => String(h.command || '').includes('context-handoff.js')));
  if (present) continue;
  groups.push({ hooks: [{ type: 'command', command, timeout: 10 }] });
  added++;
}
if (added) {
  fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2) + '\n');
}
console.log(`${settingsFile}: ${added ? `added the hook to ${added} event(s)` : 'hook already registered'}`);
console.log(`command: ${command}`);
console.log('Sessions that are already open keep their old hooks; start a new one.');
