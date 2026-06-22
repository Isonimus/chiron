Check back on an issued roadmap: re-measure its trail-observable success signal and log whether it moved.

Optional argument (a roadmap topic or slug, e.g. `testing`): $ARGUMENTS

## Steps

1. Read `prompts/followup.md` and follow it exactly.
2. Read `~/.chiron/feedback.jsonl` and `~/.chiron/followups.jsonl` first (don't re-ask /
   re-log resolved items), then the target roadmap(s) in `~/.chiron/roadmaps/`.
3. Pick the roadmap(s):
   - `$ARGUMENTS` given → that roadmap, regardless of check-back date.
   - no argument → every roadmap whose `Check back` date is on or before today and not
     already logged. If none are due, say so (name the next date) and stop.
4. Refresh the trail deterministically: `node bin/extract-trail.mjs`, then read
   `~/.chiron/trail/index.json` for the current signal value(s).
5. Compare current vs the baseline the roadmap cited; check **opportunity** (new commits /
   `lastSeen` in the named repo) before judging movement. Classify: moved / partial /
   no-opportunity / no-movement.
6. Append a row to `~/.chiron/followups.jsonl` and save
   `~/.chiron/followups/followup_<YYYY-MM-DD>.md`. Confirm both paths.

A check-in, not a grade. "No new work in that domain yet" is not a miss. Strengths-framed.
