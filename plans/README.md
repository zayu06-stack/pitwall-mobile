# unslop audit plans: Pitwall

The audit was run by hand from the unslop plugin 1.0.3 `SKILL.md`, because the `/unslop:audit` skill did not load in the session.

- Detector: `skills/audit/scripts/detect.mjs` from plugin 1.0.3. It reported 28 raw hits, all in `style.css`.
- Canon: **bundled local copy** `public-2026.11.06-1`, index checksum `2ff9cedd3abd8868acb8ea7c4fffa3b32cd6ed6971788ad3aca4a1a8d19ab78f`. The `unslop` MCP server was not connected, so this is **not a verified canon run and issues no pass**. Judgement rules were applied from the local copy.
- Recon: vanilla HTML/CSS/JS. Tokens live in the `:root` block of `style.css`, and markup is template strings in `app.js`. The documented direction (`README_FIRST.txt`) is an "iOS-inspired dark theme".

## Execution order (design-system plans first)

| # | Plan | Flags | Status |
|---|---|---|---|
| 001 | [Colour tokens](001-colour-tokens.md) | TOUCHES-DS | done 2026-12-11 |
| 002 | [Text contrast](002-text-contrast.md) | TOUCHES-DS | done 2026-12-11 |
| 003 | [Type scale and smallest text size](003-type-scale.md) | TOUCHES-DS (approved: Route B, 2026-12-11) | done 2026-12-11 |
| 004 | [Touch targets 44px](004-touch-targets.md) | — | done 2026-12-11 |
| 005 | [Real logo instead of "P" tile](005-real-logo.md) | — | done 2026-12-11 |
| 006 | [One icon set](006-one-icon-set.md) | — | done 2026-12-11 |
| 007 | [Press feedback](007-press-feedback.md) | — | done 2026-12-11 |

Plans 005 and 006 each bump the `CACHE` name in `sw.js`. If both run together, bump it once.

## Checked and dropped
- J-3a on `.tabs` padding 3px: a segmented control with concentric radii (14 − 3 = 11). Fine.
- J-3a on `.summary-row` padding 5px 0: a list row, not a container.
- E-5 (pill and sheet radii): consistent, deliberate iOS sheet and progress shapes.
- DEC-3 (cards for every section in setup and sheets): matches the documented iOS grouped-list direction (Hard Rule 6).
- Copy: no placeholder text, fake proof, false urgency or service notes. Footers carry useful user guidance.
- No gradients, glow decoration, emoji icons or feature grids.

## Executed
All 7 applied 2026-12-11 in one pass (folder is not a git repo, so no commit stamp). Originals of app.js, style.css and sw.js were backed up outside the repo before applying. `sw.js` CACHE bumped once to `pitwall-mobile-v1-20261211-3`. Plan 006 also covered the `›` on the Pit stops card (not listed in the plan). Rendered check at 375×812: Race tab, handover sheet, Strategy tab, Configure strategy sheet.
