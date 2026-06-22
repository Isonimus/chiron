Show the raw Chiron Practice Trail so it can be inspected before any assessment is trusted.

Optional argument (time window like `90d`, or a project-slug substring): $ARGUMENTS

## Steps

1. Run the extractor (refreshes the global store at `~/.chiron/`):
   - No argument → `node bin/extract-trail.mjs`
   - A window like `90d` → `node bin/extract-trail.mjs --since $ARGUMENTS`
   - A project substring → `node bin/extract-trail.mjs --project $ARGUMENTS`
2. Print the contents of `~/.chiron/trail/trail-summary.md`.
3. Offer to drill into any project's `~/.chiron/trail/raw/<project>.json` (full
   prompt text + mechanical tags + git signals).

Do not assess, score, or coach here — this command is for transparency into the
underlying evidence only.
