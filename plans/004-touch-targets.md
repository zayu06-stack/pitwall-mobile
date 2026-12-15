# 004 — Bring every tap target to 44×44px

Blocking status: none (component classes in `style.css`; no new tokens).

Provenance: canon rule KR-3 (judgement, hard), "Touch targets on touch screens": every interactive element ≥44×44px, and neighbouring hit areas do not overlap. Canon: bundled local copy `public-2026.11.06-1`, not verified over MCP.

## Problem (`style.css:2`; computed heights at 15px body and line-height 1.4)
| Selector | Current | Height |
|---|---|---|
| `.tab` (Race/Strategy switch) | `min-height:38px` | 38 |
| `.sheet-close` | `height:34px;width:34px` | 34×34 |
| `.settings-link` | `padding:8px 0;font-size:13px` | ≈34 |
| `.stint-time` | `padding:8px 0;font-size:16px` | ≈38 |
| `.driver-config .mini` | `min-width:41px;min-height:42px` | 41×42 |
| `.mini` | `min-height:43px` | 43 |
| `.danger-btn` | `min-height:42px` | 42 |
| `.round-icon` (settings) | `height:43px;width:43px` | 43×43 |
| `.rot-check` | `min-height:42px` | 42 |

A thumb tapping during a live handover misses these.

## Target
- `.tab`: `min-height:44px`. To keep the control's outer height, change `.tabs` `padding:3px` to `padding:2px`. The inner radius stays concentric: the outer 14px minus 2px padding gives 12px, so set `.tab` `border-radius:12px`.
- `.sheet-close`: keep the 34px visual circle and grow the hit area: `height:44px;width:44px;background:transparent;position:relative`, and add `.sheet-close::before{content:"";position:absolute;inset:5px;border-radius:50%;background:#2a3443;z-index:-1}`. Simpler alternative if that is fiddly: make it 44×44 outright.
- `.settings-link`: add `min-height:44px`.
- `.stint-time`: add `min-height:44px`.
- `.driver-config .mini`: `min-width:44px;min-height:44px`.
- `.mini`, `.danger-btn`, `.rot-check`: `min-height:44px`.
- `.round-icon`: `height:44px;width:44px`.

## Repo conventions
Controls already use `min-height` for target size, for example `.secondary{…min-height:47px…}` and `.primary{…min-height:57px…}`. Follow that.

## Steps
1. In `style.css`, apply each change in Target to the existing rule. Edit the existing declarations; do not add duplicate rules.
2. Confirm `.sheet-close` still shows the × centred (it is `display` default inline-block; add `display:grid;place-items:center` if the glyph drifts).

## Scope bounds
Do not change colours, font sizes or `app.js`. Do not shrink anything currently ≥44px.

## Verification
- In devtools at 375×812, read each element's bounding box: Race/Strategy tabs, the settings gear, the sheet close button, a stint time in Pit stops, the driver add/remove buttons and rotation checkboxes in Configure strategy, and the danger button in Edit stop. All must be ≥44 in both dimensions where a width is set.
- Check that the driver-config row (input plus 2 mini buttons) still fits at 320px wide without wrapping.
