#!/usr/bin/env node
//
// Chiron — Practice Trail extractor
//
// Deterministically sweeps local AI-assistant transcripts + git history and
// emits a structured, evidence-linked "Practice Trail" to the GLOBAL Chiron
// store (~/.chiron/). This is the data layer the specialist rubrics read.
//
// Design principles:
//   - Mechanical only. This file extracts and tags signals; it makes NO
//     judgements about the developer. All assessment happens later, in the
//     markdown rubrics, where every claim must cite trail evidence.
//   - Global, cross-project. The subject is the developer, not a repo, so the
//     store accumulates across every project. Each observation is tagged with
//     its source project so context-dependent skill stays visible.
//   - Local only. Nothing leaves the machine.
//
// Usage:
//   node bin/extract-trail.mjs                 # sweep every available source
//   node bin/extract-trail.mjs --since 90d     # only sessions in the last 90 days
//   node bin/extract-trail.mjs --project <slug-substring>
//   node bin/extract-trail.mjs --home /custom/.claude/projects   # override Claude Code root
//   node bin/extract-trail.mjs --source claude-code             # limit to one source
//
// Sources (transcript adapters) — see the SOURCES registry below:
//   - claude-code     ~/.claude/projects/<slug>/*.jsonl  (verified)
//   - generic-jsonl   ~/.chiron/imports/<project>/*.jsonl, one JSON object per line:
//                     {"role":"user"|"assistant","text":"…","ts":"<ISO>","cwd":"<repo>"}
//                     A neutral schema so ANY assistant (Cursor, aider, Codex, Continue…)
//                     can feed Chiron by exporting to it — no vendor-format guessing, which
//                     keeps authorship attribution exact (ADR-006). Same output schema.
//
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { execFileSync } from 'child_process';

// ---------------------------------------------------------------------------
// Config / args
// ---------------------------------------------------------------------------

const HOME = homedir();
const args = process.argv.slice(2);
function flag(name) {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? true) : null;
}

const STORE = join(HOME, '.chiron');
const TRAIL_DIR = join(STORE, 'trail');
const RAW_DIR = join(TRAIL_DIR, 'raw');
const CLAUDE_HOME_OVERRIDE = flag('--home'); // legacy: override the Claude Code transcripts root
const SELECTED_SOURCE = flag('--source'); // limit the sweep to one source id (e.g. claude-code)
const PROJECT_FILTER = flag('--project');
const SINCE_MS = parseSince(flag('--since'));

function parseSince(s) {
  if (!s || s === true) return null;
  const m = /^(\d+)([dwmy])$/.exec(s);
  if (!m) return null;
  const n = +m[1];
  const day = 86400000;
  const mult = { d: day, w: 7 * day, m: 30 * day, y: 365 * day }[m[2]];
  return Date.now() - n * mult;
}

// ---------------------------------------------------------------------------
// Prompt classification — MECHANICAL signal flags only (no judgement)
// ---------------------------------------------------------------------------

// Individual content blocks injected by the harness, not typed by the human.
// Applied per-block so a real prompt that follows an auto-attached block
// (e.g. <ide_opened_file>) is still kept.
const INJECTED_BLOCK =
  /^\s*<(ide_|ide-|command-|local-command|system-reminder|task-notification|user-prompt-submit)/i;

// Cheap, falsifiable boolean tags. These are starting points for the
// specialist rubrics, NOT conclusions. Each is intentionally conservative.
const TAGS = {
  interrupt: (t) => /\[request interrupted by user\]/i.test(t),
  slash: (t) => /^\//.test(t.trim()),
  question: (t) => /\?\s*$/.test(t.trim()),
  planning: (t) => /\b(plan|spec|approach|design first|let'?s think|before (we|you))\b/i.test(t),
  cost_aware: (t) =>
    /\b(too hard|worth (it|the)|the effort|overkill|simpler|simplest|trade[- ]?off|cheaper)\b/i.test(
      t
    ),
  testing: (t) => /\b(test|tests|spec|coverage|tdd|unit test|e2e)\b/i.test(t),
  verifying: (t) =>
    /\b(did it|does it|are you sure|double[- ]?check|verify|confirm|prove|actually work)\b/i.test(
      t
    ),
  delegating: (t) =>
    /\b(just (make|do|fix|get)|whatever works|i don'?t care how|figure it out|make it work)\b/i.test(
      t
    ),
  uncertainty: (t) => /\b(i think|maybe|not sure|i guess|probably|is this right|am i)\b/i.test(t),
  push_back: (t) =>
    /\b(no,|not (quite|there|right)|that'?s (wrong|not)|still (not|wrong)|closer but|revert|undo)\b/i.test(
      t
    ),
};

function tagPrompt(text) {
  const tags = [];
  for (const [name, fn] of Object.entries(TAGS)) if (fn(text)) tags.push(name);
  return tags;
}

// ---------------------------------------------------------------------------
// Evidence pack — the curated middle tier between index.json (compact signals)
// and raw/*.json (the full corpus). Specialist rubrics read THIS by default so
// the 5-way fan-out stops re-ingesting every prompt verbatim (see ADR-009).
//
// Policy (mechanical, falsifiable — still no judgement about the developer):
//   - A prompt is "evidence" iff it carries >=1 HIGH-SIGNAL tag → kept in full
//     text, because that is the text a verdict would quote and its tone matters.
//   - "question"/"slash" are AMBIENT tags: a prompt carrying only those is
//     counted, not quoted (low signal, high volume — "question" alone is the
//     bulk of the corpus). Its count stays visible via tagHistogram.
//   - Untagged prompts are counted only.
// Nothing is lost: the complete corpus remains in trail/raw/*.json as the
// fallback for /contest, deep dives, or the sequence/context a quote omits.
const AMBIENT_TAGS = new Set(['question', 'slash']);
const HIGH_SIGNAL_TAGS = Object.keys(TAGS).filter((t) => !AMBIENT_TAGS.has(t));
const HIGH_SIGNAL_SET = new Set(HIGH_SIGNAL_TAGS);

function isHighSignal(tags) {
  return tags.some((t) => HIGH_SIGNAL_SET.has(t));
}

function buildEvidence(sessions) {
  const evidence = [];
  let ambientOnly = 0,
    untagged = 0;
  for (const s of sessions) {
    for (const p of s.prompts) {
      if (isHighSignal(p.tags)) {
        evidence.push({
          session: s.sessionId || (s.file ? s.file.split('/').slice(-1)[0] : null),
          ts: p.ts,
          words: p.words,
          tags: p.tags,
          text: p.text, // full text: tone is the evidence
        });
      } else if (p.tags.length) {
        ambientOnly++;
      } else {
        untagged++;
      }
    }
  }
  return {
    evidence,
    counts: {
      total: evidence.length + ambientOnly + untagged,
      evidence: evidence.length,
      ambientOnly,
      untagged,
    },
  };
}

// ---------------------------------------------------------------------------
// Transcript parsing
// ---------------------------------------------------------------------------

function* readJsonl(file) {
  const data = readFileSync(file, 'utf8');
  for (const line of data.split('\n')) {
    if (!line.trim()) continue;
    try {
      yield JSON.parse(line);
    } catch {
      /* skip malformed */
    }
  }
}

function humanText(entry) {
  // Returns the genuine human-typed text of a `user` entry, or null.
  if (entry.type !== 'user') return null;
  // Authoritative harness flags: compact summaries, slash-command expansions,
  // task notifications, and other synthetic turns.
  if (entry.isMeta || entry.isCompactSummary) return null;
  const c = entry.message?.content;
  const blocks = Array.isArray(c) ? c : typeof c === 'string' ? [{ type: 'text', text: c }] : [];
  if (blocks.some((b) => b && b.type === 'tool_result')) return null; // tool output, not human
  const text = blocks
    .filter((b) => b && b.type === 'text' && !INJECTED_BLOCK.test(b.text))
    .map((b) => b.text)
    .join('\n')
    .trim();
  if (!text) return null;
  return text;
}

function parseClaudeSession(file) {
  const prompts = [];
  let cwd = null,
    branch = null,
    sessionId = null;
  let first = null,
    last = null,
    assistantTurns = 0;

  for (const e of readJsonl(file)) {
    if (e.cwd) cwd = e.cwd;
    if (e.gitBranch) branch = e.gitBranch;
    if (e.sessionId) sessionId = e.sessionId;
    if (e.type === 'assistant') assistantTurns++;
    const ts = e.timestamp ? Date.parse(e.timestamp) : null;
    if (ts) {
      first = first == null ? ts : Math.min(first, ts);
      last = last == null ? ts : Math.max(last, ts);
    }

    const text = humanText(e);
    if (text != null) {
      prompts.push({
        ts: e.timestamp || null,
        words: text.split(/\s+/).filter(Boolean).length,
        tags: tagPrompt(text),
        text, // full text kept; store is local-only
      });
    }
  }

  return {
    file,
    sessionId,
    cwd,
    branch,
    started: first ? new Date(first).toISOString() : null,
    ended: last ? new Date(last).toISOString() : null,
    durationMin: first && last ? Math.round((last - first) / 60000) : null,
    assistantTurns,
    promptCount: prompts.length,
    prompts,
  };
}

// Generic JSONL adapter — a neutral, user-controlled schema (see header). One JSON
// object per line; only lines explicitly roled `user`/`human` count as the developer's
// prompts. We never *infer* authorship from an unlabelled line — that keeps attribution
// exact for any vendor that exports into this shape (ADR-006).
function parseGenericSession(file) {
  const prompts = [];
  let cwd = null,
    sessionId = null,
    first = null,
    last = null,
    assistantTurns = 0;

  for (const e of readJsonl(file)) {
    if (e.cwd) cwd = e.cwd;
    if (e.session || e.sessionId) sessionId = e.session || e.sessionId;
    const role = String(e.role || e.type || '').toLowerCase();
    if (role === 'assistant') assistantTurns++;
    const ts = e.ts || e.timestamp || null;
    const ms = ts ? Date.parse(ts) : null;
    if (ms) {
      first = first == null ? ms : Math.min(first, ms);
      last = last == null ? ms : Math.max(last, ms);
    }
    if (role === 'user' || role === 'human') {
      const raw =
        typeof e.text === 'string' ? e.text : typeof e.content === 'string' ? e.content : '';
      const text = raw.trim();
      if (text) {
        prompts.push({
          ts,
          words: text.split(/\s+/).filter(Boolean).length,
          tags: tagPrompt(text),
          text,
        });
      }
    }
  }

  return {
    file,
    sessionId,
    cwd,
    branch: null,
    started: first ? new Date(first).toISOString() : null,
    ended: last ? new Date(last).toISOString() : null,
    durationMin: first && last ? Math.round((last - first) / 60000) : null,
    assistantTurns,
    promptCount: prompts.length,
    prompts,
  };
}

// ---------------------------------------------------------------------------
// Source adapters — each turns a vendor's local transcripts into the SAME shape
// (sessions of { ts, words, tags, text } prompts). Discovery is multi-source and
// multi-root; every observation is stamped with its `source` for provenance
// (ADR-001). Adding an assistant = adding one entry here; nothing downstream changes.
// ---------------------------------------------------------------------------

function jsonlFiles(dir) {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl'))
    .map((f) => join(dir, f))
    .filter((f) => !SINCE_MS || statSync(f).mtimeMs >= SINCE_MS);
}

function subdirProjects(root, parse) {
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => ({ slug: d.name, files: jsonlFiles(join(root, d.name)), parse }));
}

const SOURCES = [
  {
    id: 'claude-code',
    label: 'Claude Code',
    roots: [CLAUDE_HOME_OVERRIDE || join(HOME, '.claude', 'projects')],
    listProjects: (root) => subdirProjects(root, parseClaudeSession),
  },
  {
    id: 'generic-jsonl',
    label: 'Generic JSONL import',
    roots: [join(STORE, 'imports')],
    listProjects: (root) => subdirProjects(root, parseGenericSession),
  },
];

// ---------------------------------------------------------------------------
// Git signals (mechanical, per project cwd)
// ---------------------------------------------------------------------------

function git(cwd, gitArgs) {
  try {
    return execFileSync('git', ['-C', cwd, ...gitArgs], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 15000,
    });
  } catch {
    return null;
  }
}

function gitSignals(cwd) {
  if (!cwd || !existsSync(cwd) || !git(cwd, ['rev-parse', '--is-inside-work-tree'])) return null;
  const email = (git(cwd, ['config', 'user.email']) || '').trim();
  const range = SINCE_MS ? [`--since=${new Date(SINCE_MS).toISOString()}`] : [];
  const author = email ? [`--author=${email}`] : [];

  const log = git(cwd, [
    'log',
    ...author,
    ...range,
    '--no-merges',
    '--pretty=format:%H\t%s',
    '--numstat',
  ]);
  if (log == null) return { email, commits: 0 };

  let commits = 0,
    reverts = 0,
    fixups = 0,
    withTests = 0,
    ins = 0,
    del = 0,
    msgLen = 0;
  let curHasTest = false,
    started = false;
  const finish = () => {
    if (started && curHasTest) withTests++;
  };

  for (const line of log.split('\n')) {
    if (line.includes('\t') && /^[0-9a-f]{40}\t/.test(line)) {
      finish();
      const subject = line.split('\t')[1] || '';
      commits++;
      started = true;
      curHasTest = false;
      msgLen += subject.length;
      if (/^revert\b/i.test(subject)) reverts++;
      if (/\b(fixup|wip|oops|typo|forgot)\b/i.test(subject)) fixups++;
    } else if (/^\d+\t\d+\t/.test(line) || /^-\t-\t/.test(line)) {
      const [a, b, path = ''] = line.split('\t');
      if (a !== '-') ins += +a;
      if (b !== '-') del += +b;
      if (/(test|spec|__tests__|\.test\.|\.spec\.)/i.test(path)) curHasTest = true;
    }
  }
  finish();

  return {
    email,
    commits,
    reverts,
    fixups,
    commitsTouchingTests: withTests,
    testCommitRatio: commits ? +(withTests / commits).toFixed(2) : 0,
    avgInsertions: commits ? Math.round(ins / commits) : 0,
    avgDeletions: commits ? Math.round(del / commits) : 0,
    avgMsgLen: commits ? Math.round(msgLen / commits) : 0,
  };
}

// ---------------------------------------------------------------------------
// Sweep
// ---------------------------------------------------------------------------

function tagHistogram(sessions) {
  const h = {};
  for (const s of sessions)
    for (const p of s.prompts) for (const t of p.tags) h[t] = (h[t] || 0) + 1;
  return h;
}

function main() {
  const activeSources = SELECTED_SOURCE ? SOURCES.filter((s) => s.id === SELECTED_SOURCE) : SOURCES;
  if (activeSources.length === 0) {
    console.error(
      `Unknown --source "${SELECTED_SOURCE}". Known: ${SOURCES.map((s) => s.id).join(', ')}`
    );
    process.exit(1);
  }
  mkdirSync(RAW_DIR, { recursive: true });

  const sourceCounts = {};
  let rootsSeen = 0;

  const index = { generatedAt: new Date().toISOString(), store: STORE, projects: [] };
  const evidencePack = {
    generatedAt: index.generatedAt,
    store: STORE,
    legend: {
      description:
        'Curated evidence pack: per-project mechanical signals + every prompt carrying a ' +
        'high-signal tag, in full text. Ambient prompts (question/slash-only) and untagged ' +
        'prompts are counted, not quoted. This is the DEFAULT specialist read (see ADR-009). ' +
        'The complete corpus stays in trail/raw/*.json — read it for /contest, deep dives, or ' +
        'the sequence/context a quote omits. Tags are conservative flags, not conclusions.',
      highSignalTags: HIGH_SIGNAL_TAGS,
      ambientTags: [...AMBIENT_TAGS],
    },
    projects: [],
  };

  for (const source of activeSources) {
    for (const root of source.roots) {
      if (!root || !existsSync(root)) continue;
      rootsSeen++;

      const projects = source
        .listProjects(root)
        .filter((p) => !PROJECT_FILTER || p.slug.includes(PROJECT_FILTER));

      for (const { slug, files, parse } of projects) {
        if (!files.length) continue;

        const sessions = files.map(parse).filter((s) => s.promptCount > 0);
        if (sessions.length === 0) continue;

        const cwd = sessions.map((s) => s.cwd).find(Boolean) || null;
        const totalPrompts = sessions.reduce((n, s) => n + s.promptCount, 0);
        const totalWords = sessions.reduce(
          (n, s) => n + s.prompts.reduce((m, p) => m + p.words, 0),
          0
        );

        const project = {
          slug,
          source: source.id,
          cwd,
          sessions: sessions.length,
          prompts: totalPrompts,
          avgPromptWords: totalPrompts ? Math.round(totalWords / totalPrompts) : 0,
          tagHistogram: tagHistogram(sessions),
          git: gitSignals(cwd),
          firstSeen:
            sessions
              .map((s) => s.started)
              .filter(Boolean)
              .sort()[0] || null,
          lastSeen:
            sessions
              .map((s) => s.ended)
              .filter(Boolean)
              .sort()
              .slice(-1)[0] || null,
        };

        // Claude Code keeps its bare slug for back-compat; other sources are
        // namespaced so identically-named projects across sources never collide.
        const rawName = source.id === 'claude-code' ? `${slug}.json` : `${source.id}__${slug}.json`;
        writeFileSync(join(RAW_DIR, rawName), JSON.stringify({ project, sessions }, null, 2));
        index.projects.push(project);

        const ev = buildEvidence(sessions);
        evidencePack.projects.push({ ...project, counts: ev.counts, evidence: ev.evidence });
        sourceCounts[source.id] = (sourceCounts[source.id] || 0) + 1;
        console.error(
          `✔ [${source.id}] ${slug}  ${sessions.length} sessions, ${totalPrompts} prompts (${ev.counts.evidence} evidence)`
        );
      }
    }
  }

  if (rootsSeen === 0) {
    const looked = activeSources
      .flatMap((s) => s.roots)
      .filter(Boolean)
      .join(', ');
    console.error(`No transcript sources found. Looked in: ${looked}`);
    process.exit(1);
  }

  // Global rollup
  index.totals = {
    projects: index.projects.length,
    sessions: index.projects.reduce((n, p) => n + p.sessions, 0),
    prompts: index.projects.reduce((n, p) => n + p.prompts, 0),
    sources: sourceCounts,
    tagHistogram: index.projects.reduce((h, p) => {
      for (const [k, v] of Object.entries(p.tagHistogram)) h[k] = (h[k] || 0) + v;
      return h;
    }, {}),
  };

  evidencePack.totals = {
    projects: evidencePack.projects.length,
    tagHistogram: index.totals.tagHistogram,
    ...evidencePack.projects.reduce(
      (acc, p) => {
        acc.prompts += p.counts.total;
        acc.evidence += p.counts.evidence;
        acc.ambientOnly += p.counts.ambientOnly;
        acc.untagged += p.counts.untagged;
        return acc;
      },
      { prompts: 0, evidence: 0, ambientOnly: 0, untagged: 0 }
    ),
  };

  writeFileSync(join(TRAIL_DIR, 'index.json'), JSON.stringify(index, null, 2));
  writeFileSync(join(TRAIL_DIR, 'evidence.json'), JSON.stringify(evidencePack, null, 2));
  writeFileSync(join(TRAIL_DIR, 'trail-summary.md'), renderSummary(index));
  const sourceLine =
    Object.entries(sourceCounts)
      .map(([id, n]) => `${id} ${n}`)
      .join(', ') || '(none)';
  console.error(`\nStore: ${TRAIL_DIR}`);
  console.error(
    `Projects: ${index.totals.projects}  Sessions: ${index.totals.sessions}  Prompts: ${index.totals.prompts}  Sources: ${sourceLine}`
  );
  console.error(
    `Evidence pack: ${evidencePack.totals.evidence} quoted / ${evidencePack.totals.prompts} prompts (${evidencePack.totals.ambientOnly} ambient, ${evidencePack.totals.untagged} untagged)`
  );
}

function renderSummary(index) {
  const t = index.totals;
  const tagLine = Object.entries(t.tagHistogram)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');
  const multiSource = Object.keys(t.sources || {}).length > 1;
  const rows = index.projects
    .sort((a, b) => (b.lastSeen || '').localeCompare(a.lastSeen || ''))
    .map((p) => {
      const g = p.git;
      const gitCol =
        g && g.commits
          ? `${g.commits} commits, tests ${Math.round(g.testCommitRatio * 100)}%, ${g.reverts} reverts`
          : '—';
      const label = p.cwd ? p.cwd.split('/').slice(-1)[0] : p.slug;
      const name = multiSource ? `${label} _(${p.source})_` : label;
      return `| ${name} | ${p.sessions} | ${p.prompts} | ${p.avgPromptWords} | ${gitCol} |`;
    })
    .join('\n');

  return `# Chiron Practice Trail — Summary

Generated: ${index.generatedAt}
Store: \`${index.store}\` (global, local-only)

## Totals
- Projects: ${t.projects}
- Sessions: ${t.sessions}
- Genuine human prompts: ${t.prompts}
- Sources: ${
    Object.entries(t.sources || {})
      .map(([id, n]) => `${id} (${n})`)
      .join(', ') || '(none)'
  }

## Mechanical signal tags (counts across all prompts)
> Tags are conservative, falsifiable flags — starting points for assessment, **not** conclusions.

${tagLine || '(none)'}

## Per project
| Project | Sessions | Prompts | Avg words/prompt | Git (authored) |
|---|---|---|---|---|
${rows}

---
**Specialists read \`trail/evidence.json\`** — per-project signals + the high-signal-tagged
prompts in full text (the curated default; see ADR-009). Full corpus with every prompt:
\`trail/raw/*.json\` (fallback for \`/contest\`, deep dives, and sequence/context).
`;
}

main();
