// Tests for context-handoff.js. Run: node --test context-handoff.test.js
// Expected behaviour comes from the global CLAUDE.md rule "Hand off at 750k tokens of
// context" and the transcript format Claude Code
// writes (one JSON object per line; assistant entries carry message.usage).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, 'context-handoff.js');
const made = [];
test.after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });

function assistant(usage, extra = {}) {
  return JSON.stringify({ type: 'assistant', isSidechain: false, message: { role: 'assistant', usage }, ...extra });
}
const usage = (input, cacheWrite, cacheRead, output) => ({
  input_tokens: input, cache_creation_input_tokens: cacheWrite, cache_read_input_tokens: cacheRead, output_tokens: output,
});

// Each test gets its own folder holding the transcript and the hook's state.
function setup(lines) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-test-'));
  made.push(dir);
  const transcript = path.join(dir, 'session.jsonl');
  if (lines) fs.writeFileSync(transcript, lines.join('\n') + '\n');
  const run = (event, more = {}, env = {}) => {
    const r = spawnSync(process.execPath, [HOOK], {
      input: JSON.stringify({ session_id: 's1', transcript_path: transcript, hook_event_name: event, ...more }),
      env: { ...process.env, CLAUDE_HANDOFF_STATE_DIR: path.join(dir, 'state'), CLAUDE_HANDOFF_TOKENS: '', ...env },
      encoding: 'utf8',
    });
    assert.strictEqual(r.status, 0, 'the hook must always exit 0');
    return r.stdout;
  };
  const append = (line) => fs.appendFileSync(transcript, line + '\n');
  return { run, append, transcript };
}

test('under the limit: says nothing', () => {
  const { run } = setup([assistant(usage(10, 1000, 748000, 989))]); // 749,999
  assert.strictEqual(run('PostToolUse'), '');
  assert.strictEqual(run('UserPromptSubmit'), '');
});

test('at the limit: tells Claude to hand off and shows the user a message', () => {
  const { run } = setup([assistant(usage(10, 1000, 748000, 990))]); // 750,000
  const out = JSON.parse(run('PostToolUse'));
  assert.strictEqual(out.hookSpecificOutput.hookEventName, 'PostToolUse');
  assert.match(out.hookSpecificOutput.additionalContext, /PROGRESS\.md/);
  assert.match(out.hookSpecificOutput.additionalContext, /fresh session/);
  assert.match(out.hookSpecificOutput.additionalContext, /750k tokens/);
  assert.match(out.systemMessage, /750k/);
});

test('counts input, cache write, cache read and output together', () => {
  // Each part alone is under the limit; only the sum reaches it.
  const { run } = setup([assistant(usage(187500, 187500, 187500, 187500))]);
  assert.notStrictEqual(run('PostToolUse'), '');
});

test('uses the latest reply, not the largest', () => {
  const { run } = setup([assistant(usage(0, 0, 900000, 0)), assistant(usage(0, 0, 100000, 0))]);
  assert.strictEqual(run('PostToolUse'), ''); // e.g. after compaction
});

test('ignores subagent entries and non-assistant lines', () => {
  const { run } = setup([
    assistant(usage(0, 0, 100000, 0)),
    assistant(usage(0, 0, 900000, 0), { isSidechain: true }),
    JSON.stringify({ type: 'user', message: { usage: usage(0, 0, 900000, 0) } }),
    'not json at all "usage"',
  ]);
  assert.strictEqual(run('PostToolUse'), '');
});

test('tool calls: reminded once, then again only after 50k more', () => {
  const { run, append } = setup([assistant(usage(0, 0, 760000, 0))]);
  assert.notStrictEqual(run('PostToolUse'), '');
  assert.strictEqual(run('PostToolUse'), '');
  append(assistant(usage(0, 0, 809999, 0)));
  assert.strictEqual(run('PostToolUse'), '');
  append(assistant(usage(0, 0, 810000, 0)));
  assert.match(JSON.parse(run('PostToolUse')).hookSpecificOutput.additionalContext, /810k/);
});

test('user prompts: reminded every time', () => {
  const { run } = setup([assistant(usage(0, 0, 760000, 0))]);
  const first = JSON.parse(run('UserPromptSubmit'));
  assert.strictEqual(first.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.notStrictEqual(run('UserPromptSubmit'), '');
});

test('dropping back under the limit resets the reminder', () => {
  const { run, append } = setup([assistant(usage(0, 0, 760000, 0))]);
  assert.notStrictEqual(run('PostToolUse'), '');
  append(assistant(usage(0, 0, 100000, 0)));
  assert.strictEqual(run('PostToolUse'), '');
  append(assistant(usage(0, 0, 755000, 0)));
  assert.notStrictEqual(run('PostToolUse'), '');
});

test('a subagent tool call says nothing and does not use up the reminder', () => {
  const { run } = setup([assistant(usage(0, 0, 760000, 0))]);
  assert.strictEqual(run('PostToolUse', { agent_id: 'a1' }), '');
  assert.notStrictEqual(run('PostToolUse'), '');
});

test('other events say nothing', () => {
  const { run } = setup([assistant(usage(0, 0, 760000, 0))]);
  assert.strictEqual(run('Stop'), '');
});

test('the limit can be changed with CLAUDE_HANDOFF_TOKENS', () => {
  const { run } = setup([assistant(usage(0, 0, 1500, 0))]);
  assert.strictEqual(run('PostToolUse'), '');
  assert.notStrictEqual(run('PostToolUse', {}, { CLAUDE_HANDOFF_TOKENS: '1000' }), '');
});

// If Claude Code compacts first, the conversation is summarized before Claude has written the
// handoff. Compaction runs about 33k tokens below autoCompactWindow; idle compaction would run
// at 200k, whatever the window is.
test('the shared settings leave room for the handoff before compaction', () => {
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'settings.base.json'), 'utf8'));
  const compactsAt = base.autoCompactWindow - 33000;
  const { run } = setup([assistant(usage(0, 0, compactsAt - 100000, 0))]);
  assert.notStrictEqual(run('PostToolUse'), '', 'the handoff must come at least 100k before compaction');
  assert.strictEqual(base.idleCompaction, false);
});

test('finds the reply when a huge tool result follows it', () => {
  const { run, append } = setup([assistant(usage(0, 0, 760000, 0))]);
  append(JSON.stringify({ type: 'user', content: 'x'.repeat(5 * 1024 * 1024) })); // more than the tail read
  assert.notStrictEqual(run('PostToolUse'), '');
});

test('problems are silent: missing transcript, empty transcript, bad input', () => {
  assert.strictEqual(setup(null).run('PostToolUse'), '');
  assert.strictEqual(setup([]).run('PostToolUse'), '');
  const r = spawnSync(process.execPath, [HOOK], { input: 'not json', encoding: 'utf8' });
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, '');
});
