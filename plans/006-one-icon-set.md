# 006 — Use one icon set: replace Unicode glyph icons with stroke SVGs

Blocking status: none.

Provenance: canon rule ST-1 (judgement, hard), "Icons come from one chosen set". Canon: bundled local copy `public-2026.11.06-1`, not verified over MCP.

## Problem
The settings button uses an inline stroke SVG (`app.js:21`, `.round-icon svg{stroke:currentColor;stroke-width:1.9;fill:none}`). Other interface icons are font glyphs, which render differently per device font and do not match the stroke style:
- `app.js:28`: `<div class="standby-flag">◷</div>` (waiting for first handover)
- `app.js:51`: `<div class="standby-flag">⇄</div>` (Strategy not configured)
- `app.js:37, 67, 68`: `<span class="chevron">›</span>` (row disclosure)
- `app.js:84`: `<button class="sheet-close" … aria-label="Close">×</button>`
- `app.js:33`: `<button class="primary large" data-act="handover">⇄ &nbsp; Pitstop</button>` (main race action)
- `app.js:33`: `<button class="ghost-action" data-act="same-pit">⊕ &nbsp; Count same-driver pit stop…`
- `app.js:31`: `<span style="color:var(--blue)">✎</span>` (Race laps card edit mark)
- `app.js:92`: `${fmt(P.activeSeconds(state))} ✎</button>` and `${fmt(st.durationSec)} ✎</button>` (edit marks after times)
- `app.js:78`: `aria-label="Remove driver ${i+1}">×</button>`
- `app.js:86`: `aria-label="Move … up">↑</button>` and `aria-label="Move … down">↓</button>`
- `app.js:90`: `<div style="text-align:center;color:var(--blue);font-size:22px;padding:11px">↓</div>` (divider arrow in the handover sheet)

Found when the plans were rendered as a mockup on 2026-12-11. The `→` at the end of button labels ("Record first handover →", "Configure strategy →", "Create race →") is typography inside a text label, not an icon, so it stays.

## Target
Use inline SVGs with the same recipe as the settings icon: `viewBox="0 0 24 24"`, stroke `currentColor`, `fill:none`, round caps.
- ◷ → stopwatch: `<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2.5h4"/></svg>`
- ⇄ → swap: `<svg viewBox="0 0 24 24"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>`
- › → chevron: `<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>`
- × → close: `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>`

- ⇄ in the Pitstop button → the same swap SVG as above
- ⊕ → plus in circle: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`
- ✎ (all 3) → pencil: `<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>`
- × in remove-driver → the close SVG above
- ↑ / ↓ in the rotation buttons and the handover-sheet divider → arrow: `<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>` for down; for up use `<path d="M12 19V5M6 11l6-6 6 6"/>`

For the inline ones (Pitstop, ⊕, ✎, ×, ↑↓), drop the `&nbsp;` that followed the glyph. The buttons already use `display:flex` with `gap` (`.primary` gap 9px, `.ghost-action` gap 7px). In the time buttons on line 92, wrap the time and the icon in the existing button text as `${fmt(…)} <svg …>`.

Add to `style.css` one shared rule. It covers every icon this plan adds:
`.standby-flag svg,.chevron svg,.sheet-close svg,.ico{width:1em;height:1em;stroke:currentColor;stroke-width:1.9;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none}`
`.standby-flag svg,.chevron svg,.sheet-close svg{display:block}`
`.ico{display:inline-block;vertical-align:-.125em}`

Give every inline SVG (Pitstop, ⊕, ✎, ×, ↑↓ and the divider) `class="ico"`.

With `1em` each icon keeps the size its container's `font-size` already sets (`.standby-flag` 29px, `.chevron` 22px, `.sheet-close` 21px). Add `aria-hidden="true"` to each SVG; the close button keeps its `aria-label`.

## Steps
1. In `app.js`, replace each glyph listed above with its SVG. Lines 67 and 68 contain the chevron twice; replace every occurrence (`grep -n 'chevron">›' app.js` must return nothing afterwards).
2. Add the shared CSS rule to `style.css`.
3. Bump the `CACHE` name in `sw.js`.

## Scope bounds
Do not change the settings SVG or any button behaviour. Do not add an icon library or font.

## Verification
- Screenshots: the Race tab before the first handover (stopwatch), Strategy before configuring (swap), driver rows (chevrons) and any sheet (close). Each icon is centred, the same colour as before, and matches the gear's stroke weight.
- Also check: the Pitstop button and the same-driver link (Race tab, running), the Race laps card, the resync and stint-time edit marks in sheets, the remove-driver buttons in setup, the up/down buttons in Configure strategy, and the divider in the handover sheet.
- `grep -n '[◷⇄›×⊕✎↑↓]' app.js` returns nothing.
