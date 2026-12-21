import 'dotenv/config';
import express from 'express';
import journey from '../src/data/journey.json' with { type: 'json' };
import { createOpenAIRequest, createRecommender } from './recommendation.js';
import { findStep, resolveNextStep } from '../src/lib/journey.js';
import { pathToFileURL } from 'node:url';

export function createApp({ requestRecommendation = createOpenAIRequest({ apiKey: process.env.OPENAI_API_KEY }) } = {}) {
  const app = express();
  app.use(express.json({ limit: '4kb' }));
  app.post('/api/recommend-next-step', async (req, res) => {
    const { mood, reflection, currentStepId } = req.body ?? {};
    if (typeof mood !== 'string' || mood.length > 40 || typeof reflection !== 'string' || reflection.length > 500 || !findStep(journey, currentStepId)) {
      return res.status(400).json({ error: 'Invalid recommendation input.' });
    }
    const answers = { feeling: mood };
    const fallbackStepId = resolveNextStep(journey, currentStepId, answers).stepId;
    if (!fallbackStepId) return res.status(400).json({ error: 'No next step is configured.' });
    if (!requestRecommendation) return res.status(503).json({ error: 'AI recommendation unavailable.' });
    try {
      const recommend = createRecommender({ journey, requestRecommendation });
      return res.json(await recommend({ mood, reflection, currentStepId, fallbackStepId }));
    } catch {
      return res.status(502).json({ error: 'AI recommendation unavailable.' });
    }
  });
  return app;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT || 3001);
  createApp().listen(port, '127.0.0.1', () => console.log(`Mila API listening on http://127.0.0.1:${port}`));
}
