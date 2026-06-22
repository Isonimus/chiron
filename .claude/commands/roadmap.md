Generate a tailored ~2-hour learning roadmap from the Developer Profile.

Optional argument (a topic or growth lever, e.g. `testing`): $ARGUMENTS

## Steps

1. Read `prompts/roadmap.md` and follow it exactly.
2. Read `~/.chiron/feedback.jsonl` first, then the latest
   `~/.chiron/profile/developer-profile_<date>.md`, the specialist reports, and the
   latest Practice Trail for the evidence to cite.
3. Topic = `$ARGUMENTS` if given, else the #1 ranked growth lever from the profile.
4. Produce a time-boxed `[read]/[do]/[reflect]` roadmap summing to ~2h, acting on a
   real repo from the trail, with a just-in-time hook and a spaced-repetition follow-up.
5. Save to `~/.chiron/roadmaps/<topic-slug>_roadmap_<YYYY-MM-DD>.md` and confirm the path.

Built on latent skill, on the developer's own code. Strengths-framed, evidence-cited.
