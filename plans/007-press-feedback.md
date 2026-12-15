# 007 — Give every button a pressed state

Blocking status: none.

Provenance: canon rule KR-10 (judgement, hard), "Press feedback scales to exactly 0.96": no feedback, or a deeper squeeze, is a finding. Canon: bundled local copy `public-2026.11.06-1`, not verified over MCP.

## Problem
Only `.primary:active{filter:brightness(.91)}` and `.clock-edit:active{opacity:.75}` respond to a press. These tappable elements show nothing when pressed, so on a phone a tap gives no confirmation before the sheet opens: `.metric` (whole card is a button), `.driver-row`, `.secondary`, `.mini`, `.danger-btn`, `.tab`, `.ghost-action`, `.settings-link`, `.stint-time`, `.round-icon` and `.sheet-close`.

## Target
Add one rule to `style.css`, after `button:disabled{…}`:
```
button:not(:disabled):active{transform:scale(.96)}
```
Keep the existing `.primary:active` brightness and `.clock-edit:active` opacity. Remove nothing.

Exception: `.driver-row` and `.plan-row` are full-width list rows inside a card, and scaling them pulls their edges off the card border. Add:
```
.driver-row:active{transform:none;background:#ffffff08}
```

No transition is added, so it is instant, and the existing `prefers-reduced-motion` block is unaffected.

## Steps
1. Insert the two rules above into `style.css`, after the `button:disabled{opacity:.4;cursor:not-allowed}` rule, in that order.

## Scope bounds
Do not add transitions or animations. Do not change `app.js`.

## Verification
- In DevTools with touch emulation, press and hold each element listed under Problem. Each shrinks slightly, or the driver row tints, and returns on release.
- The toast (`#toast` uses `transform:translateX(-50%)`) is a `div`, not a button, so it is unaffected. Confirm it is still centred.
