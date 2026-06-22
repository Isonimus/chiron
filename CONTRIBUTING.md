# Contributing to Chiron

Thank you for your interest in contributing! This document covers everything you need to get started.

## What Chiron is

Chiron is a **local-only coding mentor**: a deterministic Node extractor plus a library
of model-agnostic markdown rubrics. There is no compiled artifact — the prompts _are_
the product. The extractor mechanically parses transcripts + git and emits an
evidence-linked Practice Trail; the rubrics assess downstream and never touch raw
`.jsonl`. Read `ADR.md` before contributing — it captures the decisions that shape
everything here.

## Development setup

Node.js ≥ 20 is required. There is no build step.

```bash
git clone https://github.com/Isonimus/chiron.git
cd chiron
npm install            # installs prettier (the only dev dependency)
node bin/extract-trail.mjs --help   # smoke-test the extractor
```

## Workflow

```bash
npm run ingest         # run the extractor against your local transcripts
npm run lint           # prettier --check on md/mjs/json
npm run format         # prettier --write
```

## The two layers — keep them separate

This is the one rule that matters most (ADR-002):

- **`bin/extract-trail.mjs` extracts and tags. It makes no judgements.** Signal tags
  must be conservative and falsifiable — a flag, never a conclusion. If you find
  yourself encoding an opinion about the developer in the extractor, it belongs in a
  rubric instead.
- **`prompts/*.md` judge, and only from the trail.** Every claim must cite trail
  evidence, tag it `[observed]` / `[inferred]`, carry confidence, surface
  counter-evidence, and use Strong / Solid / Growing — never numbers or "weak/bad".
  Low-confidence inferences are phrased as questions for `/calibrate`. (ADR-003.)

## Adding a specialist

1. Add `prompts/<name>.md` following the shape of the existing specialists
   (Strengths-first → by-dimension → context-dependence → open questions → what would
   move the needle).
2. Add a thin wrapper `.claude/commands/<name>.md` that reads the prompt and saves to
   `~/.chiron/profile/<name>_<date>.md`.
3. Make sure `prompts/synthesize.md` will pick it up (it globs the profile dir).

## Adding an assistant adapter

Add an entry to `ADAPTERS` in `bin/chiron.mjs` mapping the assistant to its command
directory. Keep the prompts model-agnostic; only the thin wrappers are assistant-specific.

## Submitting a pull request

1. Fork and create a branch from `main`.
2. Make your changes.
3. Run `npm run lint` locally.
4. Open a PR against `main` with a clear description of what changed and why.

## Reporting bugs

Open a GitHub issue. Include: Node version, the command you ran, and observed vs
expected behaviour. **Never paste raw transcript content or your Practice Trail into an
issue** — it's your private data. Redact to the minimum needed to reproduce.

## Security & privacy

Chiron is local-only and transmits nothing. If you find a way it could leak data off the
machine, treat it as a security issue: **do not open a public issue** — email
[ikerlaforga@gmail.com](mailto:ikerlaforga@gmail.com). See [SECURITY.md](SECURITY.md).

## License

By contributing you agree that your work will be released under the [MIT License](LICENSE).
