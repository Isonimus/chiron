Build the Chiron Practice Trail from local AI-assistant transcripts and git history.

This is the data/evidence phase only — no craft assessment, no scores, no roadmaps.

Optional argument (a time window like `90d`, or a project-slug substring): $ARGUMENTS

## Steps

1. Read `prompts/ingest.md` and follow it exactly.
2. Run the extractor:
   - No argument → `node bin/extract-trail.mjs`
   - A window like `90d` → `node bin/extract-trail.mjs --since $ARGUMENTS`
   - A project substring → `node bin/extract-trail.mjs --project $ARGUMENTS`
3. Read the generated `~/.chiron/trail/trail-summary.md` and `~/.chiron/trail/raw/*.json`.
4. Produce and save the Practice Trail Report per the rubric.
5. Confirm the saved path.
