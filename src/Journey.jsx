import { useMemo, useState } from 'react';
import { findStep, getPermittedNextStepIds, resolveNextStep, validateAnswer } from './lib/journey.js';

export default function Journey({ config }) {
  const [stepId, setStepId] = useState(config.startStepId);
  const [answers, setAnswers] = useState({});
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [recommendationStatus, setRecommendationStatus] = useState(null);
  const step = findStep(config, stepId);
  const progress = useMemo(() => {
    const journeySteps = config.steps.filter((item) => item.type !== 'exercise');
    const position = journeySteps.findIndex((item) => item.id === stepId);
    return stepId === 'reset' ? 0.6 : position < 0 ? 1 : (position + 1) / journeySteps.length;
  }, [config.steps, stepId]);

  function continueTo(nextId, nextAnswers = answers) {
    if (nextId === null) {
      setStepId(null);
      setError('');
      return;
    }
    if (!findStep(config, nextId)) {
      setError(`This journey refers to a missing step (“${nextId}”). Please restart to continue.`);
      return;
    }
    setStepId(nextId);
    setDraft(nextAnswers[findStep(config, nextId)?.answerKey] ?? '');
    setError('');
  }

  async function submitAnswer(value) {
    if (!step || !validateAnswer(step, value)) {
      setError(step?.type === 'choice' ? 'Please choose an option to continue.' : 'Add a few words before continuing.');
      return;
    }
    const nextAnswers = { ...answers, [step.answerKey]: value };
    setAnswers(nextAnswers);
    const result = resolveNextStep(config, step.id, nextAnswers);
    if (result.error) setError(`${result.error}. Please restart to continue.`);
    else if (step.id === 'reflection') {
      setRecommendationStatus({ state: 'analysing' });
      try {
        const response = await fetch('/api/recommend-next-step', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mood: nextAnswers.feeling, reflection: value, currentStepId: step.id,
            permittedStepIds: getPermittedNextStepIds(config, step.id) }),
        });
        if (!response.ok) throw new Error('Unavailable');
        const recommendation = await response.json();
        if (!getPermittedNextStepIds(config, step.id).includes(recommendation.nextStepId) || typeof recommendation.reason !== 'string') throw new Error('Invalid');
        setRecommendationStatus({ state: 'recommended', reason: recommendation.reason });
        continueTo(recommendation.nextStepId, nextAnswers);
      } catch {
        setRecommendationStatus({ state: 'fallback' });
        continueTo(result.stepId, nextAnswers);
      }
    } else continueTo(result.stepId, nextAnswers);
  }

  function restart() {
    setAnswers({});
    setDraft('');
    setError('');
    setStepId(config.startStepId);
    setRecommendationStatus(null);
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); restart(); }} aria-label="Mila home, restart journey">
          <span className="brand-mark" aria-hidden="true">m</span><span>mila</span>
        </a>
        <span className="topbar-note">A little space to reflect</span>
      </header>

      <section className="journey-wrap" aria-live="polite">
        {recommendationStatus?.state === 'analysing' && <p className="ai-status" role="status">Analysing your reflection…</p>}
        {recommendationStatus?.state === 'recommended' && <aside className="ai-status"><strong>AI recommendation</strong><br /><span>Why this step was suggested: {recommendationStatus.reason}</span></aside>}
        {recommendationStatus?.state === 'fallback' && <p className="ai-status" role="status">Rule-based fallback: the usual journey route is being used because AI is unavailable.</p>}
        {step ? (
          <article className="journey-card" key={step.id}>
            <div className="progress-row"><span>{step.eyebrow}</span><span>{Math.round(progress * 100)}%</span></div>
            <div className="progress-track" role="progressbar" aria-label="Journey progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress * 100)}><span style={{ width: `${progress * 100}%` }} /></div>
            <div className="step-content">
              <h1>{step.prompt}</h1>
              <p className="helper">{step.helper}</p>
              {step.type === 'choice' && <div className="choice-list" aria-label="Choose how you are feeling">{step.options.map((option) => <button className="choice-button" key={option.value} type="button" onClick={() => submitAnswer(option.value)}><span>{option.label}</span><span aria-hidden="true">↗</span></button>)}</div>}
              {step.type === 'text' && <form onSubmit={(event) => { event.preventDefault(); submitAnswer(draft); }}><label className="visually-hidden" htmlFor={`${step.id}-answer`}>{step.prompt}</label><textarea id={`${step.id}-answer`} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={step.placeholder} rows="3" maxLength="500" /><div className="form-footer"><span>{draft.length}/500</span><button className="primary-button" type="submit">Continue <span aria-hidden="true">→</span></button></div></form>}
              {step.type === 'exercise' && <><ol className="exercise-list">{step.items.map((item) => <li key={item}><span aria-hidden="true">✳</span>{item}</li>)}</ol><button className="primary-button exercise-continue" type="button" onClick={() => continueTo(step.nextStepId)}>I’m ready <span aria-hidden="true">→</span></button></>}
              {error && <p className="error-message" role="alert">{error}</p>}
            </div>
            <div className="card-footnote"><span aria-hidden="true">♡</span> Take what you need from this moment.</div>
          </article>
        ) : stepId !== null ? (
          <article className="journey-card" role="alert">
            <p className="eyebrow">JOURNEY SETUP</p>
            <h1>This step isn’t available.</h1>
            <p className="helper">The journey configuration refers to a missing step. Restart to try again.</p>
            <button type="button" className="restart-button" onClick={restart}>Restart journey <span aria-hidden="true">↻</span></button>
          </article>
        ) : (
          <article className="journey-card completion-card">
            <div className="completion-icon" aria-hidden="true">✳</div>
            <p className="eyebrow">A MOMENT WELL SPENT</p>
            <h1>You’ve made space<br />for what matters.</h1>
            <p className="helper completion-intro">Your next small step is ready when you are.</p>
            <div className="summary-box"><span className="summary-label">YOUR NEXT ACTION</span><p>{answers.action}</p></div>
            {answers.goal && <p className="goal-note">Moving toward: {answers.goal}</p>}
            <button type="button" className="restart-button" onClick={restart}>Start a new check-in <span aria-hidden="true">↻</span></button>
          </article>
        )}
      </section>
      <footer className="page-footer">A gentle reminder: progress can be small.</footer>
    </main>
  );
}
