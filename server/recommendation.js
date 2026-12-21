import OpenAI from 'openai';
import { getPermittedNextStepIds } from '../src/lib/journey.js';

export const recommendationSchema = {
  type: 'object', additionalProperties: false, required: ['nextStepId', 'reason'],
  properties: { nextStepId: { type: 'string' }, reason: { type: 'string' } },
};

export function validateRecommendation(raw, permittedStepIds) {
  let value;
  try { value = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (!permittedStepIds.includes(value.nextStepId) || typeof value.reason !== 'string') return null;
  const reason = value.reason.trim().slice(0, 180);
  if (!reason) return null;
  return { nextStepId: value.nextStepId, reason };
}

export function createRecommender({ journey, requestRecommendation }) {
  return async ({ mood, reflection, currentStepId, fallbackStepId }) => {
    const permittedStepIds = getPermittedNextStepIds(journey, currentStepId);
    if (!permittedStepIds.includes(fallbackStepId)) throw new Error('Invalid configured fallback');
    const raw = await requestRecommendation({ mood, reflection, permittedStepIds });
    const recommendation = validateRecommendation(raw, permittedStepIds);
    if (!recommendation) throw new Error('Invalid recommendation');
    return recommendation;
  };
}

export function createOpenAIRequest({ apiKey, model = process.env.OPENAI_MODEL || 'gpt-6.2-sol', timeoutMs = 8000 }) {
  if (!apiKey) return null;
  const client = new OpenAI({ apiKey, timeout: timeoutMs, maxRetries: 0 });
  return async ({ mood, reflection, permittedStepIds }) => {
    const response = await client.responses.create({
      model,
      instructions: 'You suggest a gentle next coaching step. Do not diagnose or make medical claims. Return only the requested structured object. The reason must be short, nonjudgmental, and grounded in the provided details.',
      input: JSON.stringify({ mood, reflection, permittedStepIds }),
      text: { format: { type: 'json_schema', name: 'coaching_recommendation', strict: true, schema: recommendationSchema } },
    });
    return response.output_text;
  };
}
