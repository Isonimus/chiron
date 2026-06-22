#!/usr/bin/env node
//
// Chiron — scaffolder CLI
//
// `npx @isonimus/chiron init` installs Chiron into the current repo: the
// model-agnostic prompt library, the per-assistant command wrappers, and the
// deterministic Practice Trail extractor. Commands install per-repo, but the
// data/profile store is GLOBAL (~/.chiron/), because the subject is the
// developer, not any one repo.
//
// Nothing in Chiron sends data anywhere: assessment runs locally against your
// own AI-assistant transcripts + git history, output to yourself. (ADR-004.)
//
// Usage:
//   npx @isonimus/chiron init                 # scaffold for Claude Code (default)
//   npx @isonimus/chiron init --assistant claude
//   npx @isonimus/chiron init --assistant cursor   # .cursor/commands/*.md
//   npx @isonimus/chiron init --force         # overwrite existing files
//   npx @isonimus/chiron --help
//
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = join(__dirname, '..');
const CWD = process.cwd();

// ---------------------------------------------------------------------------
// Adapters — where each assistant expects its command wrappers, and any
// per-assistant transform of the wrapper body. The wrapper *bodies* are shared
// (one source of truth in .claude/commands); an adapter only adjusts dialect.
// ---------------------------------------------------------------------------
const ADAPTERS = {
  claude: { label: 'Claude Code', commandsDir: '.claude/commands' },
  // Cursor commands live in .cursor/commands/*.md — plain markdown, no frontmatter,
  // the whole file becomes the prompt, invoked with /name. (NOT .cursor/rules, which
  // is auto-attached context, not on-demand commands.)
  cursor: { label: 'Cursor', commandsDir: '.cursor/commands', transformCommand: toCursorCommand },
};

// Cursor's handling of the `$ARGUMENTS` placeholder is version-dependent, so rather
// than rewrite the shared wrapper bodies we prepend one note that makes the argument
// convention explicit either way. The note deliberately avoids writing the literal
// token, so it stays correct even if Cursor substitutes `$ARGUMENTS` globally.
function toCursorCommand(content) {
  const note =
    '> Cursor note: any text you type after the command name is this command’s ' +
    'argument; if you type none, treat the argument as empty.\n\n';
  return note + content;
}

// ---------------------------------------------------------------------------
// Args
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const cmd = args.find((a) => !a.startsWith('-')) ?? 'help';
const has = (f) => args.includes(f);
function opt(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? fallback) : fallback;
}

function die(msg) {
  console.error(`chiron: ${msg}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// File copy helpers
// ---------------------------------------------------------------------------
function copyFile(srcAbs, destAbs, { force, transform }) {
  if (existsSync(destAbs) && !force) {
    return { path: destAbs, status: 'skipped (exists)' };
  }
  mkdirSync(dirname(destAbs), { recursive: true });
  // transform (if any) adapts the wrapper body to the target assistant's dialect;
  // without it we copy bytes verbatim (prompts, the extractor — shared, untouched).
  writeFileSync(
    destAbs,
    transform ? transform(readFileSync(srcAbs, 'utf8')) : readFileSync(srcAbs)
  );
  return { path: destAbs, status: 'written' };
}

function copyDir(srcDir, destDir, opts) {
  const out = [];
  for (const name of readdirSync(srcDir)) {
    const srcAbs = join(srcDir, name);
    if (statSync(srcAbs).isDirectory()) {
      out.push(...copyDir(srcAbs, join(destDir, name), opts));
    } else {
      out.push(copyFile(srcAbs, join(destDir, name), opts));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// init
// ---------------------------------------------------------------------------
function init() {
  const assistant = opt('--assistant', 'claude');
  const adapter = ADAPTERS[assistant];
  if (!adapter) {
    die(`unknown --assistant "${assistant}". Supported: ${Object.keys(ADAPTERS).join(', ')}`);
  }
  const force = has('--force');

  if (CWD === PKG_ROOT) {
    die('refusing to scaffold into the Chiron package itself. Run this from your target repo.');
  }

  console.log(`\n  Chiron → ${adapter.label}\n`);

  const results = [
    // The model-agnostic rubric library the commands read.
    ...copyDir(join(PKG_ROOT, 'prompts'), join(CWD, 'prompts'), { force }),
    // The per-assistant slash-command wrappers (body shared; dialect adapted).
    ...copyDir(join(PKG_ROOT, '.claude/commands'), join(CWD, adapter.commandsDir), {
      force,
      transform: adapter.transformCommand,
    }),
    // The deterministic extractor /ingest runs.
    copyFile(join(PKG_ROOT, 'bin/extract-trail.mjs'), join(CWD, 'bin/extract-trail.mjs'), {
      force,
    }),
  ];

  for (const r of results) {
    const tag = r.status === 'written' ? '+' : '·';
    console.log(`  ${tag} ${relative(CWD, r.path)}  ${r.status === 'written' ? '' : r.status}`);
  }

  const wrote = results.filter((r) => r.status === 'written').length;
  console.log(
    `\n  ${wrote} file(s) installed. Data + profile live globally in ~/.chiron/ (local-only).`
  );
  console.log(`
  Next:
    1. /ingest            build your Practice Trail from local transcripts + git
    2. /comprehension /craft /reasoning /fundamentals /workflow   run the specialists
    3. /calibrate         resolve open questions in chat (persists to ~/.chiron/feedback.jsonl)
    4. /synthesize        roll it into your Developer Profile
    5. /roadmap [topic]    get a tailored ~2h learning roadmap
`);
}

function help() {
  console.log(`
  chiron — a local-only coding mentor. Your work is the curriculum.

  Usage:
    npx @isonimus/chiron init [--assistant claude|cursor] [--force]

  Commands:
    init      Scaffold Chiron's prompts + command wrappers + extractor into this repo.
    help      Show this message.

  Options:
    --assistant <name>   Target assistant adapter: claude | cursor (default: claude).
    --force              Overwrite files that already exist.

  Everything runs locally against your own AI-assistant transcripts and git
  history. Nothing leaves your machine.
`);
}

switch (cmd) {
  case 'init':
    init();
    break;
  case 'help':
  default:
    help();
    break;
}
