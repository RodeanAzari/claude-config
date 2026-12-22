#!/usr/bin/env node
// context-handoff.js — Claude Code hook for the global CLAUDE.md rule "Hand off at 300k
// tokens of context".
// Reads the session's real context size from its transcript. Once it passes the limit,
// tells Claude to write the handoff and tells the user to start a fresh session.
// Registered for PostToolUse and UserPromptSubmit in ~/.claude/settings.json.
// It never blocks work: on any problem it prints nothing and exits 0.
// Tests: node --test context-handoff.test.js
const fs = require('fs');
const os = require('os');
const path = require('path');

const LIMIT = Number(process.env.CLAUDE_HANDOFF_TOKENS) || 300000;
const REPEAT_EVERY = 50000; // during tool use, remind again after this much more context
const TAIL_BYTES = 4 * 1024 * 1024;
const STATE_DIR = process.env.CLAUDE_HANDOFF_STATE_DIR || path.join(os.tmpdir(), 'claude-context-handoff');

// Context size after the main conversation's latest reply: everything that was sent to the
// model for that reply, plus the reply itself. Subagent (sidechain) entries are ignored.
function latestContextTokens(text) {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].includes('"usage"')) continue;
    let entry;
    try { entry = JSON.parse(lines[i]); } catch { continue; } // a cut-off first line of the tail
    const u = entry && entry.type === 'assistant' && !entry.isSidechain && entry.message && entry.message.usage;
    if (!u) continue;
    return (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) +
           (u.cache_read_input_tokens || 0) + (u.output_tokens || 0);
  }
  return null;
}

function readContextTokens(file) {
  const size = fs.statSync(file).size;
  const start = Math.max(0, size - TAIL_BYTES);
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(size - start);
    fs.readSync(fd, buf, 0, buf.length, start);
    const found = latestContextTokens(buf.toString('utf8'));
    if (found !== null || start === 0) return found;
  } finally { fs.closeSync(fd); }
  return latestContextTokens(fs.readFileSync(file, 'utf8')); // no reply in the tail: read it all
}

function main() {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  const event = input.hook_event_name;
  if (event !== 'PostToolUse' && event !== 'UserPromptSubmit') return;
  if (input.agent_id) return; // a subagent's tool call: the message would reach the wrong reader
  if (!input.transcript_path || !input.session_id) return;

  const tokens = readContextTokens(input.transcript_path);
  const stateFile = path.join(STATE_DIR, String(input.session_id).replace(/[^\w.-]/g, '_'));
  if (tokens === null || tokens < LIMIT) {
    fs.rmSync(stateFile, { force: true }); // back under the limit (e.g. after compaction)
    return;
  }

  // Every user prompt gets the reminder. Tool calls get it once, then once per REPEAT_EVERY.
  if (event === 'PostToolUse') {
    let last = 0;
    try { last = Number(fs.readFileSync(stateFile, 'utf8')) || 0; } catch { /* first time */ }
    if (last && tokens < last + REPEAT_EVERY) return;
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(stateFile, String(tokens));

  const k = Math.round(tokens / 1000);
  const limitK = Math.round(LIMIT / 1000);
  process.stdout.write(JSON.stringify({
    systemMessage: `Context is at about ${k}k tokens (limit ${limitK}k). Claude has been told to hand off; start a fresh session when it has.`,
    hookSpecificOutput: {
      hookEventName: event,
      additionalContext:
        `Context handoff (global CLAUDE.md, "Hand off at 300k tokens of context"): this session's context is about ${k}k tokens, over the ${limitK}k limit. ` +
        'Stop at the next safe point (nothing half-edited, checks run on what changed). ' +
        "Rewrite the project's docs/PROGRESS.md with the current position and the next step " +
        '(during planning, before PROGRESS.md exists, update docs/planning-status.md instead); ' +
        'if the project has neither file, give both in your reply. ' +
        'Then tell the user to start a fresh session, and do not begin new work in this one.',
    },
  }));
}

try { main(); } catch { /* never block work because the reminder failed */ }
