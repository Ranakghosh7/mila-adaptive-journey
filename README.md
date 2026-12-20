# Mila Adaptive Journey

A small, configuration driven React coaching check-in. The journey asks how you feel, invites a short reflection, optionally offers a reset exercise, and helps turn a goal into a next action.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`; run the focused logic tests with `npm test`.

## How it works

The steps and branch rules live in [`src/data/journey.json`](src/data/journey.json). `src/Journey.jsx` is one reusable renderer for choice, text, exercise and completion states. `src/lib/journey.js` resolves configured destinations and validates answers; a missing step reference produces a readable error.

There is no backend or model connection. The overwhelmed response routes the reflection to a short breathing exercise; the other check-in answers go directly to goal setting.

## Project files

- `src/Journey.jsx` — journey state, accessible controls, progress and completion.
- `src/data/journey.json` — content, answer keys and branch configuration.
- `src/lib/journey.js` — deterministic branching and validation.
- `src/lib/journey.test.js` — focused journey logic tests.
- `WRITEUP.md` — implementation and AI use notes.
