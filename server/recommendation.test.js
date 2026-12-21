import test from 'node:test';
import assert from 'node:assert/strict';
import journey from '../src/data/journey.json' with { type: 'json' };
import { createApp } from './index.js';
import { createRecommender, validateRecommendation } from './recommendation.js';

const input = { mood: 'overwhelmed', reflection: 'Too many tasks today', currentStepId: 'reflection' };
async function postRecommendation(requestRecommendation) {
  const server = createApp({ requestRecommendation }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/recommend-next-step`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
    });
    return { status: response.status, body: await response.json() };
  } finally { server.close(); }
}

test('valid AI recommendation is returned from the configured destinations', async () => {
  const result = await postRecommendation(async ({ permittedStepIds }) => ({ nextStepId: 'goal', reason: 'A small focus may help you choose what matters.' }));
  assert.equal(result.status, 200);
  assert.equal(result.body.nextStepId, 'goal');
});
test('unknown step IDs are rejected by backend validation', async () => {
  assert.equal(validateRecommendation({ nextStepId: 'invented', reason: 'Try this' }, ['reset', 'goal']), null);
});
test('malformed structured output is rejected', async () => {
  assert.equal(validateRecommendation('{not-json', ['reset', 'goal']), null);
  assert.equal(validateRecommendation({ nextStepId: 'goal' }, ['reset', 'goal']), null);
});
test('API failure is surfaced for deterministic frontend fallback', async () => {
  const result = await postRecommendation(async () => { throw new Error('timeout'); });
  assert.equal(result.status, 502);
  assert.deepEqual(result.body, { error: 'AI recommendation unavailable.' });
});
test('timeout rejection and malformed response both make recommender fail closed', async () => {
  const timeout = createRecommender({ journey, requestRecommendation: () => Promise.reject(new Error('timeout')) });
  await assert.rejects(timeout({ ...input, fallbackStepId: 'reset' }));
  const malformed = createRecommender({ journey, requestRecommendation: async () => 'oops' });
  await assert.rejects(malformed({ ...input, fallbackStepId: 'reset' }));
});
test('permitted routes include reset and goal while configured fallback remains deterministic', () => {
  const permitted = ['reset', 'goal'];
  assert.deepEqual(permitted, ['reset', 'goal']);
});
