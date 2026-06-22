# @isonimus/chiron

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Local-only](https://img.shields.io/badge/data-local--only-brightgreen.svg)](./SECURITY.md)
[![Zero runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-brightgreen.svg)](./package.json)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](./package.json)

**A local-only coding mentor. Your work is the curriculum.**

Chiron reads your own AI-assistant transcripts and git history, finds where your craft
is **Strong / Solid / Growing**, and hands you evidence-cited **~2-hour learning
roadmaps** built from your real work. Where a code reviewer assesses an _artifact_,
Chiron assesses the _coder_ — developmentally, strengths-first, and entirely on your
own machine.

> Named for the centaur who mentored Achilles and Asclepius: a teacher who meets each
> student where they are.

---

## Why

You already generate a rich record of how you think — every prompt, correction,
push-back, and verification step in your AI sessions, plus every commit. That record is
the best available picture of your craft, and normally it evaporates. Chiron mines it
into an honest developmental profile and a concrete next step, without the parts that
make "coder assessment" feel like surveillance:

- **It coaches, it doesn't audit.** Every claim cites evidence and is tagged
  `[observed]` or `[inferred]`; competence is a _level_ (Strong / Solid / Growing),
  never a score or "weak/bad"; assessments lead with strengths; counter-evidence is
  mandatory; low-confidence reads are phrased as **questions you answer**, not verdicts.
- **It's local-only.** Nothing leaves your machine. There is no team or manager mode —
  that's a product principle, not a setting. (See [SECURITY.md](SECURITY.md), ADR-004.)
- **Facts are separate from judgement.** A deterministic extractor parses your
  transcripts + git into an evidence-linked _Practice Trail_; the assessment rubrics
  only ever read that trail, never your raw chat logs.

---

## Install

Scaffold Chiron into any repo you work in:

```bash
npx @isonimus/chiron init                    # Claude Code (default)
npx @isonimus/chiron init --assistant cursor # Cursor (.cursor/commands/)
```

This installs the prompt library, the slash-command wrappers (`.claude/commands/` for
Claude Code, `.cursor/commands/` for Cursor), and the deterministic extractor. Your data
and profile accumulate in a **global** store at `~/.chiron/` — so the picture gets richer
the more projects you use it from, not reset per repo.

Requires Node ≥ 20 and an assistant that supports slash commands (Claude Code or Cursor).

---

## How it works

```
your transcripts + git ──▶  extract-trail.mjs  ──▶  ~/.chiron/trail/   (facts, no judgement)
                                                          │
                            specialist rubrics  ◀──────────┘
                          (comprehension, craft, reasoning,
                           fundamentals, workflow)
                                   │
                  ~/.chiron/profile/*  ──▶  /calibrate  ──▶  /synthesize
                                                                  │
                                                    Developer Profile
                                                                  │
                                                            /roadmap
                                                                  ▼
                                                    a tailored ~2h plan
                                                                  │
                                          (a few weeks later)  /followup
                                                                  ▼
                                             did the trail signal move? ──┐
                                                                  ▲       │
                                                                  └───────┘
```

1. **Ingest.** The extractor sweeps `~/.claude/projects/**`, isolates your _genuine_
   prompts (filtering out injected blocks, compact summaries, and skill expansions),
   tags conservative mechanical signals, computes git stats per project, and writes an
   evidence-linked Practice Trail. It makes **no** judgements.
2. **Assess.** Five specialist rubrics read the trail and produce strengths-first,
   evidence-cited reads — each dimension a _level_ with a confidence and a quote.
3. **Calibrate.** Low-confidence inferences become questions you answer in chat; your
   answers persist to `~/.chiron/feedback.jsonl` and update findings in _both_
   directions (one real run upgraded an under-rated finding and withdrew an
   unsupportable one).
4. **Synthesize.** Findings roll into one Developer Profile — the cross-cutting patterns
   ("one trait, two faces"), the convergent strengths, and the top ≤3 growth levers.
5. **Roadmap.** Pick a lever (or take the #1) and get a single time-boxed
   `[read]/[do]/[reflect]` plan that acts on your _own_ repos, with a just-in-time hook
   and a spaced-repetition check-back date.

---

## Commands

| Command                     | What it does                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `/ingest [window\|project]` | Build the Practice Trail from local transcripts + git. Facts only.                    |
| `/trail`                    | Show the current Practice Trail summary.                                              |
| `/comprehension`            | Specialist: do you understand what you ask for, and scrutinise what comes back?       |
| `/craft`                    | Specialist: consistency, documentation, commit hygiene, testing-as-value.             |
| `/reasoning`                | Specialist: decomposition, hypothesis-driven debugging, tradeoffs.                    |
| `/fundamentals`             | Specialist: data modelling, complexity, design, idioms, tool-fit.                     |
| `/workflow`                 | Specialist: planning rhythm, iteration, tooling, cost, verification cadence.          |
| `/calibrate`                | Resolve open questions in chat; capture self-rating. Persists to `feedback.jsonl`.    |
| `/contest`                  | Correct a finding you disagree with; feeds back into future runs.                     |
| `/synthesize`               | Roll the specialists into one Developer Profile.                                      |
| `/roadmap [topic]`          | Generate a tailored ~2h roadmap (defaults to your #1 growth lever).                   |
| `/followup [topic]`         | Check back on an issued roadmap: re-measure its success signal, log whether it moved. |

A typical first session: `/ingest` → run the specialists → `/calibrate` → `/synthesize`
→ `/roadmap`. A few weeks later, `/followup` closes the loop.

---

## What lives where

```
~/.chiron/                      # global, local-only store
├── trail/                      # the Practice Trail (facts)
│   ├── index.json
│   ├── evidence.json           # curated pack specialists read by default (ADR-009)
│   ├── trail-summary.md
│   └── raw/*.json
├── imports/<project>/*.jsonl   # optional: feed other assistants via the generic schema
├── profile/                    # specialist reports + Developer Profile
├── feedback.jsonl              # your calibration answers (read by every rubric)
├── roadmaps/                   # generated ~2h plans
├── followups.jsonl             # check-back outcomes (did the signal move?)
└── followups/                  # dated follow-up reports
```

The package itself ships the prompts, the command wrappers, and the extractor. The
prompts are model-agnostic markdown — the actual core of the system.

### Other assistants

The extractor reads through a small registry of **source adapters**. `claude-code` is
built in. To bring in transcripts from any other tool (Cursor, aider, Codex, Continue…),
export them to the **generic schema** — one JSON object per line under
`~/.chiron/imports/<project>/<anything>.jsonl`:

```json
{"role":"user","text":"let's plan the auth flow first","ts":"2026-06-01T10:00:00Z","cwd":"/home/me/repo"}
{"role":"assistant","text":"…"}
```

Only `user`/`human` lines count as your prompts — Chiron never guesses authorship from an
unlabelled line. Everything downstream (signals, evidence pack, specialists) is identical.

---

## License

MIT © [Isonimus](https://github.com/isonimus)
