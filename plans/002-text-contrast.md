# 002 — Fix text contrast: primary button label and faint text

Blocking status: **TOUCHES-DS** (`--blue-deep` and `--faint` in the `:root` block of `style.css`). Not REQUIRES-APPROVAL.

Provenance: canon rule DEC-6 (judgement, hard), "Muted text needs a role and contrast". Thresholds are WCAG 2.x: 4.5:1 for normal text, 3:1 for large text (≥24px, or ≥18.66px bold). Canon: bundled local copy `public-2026.11.06-1`, which is not verified over MCP.

## Problem
Measured ratios:

| Pair | Where | Ratio | Needs |
|---|---|---|---|
| `#fff` on `--blue-deep:#477ff0` | `.primary` button label (16px, weight 720) and `.logo` | **3.78** | 4.5 |
| `--faint:#778396` on `--surface:#191f2b` | `.metric-note`, `.pace-note`, `.hint` (11–12px) | **4.30** | 4.5 |
| `--faint` on `.sheet-section` bg `#212937` | hints inside sheets | **3.81** | 4.5 |
| placeholder `#697589` on `#10151f` | `.form-input::placeholder` | **3.92** | 4.5 |

The primary button carries Save handover, the most-used action in a race. It is read outdoors on a phone.

## Target
- `--blue-deep:#477ff0` → `--blue-deep:#3b6cd4`. White on it measures 4.90.
- `--faint:#778396` → `--faint:#8794a7`. That measures 5.36 on surface, 4.75 on `#212937`, 4.62 on raised `#232b39`, and stays visibly dimmer than `--muted:#96a0af`.
- `.form-input::placeholder{color:#697589}` → `.form-input::placeholder{color:var(--faint)}`.

## Repo conventions
Fix at the token, so every consumer follows. `--faint` is used by `.metric-note`, `.pace-note`, `.hint` and `.microfooter`. `--blue-deep` is used by `.primary` and `.logo`.

## Steps
1. In `style.css` `:root`, change `--blue-deep:#477ff0` to `--blue-deep:#3b6cd4`.
2. Change `--faint:#778396` to `--faint:#8794a7`.
3. Replace `.form-input::placeholder{color:#697589}` with `.form-input::placeholder{color:var(--faint)}`.

## Scope bounds
- Do not change `--blue` (the progress bar, links and the focus ring use it, and it passes).
- Do not change font sizes (plan 003) or the `.ghost-action`/`.settings-link` link colours (they pass at ≥7:1).

## Verification
- Recompute the 4 ratios above with any WCAG checker. All must be ≥4.5.
- Screenshots at 375×812 of the Race tab, a sheet with hints, and the setup form with empty inputs. Confirm faint text is still visibly a lower tier than muted text, and that the primary button still reads as the brand blue.
- `index.html` `<meta name="theme-color">` is `#0B0E14` (the background), so it is unaffected.
