/** Return a valid step by ID, or null when the reference is missing. */
export function findStep(journey, stepId) {
  return journey.steps.find((step) => step.id === stepId) ?? null;
}

/** Resolve branches in declaration order, then use the current step's default. */
export function resolveNextStep(journey, currentStepId, answers) {
  const currentStep = findStep(journey, currentStepId);
  if (!currentStep) return { stepId: null, error: `Unknown step: ${currentStepId}` };

  const branch = journey.branches?.find((rule) => {
    return rule.fromStepId === currentStepId && answers[rule.when.answerKey] === rule.when.equals;
  });
  const selectedOption = currentStep.type === 'choice'
    ? currentStep.options.find((option) => option.value === answers[currentStep.answerKey])
    : null;
  const nextStepId = branch?.nextStepId ?? selectedOption?.nextStepId ?? currentStep.nextStepId ?? null;
  if (nextStepId !== null && !findStep(journey, nextStepId)) {
    return { stepId: null, error: `Unknown next step: ${nextStepId}` };
  }
  return { stepId: nextStepId, error: null };
}

/** Return configured destinations from a step, including branch and choice routes. */
export function getPermittedNextStepIds(journey, currentStepId) {
  const step = findStep(journey, currentStepId);
  if (!step) return [];
  const ids = [step.nextStepId, ...(step.options ?? []).map((option) => option.nextStepId),
    ...(journey.branches ?? []).filter((branch) => branch.fromStepId === currentStepId).map((branch) => branch.nextStepId)];
  return [...new Set(ids.filter((id) => typeof id === 'string' && findStep(journey, id)))];
}

export function validateAnswer(step, value) {
  if (step.type === 'choice') return step.options.some((option) => option.value === value);
  if (step.type === 'text') return typeof value === 'string' && value.trim().length > 0;
  return true;
}
