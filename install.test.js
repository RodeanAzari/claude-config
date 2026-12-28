// Tests for install.js. Run: node --test install.test.js
// Expected behaviour comes from the README section "Shared settings": the base wins for the
// keys it holds, everything else on the machine is kept, and a second run changes nothing.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { merge, addHook } = require('./install.js');

const SCRIPT = path.join(__dirname, 'install.js');
const BASE = JSON.parse(fs.readFileSync(path.join(__dirname, 'settings.base.json'), 'utf8'));

test('the base wins for a value both hold, and the change is reported', () => {
  const changes = [];
  assert.deepStrictEqual(merge({ theme: 'light' }, { theme: 'dark' }, changes), { theme: 'dark' });
  assert.deepStrictEqual(changes, ['theme: "light" -> "dark"']);
});

test('keys only the machine has are kept', () => {
  const out = merge({ effortLevel: 'high', extraKnownMarketplaces: {} }, { theme: 'dark' }, []);
  assert.deepStrictEqual(out, { effortLevel: 'high', extraKnownMarketplaces: {}, theme: 'dark' });
});

test('nested objects merge key by key', () => {
  const local = { modelSettings: { a: { effortLevel: 'medium', autoCompactWindow: 5 }, mine: { effortLevel: 'low' } } };
  const out = merge(local, { modelSettings: { a: { autoCompactWindow: 9 }, b: { autoCompactWindow: 9 } } }, []);
  assert.deepStrictEqual(out.modelSettings, {
    a: { effortLevel: 'medium', autoCompactWindow: 9 },
    mine: { effortLevel: 'low' },
    b: { autoCompactWindow: 9 },
  });
});

test('a list gains the base items it lacks and keeps its own', () => {
  const changes = [];
  const out = merge({ permissions: { allow: ['mine', 'shared'] } }, { permissions: { allow: ['shared', 'new'] } }, changes);
  assert.deepStrictEqual(out.permissions.allow, ['mine', 'shared', 'new']);
  assert.deepStrictEqual(changes, ['permissions.allow: added "new"']);
});

test('nothing to change: no changes reported', () => {
  const changes = [];
  merge({ theme: 'dark', modelSettings: { a: { autoCompactWindow: 9, effortLevel: 'x' } } },
    { theme: 'dark', modelSettings: { a: { autoCompactWindow: 9 } } }, changes);
  assert.deepStrictEqual(changes, []);
});

test('the merged settings do not share objects with the base', () => {
  const base = { modelSettings: { a: { autoCompactWindow: 9 } } };
  const out = merge({}, base, []);
  out.modelSettings.a.autoCompactWindow = 1;
  assert.strictEqual(base.modelSettings.a.autoCompactWindow, 9);
});

test('the hook is added to both events, once, and other hooks are kept', () => {
  const other = { matcher: 'Edit', hooks: [{ type: 'command', command: 'echo hi' }] };
  const settings = { hooks: { PostToolUse: [other] } };
  const changes = [];
  addHook(settings, 'node "/x/hooks/context-handoff.js"', changes);
  addHook(settings, 'node "/x/hooks/context-handoff.js"', changes);
  assert.strictEqual(settings.hooks.PostToolUse.length, 2);
  assert.deepStrictEqual(settings.hooks.PostToolUse[0], other);
  assert.strictEqual(settings.hooks.UserPromptSubmit.length, 1);
  assert.strictEqual(settings.hooks.UserPromptSubmit[0].hooks[0].command, 'node "/x/hooks/context-handoff.js"');
  assert.strictEqual(changes.length, 2);
});

test('a hook registered under another path is not registered again', () => {
  const settings = { hooks: { PostToolUse: [{ hooks: [{ type: 'command', command: 'node "C:/old/context-handoff.js"' }] }] } };
  addHook(settings, 'node "/new/hooks/context-handoff.js"', []);
  assert.strictEqual(settings.hooks.PostToolUse.length, 1);
});

// The script itself, against a temporary config folder.
function runIn(dir) {
  return spawnSync(process.execPath, [SCRIPT], { env: { ...process.env, CLAUDE_CONFIG_DIR: dir }, encoding: 'utf8' });
}
const made = [];
test.after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'install-test-')); made.push(d); return d; };
const read = (dir, name = 'settings.json') => fs.readFileSync(path.join(dir, name), 'utf8');

test('no settings file: one is created with the base and the hook', () => {
  const dir = path.join(tmp(), 'not-there-yet');
  assert.strictEqual(runIn(dir).status, 0);
  const s = JSON.parse(read(dir));
  assert.strictEqual(s.model, BASE.model);
  assert.match(s.hooks.PostToolUse[0].hooks[0].command, /hooks\/context-handoff\.js"$/);
  assert.ok(!fs.existsSync(path.join(dir, 'settings.json.bak')));
});

test('existing file: machine keys kept, old file backed up, second run changes nothing', () => {
  const dir = tmp();
  // onlyOnThisMachine stands for any key the base file does not hold, whatever the base holds.
  const before = JSON.stringify({ theme: 'light', onlyOnThisMachine: 'kept', permissions: { allow: ['Bash(ls:*)'] } });
  fs.writeFileSync(path.join(dir, 'settings.json'), before);
  const first = runIn(dir);
  assert.strictEqual(first.status, 0);
  assert.match(first.stdout, /theme: "light" -> "dark"/);
  const s = JSON.parse(read(dir));
  assert.strictEqual(s.theme, 'dark');
  assert.strictEqual(s.onlyOnThisMachine, 'kept');
  // The machine's own allow list survives next to the deny rules the base brings.
  assert.deepStrictEqual(s.permissions.allow, ['Bash(ls:*)']);
  assert.deepStrictEqual(s.permissions.deny, BASE.permissions.deny);
  assert.strictEqual(read(dir, 'settings.json.bak'), before);

  const afterFirst = read(dir);
  const second = runIn(dir);
  assert.match(second.stdout, /already up to date/);
  assert.strictEqual(read(dir), afterFirst);
  assert.strictEqual(read(dir, 'settings.json.bak'), before); // an unchanged run leaves the backup alone
});

test('a settings file that is not valid JSON is left untouched and the run fails', () => {
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'settings.json'), '{ not json');
  assert.notStrictEqual(runIn(dir).status, 0);
  assert.strictEqual(read(dir), '{ not json');
  assert.ok(!fs.existsSync(path.join(dir, 'settings.json.bak')));
});
