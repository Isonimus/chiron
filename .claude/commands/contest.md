Contest or correct a Chiron finding: $ARGUMENTS

The developer is telling you a finding is wrong, intentional, or missing context.

## Steps

1. Locate the finding in `~/.chiron/profile/*.md` (and the trail evidence behind it).
2. Record the developer's correction to `~/.chiron/feedback.jsonl`:
   `{"date":"<ISO>","type":"contest","topic":"<topic>","question":"<finding>","response":"<their correction>","effect":"<how the finding changes>"}`
3. Update the affected finding — adjust Level/confidence, mark as intentional, or
   remove it — citing the feedback entry. Future runs must respect this correction.
4. Confirm what changed.
