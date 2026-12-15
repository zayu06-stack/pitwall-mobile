# 001 — Move raw colours in style.css onto the token palette

Blocking status: **TOUCHES-DS** (the `:root` token block in `style.css`). Not REQUIRES-APPROVAL: no rendered colour changes.

Provenance: detector rules DS-2a and E-8 (unslop plugin 1.0.3). Canon: bundled local copy `public-2026.11.06-1`, index checksum `2ff9cedd…ab78f`. The canon MCP server was not connected, so this is not a verified canon run.

## Problem
- DS-2a (red), `style.css:1-2`. `:root` defines tokens (`--bg`, `--surface`, `--raised`, `--input`, `--line`, …), but about 40 raw hex values bypass them. Examples:
  - `.card{…border:1px solid #252c39…}`, and the same `#252c39` in `.metric`, `.section-block` and `.tabs`
  - `.form-input,.form-select{…background:#10151f…}`, which duplicates `--input:#10151f`
  - `.progress{…background:#303947…}` and `.tag{…background:#303947…}`
  - `.hero.warning{border-color:#7a562b}` and `.strat-card.tight{border-color:#7a562b}`
  - `.hero.danger,…{border-color:#83424a}` and `.strat-card.problem{border-color:#83424a}`
  - `.warn-bar` background `#503b2436`, and the danger variants `#61282b44` (twice)
- E-8 (orange): `#toast{…box-shadow:0 6px 24px #0008…}` forks the existing `--shadow` token.

## Target
Add these tokens to `:root`, after `--red`, then use them:

```
--card-line:#252c39;
--track:#303947;
--warn-line:#7a562b;
--danger-line:#83424a;
--warn-fill:#503b2436;
--danger-fill:#61282b44;
--shadow-sm:0 6px 24px #0008;
```

Replace every use with `var(--…)`:
- `#252c39` → `var(--card-line)`, in all 4 places
- `#10151f` in `.form-input,.form-select` → `var(--input)`
- `#303947` → `var(--track)`, in `.progress` and `.tag`
- `#7a562b` → `var(--warn-line)`, twice
- `#83424a` → `var(--danger-line)`, twice
- `#503b2436` → `var(--warn-fill)`
- `#61282b44` → `var(--danger-fill)`, twice
- `#toast` `box-shadow` → `var(--shadow-sm)`

Leave one-off component colours as literals (for example `.danger-btn`, `.secondary`, `.sheet`, `#toast` background). Turning each into a variable used once is not a fix.

## Repo conventions
The tokens are short kebab-case names in the single `:root` rule, used as `var(--name)`. Existing example: `.hr{height:1px;background:var(--line);…}`.

## Steps
1. Open `style.css`. It is minified onto 2 lines, so edit by exact string.
2. Append the 7 declarations above inside `:root{…}`, after `--red:#ff727c;`.
3. Make each replacement listed under Target. Search the file for each old hex value to confirm none remain, apart from the declaration line.

## Scope bounds
- Do not change any colour value: the result must look identical.
- Do not touch `app.js`, `index.html` or `--blue-deep`/`--faint` (plan 002 owns those).
- Do not reformat or un-minify the file.

## Verification
- Before and after, take screenshots at 375×812 of the Race tab (with a race running), the Strategy tab and an open sheet. They must be pixel-identical.
- `grep -o '#252c39\|#303947\|#7a562b\|#83424a' style.css` matches only the `:root` line.
- Not covered: the setup screen's warn states. Check them by hand if they are reachable.
