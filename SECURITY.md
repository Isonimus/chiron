# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 0.x     | ✓         |

## Privacy model (read this first)

Chiron is **local-only by design**. It reads your own AI-assistant transcripts
(`~/.claude/projects/**`) and git history on your machine, writes its data and profile
to a global store at `~/.chiron/`, and **transmits nothing** — no telemetry, no network
calls, no upload. The deterministic extractor (`bin/extract-trail.mjs`) has zero runtime
dependencies and makes no outbound connections.

Because the subject of assessment is a _person_, this is a product principle, not a
setting: there is no team/manager/aggregate mode in v1, and any future shared view would
have to be separately and explicitly consent-gated. (See ADR-004 in `ADR.md`.)

If you run Chiron's slash commands through a cloud-hosted assistant, note that the
_assistant_ sees the trail excerpts it is asked to read, per that assistant's own data
policy. Chiron itself adds no transmission on top of whatever assistant you already use.

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Email: ikerlaforga@gmail.com

Include:

- Description of the vulnerability
- Steps to reproduce
- Potential impact (especially anything that could cause data to leave the machine)

You will receive an acknowledgement within **48 hours** and a resolution or status
update within **90 days**. Once a fix is released, the vulnerability will be disclosed
publicly with credit to the reporter (unless you prefer to remain anonymous).
