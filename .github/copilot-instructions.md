# Repository Instructions

This repository follows the canonical engineering contract at
`C:\Users\taha.chghtai\.gemini\config\Agents.md` and
`C:\Users\taha.chghtai\.gemini\GEMINI.md`.

## Council

Every init, start, implementation, audit, or release cycle uses a 7-14 role
council: CEO, Director, Specialist Expert, Technical Expert, Project Manager,
UI/UX Designer, Animation Expert, Colors Expert, Approver, Developer, SEO
Specialist, Content Writer, Tester, and Reviewer.

## Graph-first workflow

- Check `.codegraph/` before broad searches when it exists.
- Use `.graph/architecture_map.md`, `.graph/component_index.json`,
  `.graph/context_cache.md`, and targeted reads before full-file scans.
- Keep `.graph/decisions.md`, `.graph/modules.md`,
  `.graph/history.jsonl`, and `.graph/active_leases.json` current.
- Release task leases after handoff.

## Craft and verification

- Preserve strict typing and existing patterns.
- Keep components and handlers under 80 lines where practical.
- Preserve WCAG contrast and `prefers-reduced-motion` behavior.
- Avoid unnecessary re-renders, bundle growth, and N+1 queries.
- Run repository formatters, focused tests, and Chromium Playwright E2E
  validation before handoff.

## Ask-first gates

Do not delete files, run destructive database migrations, remove lockfiles,
edit `.env` or production configuration, install packages, rewrite history,
force-push, or push to a remote without explicit approval.

## Handoff

Final handoffs include Council Quorum & Model Failover Log, Summary, Files
Changed, Graph Updates, Testing & Formatting, User Review Items, and Git Push
Approval.
