import test from 'node:test';
import assert from 'node:assert/strict';
import journey from '../data/journey.json' with { type: 'json' };
import { findStep, resolveNextStep, validateAnswer } from './journey.js';

test('overwhelmed reflection branches to the reset exercise', () => {
  assert.deepEqual(resolveNextStep(journey, 'reflection', { feeling: 'overwhelmed' }), { stepId: 'reset', error: null });
});
test('other feelings continue from reflection to goal', () => {
  for (const feeling of ['good', 'stuck']) assert.equal(resolveNextStep(journey, 'reflection', { feeling }).stepId, 'goal');
});
test('missing step references return a useful error', () => {
  assert.match(resolveNextStep(journey, 'missing', {}).error, /Unknown step/);
});
test('answer validation accepts defined choices and non-empty text only', () => {
  assert.equal(validateAnswer(findStep(journey, 'check-in'), 'good'), true);
  assert.equal(validateAnswer(findStep(journey, 'check-in'), 'other'), false);
  assert.equal(validateAnswer(findStep(journey, 'goal'), '   '), false);
  assert.equal(validateAnswer(findStep(journey, 'goal'), 'Take a walk'), true);
});
test('a configured destination that does not exist returns an error', () => {
  const brokenJourney = { ...journey, steps: journey.steps.map((step) => step.id === 'action' ? { ...step, nextStepId: 'missing' } : step) };
  assert.match(resolveNextStep(brokenJourney, 'action', {}).error, /Unknown next step/);
});

test('the last step ends the journey', () => {
  assert.equal(resolveNextStep(journey, 'action', { feeling: 'good' }).stepId, null);
});

test('all check-in choices lead to reflection', () => {
  const checkIn = findStep(journey, 'check-in');
  for (const option of checkIn.options) {
    assert.equal(resolveNextStep(journey, checkIn.id, { feeling: option.value }).stepId, 'reflection');
  }
});
