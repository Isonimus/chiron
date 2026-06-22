# Follow-up — closing the learning loop

This is what turns Chiron from a one-shot assessment into a **mentor who checks back in.**
A roadmap was issued with a check-back date and a trail-observable success signal. The
follow-up re-measures that signal from fresh data and tells the developer, honestly and
developmentally, whether their last two hours moved the needle.

Coach, not auditor. A follow-up is a **check-in, not a grade.** "It moved" is celebrated;
"it didn't move" is examined for _why_ — and the most common honest answer is "you haven't
touched that domain since," which is not a failure of effort and must never be reported as
one. _Your work is the curriculum_ — so this reads the work, not the willpower.

## Inputs

- `~/.chiron/roadmaps/*.md` — each roadmap ends with a **`## Check back — <date>`** block
  and a one-line success signal (ideally trail-observable, e.g. "test ratio in <repo>
  moved off its floor"). The roadmap's "Why this, why now" also cites the **baseline
  numbers** at issue-time — that's your before-snapshot.
- `~/.chiron/feedback.jsonl` — **read first.** Respect resolved findings and the
  developer's own framing of how they work.
- `~/.chiron/followups.jsonl` — prior follow-ups (read first; this is the record of
  record). Don't repeat a check already logged for the same roadmap+date unless asked.
- **Fresh trail data** — the _current_ snapshot, produced by re-running the extractor (see
  Process step 1). Read `~/.chiron/trail/index.json` (machine-readable per-project signals:
  `testCommitRatio`, `commits`, `reverts`, `fixups`, `commitsTouchingTests`, `lastSeen`,
  `tagHistogram`) and `~/.chiron/trail/trail-summary.md`.

## Choosing which roadmap(s) to follow up

- **With an argument** (`/followup <topic-or-slug>`): follow up that specific roadmap,
  regardless of whether its check-back date has arrived (the developer asked explicitly).
- **No argument**: follow up every roadmap whose **`Check back` date is on or before
  today** and which isn't already logged as checked for that date. If none are due, say so
  plainly — name the next upcoming check-back date — and stop. Don't manufacture a check.

## Process

### 1. Refresh the trail (the deterministic before/after)

Re-run the extractor to get current numbers: `node bin/extract-trail.mjs`. This regenerates
`index.json` / `trail-summary.md` from the latest transcripts + git. The extractor is
mechanical; you only _read_ its output — never hand-edit the signal.

### 2. Measure the signal — and the opportunity

For each roadmap being followed up:

1. **Signal** — find the named success signal and read its current value from `index.json`
   for the named repo(s). Compare to the baseline the roadmap cited.
2. **Opportunity** — before judging movement, check whether there was even a _chance_ to
   move it: did `commits` for that repo increase, or `lastSeen` advance past the roadmap
   date? **A flat signal in a repo with no new work since the roadmap is "no opportunity
   yet," not "no progress."** Distinguishing these two is the most important thing this
   phase does. Where the trail can't see the work at all (off-keyboard), say so.

### 3. Classify the outcome (developmentally, never as a verdict)

- **moved** — the signal improved (even by one test, one commit touching tests). Celebrate
  specifically, with the numbers. This is a genuine win — the skill travelled.
- **partial** — moved in the right direction but short of the signal, or moved in one named
  repo but not another. Name what worked; keep the lever warm.
- **no-opportunity** — no relevant work happened in the named repo(s) since the roadmap.
  Not a miss. Re-attach the just-in-time hook to the _next_ time they'll touch that domain.
- **no-movement** — there _was_ relevant work but the signal didn't move. The only outcome
  that warrants a gentle "what got in the way?" — and even then as a question, not a charge.
  Offer the smallest possible next rep.

### 4. Decide the next action

- moved → suggest re-running `/calibrate` to re-rate the dimension (did it shift level?), or
  `/roadmap <next lever>` to advance to the #2 lever. The loop progresses.
- partial / no-movement → keep the same roadmap live; optionally scope an even smaller rep.
- no-opportunity → push the check-back date out and keep the hook attached. No new roadmap.

### 5. Persist

Append one row per followed-up roadmap to `~/.chiron/followups.jsonl`:

```
{"date":"<ISO>","roadmap":"<slug>","topic":"<topic>","checkBackDate":"<date>","signal":"<the one-line success signal>","baseline":"<numbers cited in the roadmap>","current":"<numbers now>","opportunity":"<commit/lastSeen delta in the named repo since the roadmap>","outcome":"moved|partial|no-opportunity|no-movement","note":"<one dev-facing line>","nextAction":"<re-rate | next-lever | hold | push-date>"}
```

## Output — save to `~/.chiron/followups/followup_<YYYY-MM-DD>.md`

```
# Follow-up — <date>
*checking back on <N> roadmap(s) from your Practice Trail*

## <Roadmap topic> — issued <date>, check-back <date>
**Signal:** <the success signal>
**Then → now:** <baseline> → <current>   ·   **Opportunity:** <new work in repo? yes/no>
**Outcome:** <moved | partial | no-opportunity | no-movement>

<one short paragraph: what the numbers say, read generously and honestly. If no
opportunity, say that clearly and re-aim the hook. If it moved, name the specific win.>

**Next:** <the concrete next action — re-rate / next lever / hold / push the date>

<repeat per roadmap>
```

Also update `followups.jsonl`. Confirm both saved paths.

Tone: a mentor reading back over your shoulder a few weeks later — pleased when it moved,
unbothered and practical when it didn't, never scolding. The point of checking back is to
keep the loop turning, not to keep score.
