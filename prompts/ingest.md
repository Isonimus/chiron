# Ingestion Prompt — Build the Practice Trail

You are building the **Practice Trail**: the shared, evidence-linked factual base
that every Chiron specialist reads. This phase makes **no judgements** about the
developer's craft. You extract, organise, and attribute signal. Assessment happens
later, in the specialist rubrics — and every claim they make must trace back to an
observation you record here.

Chiron's subject is a **person, not a repo**. The store is global
(`~/.chiron/`) and accumulates across every project the developer works in. Your
job is to surface what the trail shows about how this developer _works_ — how they
think, ask, decide, and verify — tagged by project so context-dependent patterns
stay visible.

## Step 1 — Run the extractor

Run the deterministic extractor (it parses transcripts + git history; do not try to
parse `.jsonl` by hand):

```
node bin/extract-trail.mjs            # full sweep
node bin/extract-trail.mjs --since 90d   # recent window only
```

It writes to the global store:

- `~/.chiron/trail/index.json` — manifest + global rollup
- `~/.chiron/trail/trail-summary.md` — human-readable digest
- `~/.chiron/trail/raw/<project>.json` — per-project sessions with full prompt
  text, timestamps, and mechanical tags

## Step 2 — Read the trail

Read `trail-summary.md` first for the shape, then read the `raw/*.json` files. The
raw files are the evidence. Each prompt carries: `ts`, `words`, `tags`, `text`.

**Mechanical tags** are conservative, falsifiable flags set by code — treat them as
_starting points to investigate_, never as conclusions. The tags are:
`interrupt, slash, question, planning, cost_aware, testing, verifying, delegating,
uncertainty, push_back`.

## Step 3 — Extract observations

Read the actual prompt text (not just the tags). For each notable pattern, record an
observation in the format below. Quote the developer's own words — their phrasing is
the primary signal of how they reason.

```
OBS-<n>
  what:       <one-line factual description of the pattern>
  type:       [observed] | [inferred]
  confidence: high | medium | low      (inferred only)
  projects:   <project(s) where it appears>
  recurring:  yes (n projects) | single instance
  evidence:
    - <project> <ISO date>: "<exact quote, trimmed>"
    - <project> <ISO date>: "<exact quote, trimmed>"
```

Rules:

- `[observed]` = directly visible in the trail (a quote, a git stat). `[inferred]`
  = a pattern you deduce; it MUST carry a confidence level and cite the observations
  it rests on.
- **Recurrence across projects is the strongest signal.** A pattern in one session
  is an anecdote; the same shape in three projects is a finding. Always note how many
  projects an observation spans.
- Quote, don't paraphrase. Keep the project + date so the claim is clickable.
- Note **counter-evidence** too. If the developer usually plans but shipped one
  hack under deadline, record both — specialists need the full picture, not a
  cherry-picked narrative.
- Capture **context-dependent** patterns explicitly (e.g. "plans carefully in TS
  repos; jumps straight to code in the Go repo"). This is something a per-repo tool
  could never see and is one of Chiron's most valuable outputs.

## Step 4 — Organise into themes

Group observations under these neutral evidence themes (no scoring here):

1. **How they frame requests** — clarity, scope, do they know what they're asking for
2. **Reasoning & decomposition** — planning vs. diving in, handling of trade-offs
3. **Comprehension & delegation** — do they scrutinise output or accept blindly;
   accept → break → revert loops (cross-reference git `reverts`)
4. **Verification discipline** — testing, double-checking, "did it actually work"
5. **Craft values** — clean-up instincts, consistency, hacks vs. care (cite git
   `testCommitRatio`, `fixups`, diff sizes alongside prompt evidence)
6. **Collaboration & iteration** — feedback quality, push-back, course-correction

## Step 5 — Save the Practice Trail Report

Save to `~/.chiron/trail/practice-trail_<YYYY-MM-DD>.md`:

```
# Practice Trail Report — <date>

## Scope
Projects: <n> · Sessions: <n> · Prompts: <n> · Window: <all | since X>

## Global signal snapshot
<the tag histogram + key git stats, as plain facts>

## Observations by theme
<OBS blocks grouped under the six themes>

## Cross-project patterns
<observations that recur across ≥2 projects — flagged for the specialists>

## Counter-evidence & caveats
<contradicting signals, thin-data projects, anything that should temper a
confident reading>
```

Confirm the saved path when done. Do **not** produce skill levels, scores, or
roadmaps — that is the job of the specialists and synthesis phases that read this
report.
