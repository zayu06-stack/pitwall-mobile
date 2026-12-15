# PITWALL Mobile

Dark, iOS-inspired, offline-first race companion for the phone. Plain HTML/CSS/JS, installable as a PWA, no build step.

- `index.html`, `style.css`: phone interface
- `core.js`: timekeeping and lap-count engine
- `app.js`: UI, forms, local saves and backup
- `sw.js`, `manifest.webmanifest`: offline support and install
- `plans/`: design plans (colour tokens, contrast, type scale, touch targets, icons)
- `tests/core.test.cjs`: tests for the engine (`node tests/core.test.cjs`)

Built with Claude Code. See `README_FIRST.txt` for the original release notes.
