# 003 — Collapse 17 font sizes into one type scale, and decide the smallest text size

Blocking status: **TOUCHES-DS**. The REQUIRES-APPROVAL fork is closed: the owner chose Route B on 2026-12-11. (a new type-scale token set in the `:root` block of `style.css`).

## Decision for the owner (before Step 1)
13 rules set text below 14px (11, 12 or 13px). On a phone glanced at in pit-lane sunlight that is hard to read, but raising it all makes every screen taller and pushes the driver list below the fold.

- **Route A — 14px floor everywhere.** Every text size becomes ≥14px, except the uppercase `.eyebrow` and `.tag` labels (kept at 12px, because uppercase plus tracking reads larger). Most readable, but the Race tab grows by roughly one driver row.
- **Route B — 14px for things you must act on, 12px for meta.** `.warn-bar`, `.error`, `#toast`, `.input-help`, `.setup-desc`, `.standby p` and `.sheet-sub` go to 14px. Pure meta stays at 12px: `.metric-note`, `.pace-note`, `.hint`, `.microfooter`, `.race-bar`, `.driver-status`. Keeps density, and warnings and errors become readable.

Recommended: **Route B**, because a strategist needs warnings large and meta compact. **Route: B** — chosen by the owner on 2026-12-11.

Provenance: detector J-10 (no type scale), J-5 (body text under 14px, 13 hits) and C-6 (crushed tracking, 3 hits). Canon: bundled local copy `public-2026.11.06-1`, not verified over MCP.

## Problem
- J-10, `style.css:2`: 17 distinct literal sizes (10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 22, 23, 26, 27, 28 and 29px, plus the clock `clamp(47px,15vw,67px)`).
- J-5: `.warn-bar` 12, `.metric-note` 12, `.pace-side` 13, `.pace-note` 11, `.ghost-action` 13, `.driver-status` 12, `.standby p` 13, `.setup-desc` 13, `.settings-link` 13, `.fine` 12, `.error` 13, `.input-help` 11, `#toast` 13, `.microfooter` 11.
- C-6: `.clock{…letter-spacing:-2px}`, `.hero-name{…letter-spacing:-.8px}` and `.metric-value{…letter-spacing:-.6px}`. Fixed px tracking on the fluid clock gets proportionally tighter as the clock shrinks: −2px at 47px is −0.043em.

## Target
Add to `:root`:
```
--fs-xs:12px; --fs-sm:14px; --fs-md:15px; --fs-lg:17px; --fs-xl:22px; --fs-2xl:28px;
```
Map every literal `font-size` onto these:

| Old | New |
|---|---|
| 10, 11, 12 | `--fs-xs` (Route B meta) or `--fs-sm` (Route A, or Route B action text) |
| 13, 14 | `--fs-sm` |
| 15, 16 | `--fs-md` |
| 17, 18 | `--fs-lg` |
| 21, 22, 23 | `--fs-xl` |
| 26, 27, 28, 29 | `--fs-2xl` |
| `.metric-value.small` 24 | keep 24px (a deliberate fit-to-width size) |
| `.clock` clamp, `.logo` 19, `.chevron` 22, `.standby-flag` 29, `.sheet-close` 21 | leave as is (glyph or display sizes, not text tiers) |

Tracking: change it to em so it scales with size.
- `.clock`: `letter-spacing:-.02em`
- `.hero-name`, `.metric-value`, `.setup-title`, `.strat-head`, `.brand`: `letter-spacing:-.01em`

## Repo conventions
Tokens live in the single `:root` rule. Responsive overrides live in `@media(max-width:340px)`, which sets `.clock{font-size:46px}` and `.metric-value{font-size:24px}`. Keep those.

## Steps
1. Record the route in the Decision section.
2. Add the 6 `--fs-*` tokens to `:root`.
3. Go through every `font-size:` in `style.css` and replace it per the table, choosing `--fs-xs` or `--fs-sm` for the 10–12px rows by route.
4. Replace the 3 C-6 `letter-spacing` values, plus those on `.setup-title`, `.strat-head` and `.brand`, as listed above.
5. Inline `style="font-weight:500"` in `app.js` is not a font size. Leave it.

## Scope bounds
No colour, spacing or layout changes. Do not touch `app.js` markup.

## Verification
- `grep -o 'font-size:[0-9]*px' style.css | sort -u` returns only the kept exceptions.
- Screenshots at 375×812 and 320×640: the Race tab running, in warning and danger states, the Strategy tab, the handover sheet and the setup screen. Check nothing wraps that did not wrap before (`.metric-value` is `nowrap`; at 28px confirm `00:00:00` still fits a half-width card at 320px).
- Not covered: the very long race names in `.race-bar` (they ellipsize already).
