# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **`bin/chiron.mjs` scaffolder.** `npx @isonimus/chiron init` installs the prompt
  library, the per-assistant command wrappers, and the extractor into a target repo.
  Adapter map (`ADAPTERS`) ships **Claude Code** (`.claude/commands/`) and **Cursor**
  (`npx … init --assistant cursor` → `.cursor/commands/`). The wrapper bodies are shared
  (one source of truth); a per-adapter `transformCommand` adjusts dialect — Cursor gets a
  one-line argument-convention note, Claude output is byte-identical.
- **Full specialist fan-out.** Five assessment rubrics now ship: **comprehension**,
  **craft**, **reasoning**, **fundamentals**, **workflow**. The fundamentals specialist
  carries an explicit false-negative guardrail (defaults to "not assessable from trail"
  rather than inferring weakness from silence); the workflow specialist defers quality
  judgements to comprehension/craft so synthesis can dedupe.
- **Roadmap generator** (`prompts/roadmap.md`, `/roadmap [topic]`). Turns one growth
  lever into a single time-boxed ~2h `[read]/[do]/[reflect]` plan on the developer's own
  repos, with a just-in-time hook and a spaced-repetition follow-up date. Defaults to the
  #1 ranked lever from the latest Developer Profile.
- **Evidence pack — token efficiency** (ADR-009). The extractor emits a curated middle
  tier, `~/.chiron/trail/evidence.json`: per-project mechanical signals + every
  high-signal-tagged prompt in full text + counts of the ambient (`question`/`slash`) and
  untagged remainder. All five specialist rubrics now read it by default instead of
  re-ingesting the full corpus — a **measured 5.0× shrink** of each specialist's trail
  read (127K → 25.7K tokens; fan-out ~639K → ~128K). `raw/*.json` stays the complete
  fallback for `/contest`, deep dives, and debugging-sequence reconstruction.
- **Extractor breadth — source adapters** (ADR-010). Transcript discovery now runs through
  a `SOURCES` registry: multi-source / multi-root, with a `source` provenance stamp on every
  project and a `--source <id>` flag. Ships `claude-code` (verified) and `generic-jsonl` — a
  neutral `{"role","text","ts","cwd"}`-per-line schema under `~/.chiron/imports/` that lets
  any assistant feed Chiron without vendor-format guessing (exact attribution, ADR-006).
  Adding an assistant is one registry entry; the output schema is unchanged.
- **Terse specialist outputs + synthesize-as-sole-prose-author** (ADR-009 m.2/3). The
  five specialist rubrics now emit a tight structured schema (levels + tagged evidence
  quotes + confidence + questions, no narrative), each carrying a constant
  verbosity-steering footer; `/synthesize` is the single place the warm coach-voice
  profile is written. The profile, roadmap, and followup rubrics deliberately keep their
  full voice — compress the middle, keep the edges rich.
- **Follow-up loop** (`prompts/followup.md`, `/followup [topic]`). Closes the spaced-
  repetition loop a roadmap opens: re-runs the extractor, re-measures the roadmap's
  trail-observable success signal from `index.json`, and checks **opportunity** (new
  commits / `lastSeen` in the named repo) before judging — so a flat signal in an
  untouched repo reads as _no-opportunity-yet_, not failed effort. Outcomes persist to
  `~/.chiron/followups.jsonl` + a dated report. No-arg checks only due roadmaps; an arg
  force-checks one.
- **Distribution & repo polish.** `package.json` (bin + files allowlist), `LICENSE`
  (MIT), `README`, `CONTRIBUTING`, `CODE_OF_CONDUCT`, `SECURITY` (privacy model),
  and editor/format config, following common open-source repo conventions.

### Notes

- This is pre-release (`0.x`). The prompt rubrics are the product surface and may change
  shape as more real trails are assessed. The deterministic extractor's output schema is
  the stable contract the rubrics depend on.
