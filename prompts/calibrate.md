# Calibration & Interactive Feedback

This phase makes Chiron a two-way coach. It does two things:

1. **Calibration** — collect the developer's _self-rating_ on each assessed topic,
   then compare to the _observed_ level. The gap (over- or under-confidence) is one
   of Chiron's most actionable outputs.
2. **Interactive feedback** — resolve the low-confidence "Open questions for you" that
   specialists surfaced, by asking the developer directly in chat, and persist the
   answers so future runs read them instead of re-asking.

## Inputs

- Specialist outputs: `~/.chiron/profile/*_<date>.md`
- Existing feedback: `~/.chiron/feedback.jsonl` (read first — never re-ask a question
  already answered there unless the developer asks to revisit it).

## Process

### 1. Gather open questions

Collect every "Open questions for you" item and every `Contestable? yes` finding from
the specialist reports that is **not already resolved** in `feedback.jsonl`.

### 2. Ask interactively

Ask the developer these questions in chat — concise, one batch where possible. For
each, make clear which finding it will sharpen. Prefer multiple-choice framings so the
answer maps cleanly onto a confidence update. Keep it short; this is a conversation,
not a form.

### 3. Self-rating vs observed

Ask the developer to rate themselves (Strong / Solid / Growing) on each assessed
topic _before_ showing them the observed level. Then reveal the gap:

- **Self > Observed** → possible over-confidence / blind spot. Highest-value coaching
  target — name it gently, with the evidence.
- **Self < Observed** → under-confidence. Reassure with evidence; this often unblocks.
- **Aligned** → calibrated; note it as a strength.

### 4. Persist

Append every answer and self-rating to `~/.chiron/feedback.jsonl`, one JSON object
per line:

```
{"date":"<ISO>","type":"answer|self-rating|contest","topic":"<topic>","question":"<q>","response":"<dev's words>","effect":"<which finding it updates and how>"}
```

### 5. Update findings

Re-open the affected specialist report(s) and update the relevant findings:

- raise/lower confidence, change a Level, or convert an `[inferred]` into `[observed]`
  now that the developer has confirmed it. Cite the feedback entry as the source.

## Output

- Updated `feedback.jsonl`
- A short `~/.chiron/profile/calibration_<date>.md`: the self-vs-observed table, the
  resolved questions, and any findings that changed as a result.

Tone: collaborative and brief. The developer is fine-tuning their own profile — make
it feel like that, not an interrogation.
