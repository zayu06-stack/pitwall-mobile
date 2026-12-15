# 005 — Replace the invented "P" logo tile with the app's real icon

Blocking status: none.

Provenance: canon rule ST-13 (judgement, hard), "No invented logo": a letter in a coloured square, made up to stand in for a logo, is a finding; the product appears with the mark it actually uses. Canon: bundled local copy `public-2026.11.06-1`, not verified over MCP.

## Problem
`app.js:21`:
```
<div class="brand"><span class="logo">P</span><span>Pitwall</span></div>
```
`style.css`: `.logo{display:grid;place-items:center;color:#fff;background:var(--blue-deep);width:34px;height:34px;border-radius:12px;font-weight:900;font-size:19px}`

The app's actual mark is the stopwatch icon in `assets/icon-192.png` (white stopwatch on a blue rounded square). It is used for the home-screen icon, and the header shows a different, made-up "P" mark.

## Target
- `app.js:21`: replace `<span class="logo">P</span>` with `<img class="logo" src="assets/icon-192.png" alt="" width="34" height="34">`. Use `alt=""` because the adjacent text "Pitwall" names it.
- `style.css` `.logo`: replace the whole rule with `.logo{display:block;width:34px;height:34px;border-radius:9px}`. The icon PNG has its own blue tile with dark corners, so the radius only trims the corners. Check the result and adjust to the PNG's corner if needed.

`assets/icon-192.png` is already in the service-worker cache list (`sw.js` `ASSETS`), so it works offline.

## Steps
1. Edit `app.js` line 21: the exact string `<span class="logo">P</span>` → the `<img>` above.
2. Replace the `.logo{…}` rule in `style.css`.
3. Bump the `CACHE` name in `sw.js` (for example the `-2` suffix to `-3`) so installed phones fetch the new `app.js` and `style.css`. This is the repo's existing update mechanism.

## Scope bounds
Do not change the icon files, the manifest or the "Pitwall" wordmark text.

## Verification
- Header screenshot at 375×812: the stopwatch tile sits where the P was, the same size, aligned with the wordmark baseline.
- With DevTools offline after one online load, the icon still renders.
