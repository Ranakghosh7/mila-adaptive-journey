# Mila Adaptive Journey

A configuration driven React coaching check-in with an optional AI recommendation layer. The journey asks how someone feels, invites a brief reflection, offers a reset exercise when useful, then supports goal setting and a small next action.

## Architecture

React renders the fixed journey in `src/data/journey.json`. `src/lib/journey.js` resolves its deterministic route. After the reflection, the browser sends only the selected mood, reflection text, current step ID, and configured destination IDs to `POST /api/recommend-next-step`. The Express backend independently derives allowed destinations from the same JSON, calls the OpenAI Responses API through the official `openai` Node SDK, and accepts only a structured `{ nextStepId, reason }` response whose step ID matches a configured destination. The model cannot create steps, change configuration, or generate UI.

For this journey, the configured destinations from reflection are `reset` and `goal`. The existing rule sends `overwhelmed` to `reset`, and other moods to `goal`. If AI is unconfigured, fails, times out, or returns malformed or disallowed output, the endpoint fails closed and the browser uses that deterministic rule. The reset exercise and goal-setting path remain part of the ordinary journey.

## Install and run

```bash
npm install
cp .env.example .env
# Add your key to .env (see below); the app still runs without it using rule-based routing.
npm run server and npm run dev in separate terminals
```

Open the Vite URL printed in the terminal. The Vite development server proxies `/api` requests to the local backend on port 3001. To run processes separately, use `npm run server` and `npm run dev` in two terminals. Build the frontend with `npm run build`.

## Environment

Set `OPENAI_API_KEY` in the root `.env` file. It is read only by Node and is ignored by Git. Never put it in a `VITE_` variable or frontend code. Optionally set `OPENAI_MODEL` and `PORT` (defaults: `gpt-6.2-sol` and `3001`). `.env.example` contains placeholders only.

## Tests

Run `npm test`. Tests mock the model output and cover valid and invalid recommendations, malformed output, request failure/timeout rejection, and the original deterministic journey routing. No API key or live OpenAI request is needed.

## Project files

- `src/Journey.jsx` — journey state, accessible controls, AI status, fallback.
- `src/data/journey.json` — fixed journey content and routes.
- `src/lib/journey.js` — deterministic routing and allowed destinations.
- `server/index.js` — Express endpoint and input validation.
- `server/recommendation.js` — OpenAI Responses API request and output validation.
