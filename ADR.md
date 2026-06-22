# Architecture Decision Records — Chiron

Chiron is a local-only coding **mentor**: it reads a developer's own work trail
(AI-assistant transcripts + git history), finds where their craft is strong, solid,
or growing, and produces evidence-cited ~2h learning roadmaps. _Your work is the
curriculum._ Where a code reviewer assesses an artifact (a repo), Chiron assesses a
**person**.

Status legend: Accepted · Proposed · Superseded

---

## ADR-001 — The subject is the developer, not the repo → global store

**Accepted.**
A person's craft spans every repo they touch. A per-repo store would discard the
strongest signal: patterns that recur across projects. So all data lives in one
**global** store at `~/.chiron/`, accumulating over time. Every observation is
**tagged with its source project** so context-dependent skill stays visible
(e.g. "tests well in security repos, thin coverage in front-end repos").
_Consequence:_ the npx scaffold installs commands per-repo, but data/profile are global.

## ADR-002 — Deterministic extraction is separate from LLM assessment

**Accepted.**
A Node extractor (`bin/extract-trail.mjs`) mechanically parses transcripts + git and
emits a structured, evidence-linked **Practice Trail**. The LLM rubrics never parse
raw `.jsonl`. Rationale: reproducible, cheap, exact evidence links, and it keeps
judgement (rubrics) cleanly downstream of facts (trail). The extractor makes **no
judgements** — it only extracts and applies conservative, falsifiable signal tags.

## ADR-003 — Coach, not auditor: observed-vs-inferred, levels not scores

**Accepted.**
Assessing a person (vs. code) is ethically and motivationally fraught. Therefore:
every claim cites evidence and is tagged `[observed]` or `[inferred]`; inferences
carry a confidence level; low-confidence inferences are phrased as **questions**, not
verdicts; competence is expressed as **Strong / Solid / Growing**, never a number or
"weak/bad"; assessments lead with strengths; counter-evidence is mandatory. A
`/contest` path lets the developer correct findings, which feeds back in.

## ADR-004 — Local-only, self-directed; no team/manager mode in v1

**Accepted.**
"Analyse the coder" is one step from "manager surveils employee's private AI chats."
v1 is single-author, self-run, output-to-self, nothing leaves the machine. Any future
aggregate/team view must be separately, explicitly consent-gated. This is a product
principle, not a setting.

## ADR-005 — Distribution: npx scaffold + per-assistant adapters

**Accepted — built.** `npx @isonimus/chiron init`
(`bin/chiron.mjs`) scaffolds the prompt library + command wrappers + the extractor into
a target repo; an `ADAPTERS` map keys each assistant to its command dir, with an optional
`transformCommand` for dialect. **Ships `claude` (`.claude/commands/`) + `cursor`
(`.cursor/commands/` — the on-demand slash-command surface, not `.cursor/rules`)**; the
shared wrapper bodies are the single source of truth, so Claude output is byte-identical
and Cursor only gains a one-line argument-convention note (its `$ARGUMENTS` handling is
version-dependent). Prompts are model-agnostic markdown — the core of the system. Standard
open-source repo files now in place (README, LICENSE/MIT, CONTRIBUTING, CODE_OF_CONDUCT,
SECURITY, CHANGELOG, package.json, editor/format config).

## ADR-006 — Transcript filtering: metadata flags + per-block tag filter

**Accepted.**
Genuine human prompts are isolated by (a) dropping `user` entries flagged
`isMeta` or `isCompactSummary` (compact summaries, slash-command expansions, task
notifications), and (b) filtering injected content blocks individually
(`<ide_opened_file>`, `<ide_selection>`, etc.) rather than discarding the whole turn —
so a real prompt that follows an auto-attached block is preserved. Validated on real
data: residual noise 0; per-block filtering recovered ~200 real prompts a naive
whole-turn filter dropped. Most dangerous failure this prevents: misattributing a
**skill author's** expanded template as the developer's own words.

## ADR-007 — Specialist fan-out (a panel of focused assessors)

**Accepted.**
Assessment splits into specialist rubrics (reasoning/comprehension, fundamentals,
craft, testing, workflow), plus a calibration step (self-rating vs. observed), a
synthesis into a Developer Profile, and a roadmap generator. Built so far:
ingestion; **comprehension & delegation** + **craft & engineering values**
specialists; the **calibration + interactive-feedback** layer (`/calibrate`,
`/contest`, persisted to `~/.chiron/feedback.jsonl`; rubrics must read it and never
re-ask resolved questions); **synthesis → Developer Profile** (`/synthesize`); and the **roadmap generator**
(`/roadmap`, prompts/roadmap.md → `~/.chiron/roadmaps/<topic>_roadmap_<date>.md`): one
growth lever → one time-boxed ~2h `[read]/[do]/[reflect]` plan on the dev's own repos,
with a just-in-time hook + spaced-repetition follow-up. **All five specialists now
built**: comprehension, craft, **reasoning, fundamentals, workflow**. The
fundamentals specialist carries an explicit false-negative guardrail (defaults to "not
assessable from trail" rather than inferring weakness from silence); the workflow
specialist defers quality judgements to comprehension/craft so synthesis can dedupe.
This completes the core vertical slice (ingest → specialists → calibrate → synthesize →
roadmap → **followup**). The follow-up loop (`/followup`, prompts/followup.md) closes the
spaced-repetition cycle a roadmap opens: it re-runs the extractor, re-reads the named
success signal from `index.json`, and gates the verdict on **opportunity** (new commits /
`lastSeen` in the named repo) so a flat signal in untouched code reads as
_no-opportunity-yet_, never failed effort — coach-not-auditor (ADR-003) applied to the
loop itself. Outcomes persist to `~/.chiron/followups.jsonl` + dated reports.
Done since: self-rating calibration, npx distribution, follow-up loop.

## ADR-008 — Interactive feedback resolves trail blind spots, both directions

**Accepted.**
The transcript only sees what the developer does _in-session_. Low-confidence
inferences are resolved by asking the developer in chat (native to the slash-command
flow) and persisting answers to `feedback.jsonl`, which future runs read. Validated
2026-06-19: of two open questions, one **upgraded** an under-rated finding
(diff review is risk-tiered, not blind → Solid→Strong) and one **withdrew** an
unsupportable one (mechanism-curiosity happens off-keyboard, unobservable). A coach
must ask about the rest rather than infer confidently from silence.

## ADR-009 — Token efficiency: curated evidence pack + terse middle, rich edges

**Accepted — built.** All three measures ship.

**(1)** The extractor emits `~/.chiron/trail/evidence.json` and all 5 specialist rubrics
read it by default — **measured 5.0× shrink** (127K→25.7K per specialist read, fan-out
~639K→~128K). `question`/`slash` are _ambient_ (counted, not quoted); only the 8
high-signal tags qualify a prompt for full-text inclusion. `raw/*.json` stays the complete
fallback (reasoning's debugging-sequence reconstruction explicitly needs it).

**(2)** Specialist outputs are now a terse, structured schema — levels, tagged evidence
quotes, confidence, questions, no narrative — and **`/synthesize` is the sole prose
author**, so the coach-voice profile lives once, downstream, not duplicated five times
upstream. This also shrinks synthesize's input.

**(3)** A constant verbosity-steering footer sits on all 5 specialist rubrics and is
deliberately **absent** from the profile/roadmap/followup rubrics, which earn their words.

The biggest lever was (1); (2) and (3) are architectural cleanup that compound it. The
quoted evidence a verdict rests on is never compressed — only prose, preamble, and the
low-signal corpus bulk are.

## ADR-010 — Extractor breadth via source adapters; no unverified vendor parsers

**Accepted — built (claude-code + generic-jsonl).**
The extractor now discovers transcripts through a `SOURCES` registry: each adapter maps a
vendor's local transcripts into the one shared output shape (sessions of
`{ts, words, tags, text}` prompts), discovery is multi-source / multi-root, and every
project carries a `source` provenance stamp (extends ADR-001's source-tagging from
project to assistant). `--source <id>` limits the sweep; `--home` still overrides the
Claude Code root. Adding an assistant = one registry entry; nothing downstream changes.

Key constraint (from ADR-006): a _wrong_ parser is worse than no parser — it would
misattribute who authored a prompt, the exact failure Chiron must avoid. We therefore
refuse to ship parsers for vendor formats we cannot verify against a real sample. Two
adapters ship: **claude-code** (verified against real data) and **generic-jsonl** — a
neutral, user-controlled schema (`{"role":"user"|"assistant","text","ts","cwd"}` per line
under `~/.chiron/imports/<project>/`). The generic adapter only treats lines explicitly
roled `user`/`human` as the developer's prompts; it never infers authorship from an
unlabelled line. This makes breadth real _today_ — any assistant (Cursor, aider, Codex,
Continue…) can feed Chiron by exporting into the neutral schema — while specific binary
parsers (e.g. Cursor's SQLite store) become future adapters once a real sample exists to
validate them.
Measured 2026-06-19: the dominant token cost is **input redundancy, not output
verbosity**. The full raw trail (`raw/*.json`, all genuine prompts verbatim) is ~127K
tokens, and the 5-specialist fan-out re-ingests it once each → **~637K tokens just to
feed the specialists**, before synthesis or roadmap. By contrast all five specialist
_output_ reports total ~34K. So Headroom-style verbosity steering (output) is the ~5%
lever here; the ~95% lever is the repeated raw read.

Governing principle: **compress the middle, keep the edges rich.** Specialist reports
are intermediate, machine-consumed artifacts (synthesize eats them); the profile,
roadmap, and followup are the product the developer reads. We compress the former and
never the latter — a "caveman"/telegraphic pass on user-facing files would gut
coach-not-auditor (ADR-003), so it is explicitly out of scope there.

Three measures, ranked by ROI:

1. **Curated evidence pack (biggest, ~4–5×).** The extractor (ADR-002) gains a third
   output tier between compact `index.json` and full `raw/*.json`: `evidence.json` =
   the `index.json` signals **plus the tagged prompts in full text** (tone matters
   there — "hack" vs "carefully plan", push-back wording) **plus counts of the
   untagged remainder**. Specialists default to reading the pack (~30K), falling back
   to `raw/` only for `/contest` or a deliberate deep dive. This is _more_ determinism,
   not less rigor — squarely within ADR-002. The quoted evidence a verdict rests on is
   never compressed; only the low-signal untagged bulk is dropped from the default read.
2. **Terse, structured specialist outputs.** Specialist reports become a tight schema
   (levels + `[observed]`/`[inferred]` + confidence + quoted evidence + open
   questions), dropping prose preamble and restated context. **`synthesize` becomes the
   sole prose author** — the full coach-voice narrative lives once, in the profile, not
   five times in intermediate files.
3. **Verbosity-steering footer (the Headroom analog).** A short constant directive
   appended to the _specialist_ rubrics only — "terse, structured; cite evidence, don't
   restate the rubric or trail back." Near-zero cost, cache-friendly suffix, reinforces
   (2). Deliberately **absent** from profile/roadmap/followup rubrics, which earn their
   words.

Net estimate: fan-out input ~637K → ~180K, smaller synthesize pass, no change to what
the developer reads. Measure (1) touches `bin/extract-trail.mjs` — the same file as the
planned extractor-breadth work — so the two are folded into one roadmap item.
