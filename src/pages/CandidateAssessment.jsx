import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { validateInvitation, updateInvitationStatus, saveHiringScenarioResult } from '../data/hiringStore';
import { findScenarioById } from '../data/scenarioStore';
import DecisionOption from '../components/DecisionOption';
import ProgressBar from '../components/ProgressBar';

// ─── Expired / Completed / Not Found states ───

function ErrorState({ reason, invitation }) {
  if (reason === 'expired') {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-charcoal/5 flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-charcoal/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="font-heading text-2xl font-bold mb-3">This assessment link has expired</h1>
        <p className="text-sm text-charcoal/50 leading-relaxed mb-6">
          The invitation from {invitation?.company || 'the company'} is no longer active.
          Please contact your hiring manager for a new assessment link.
        </p>
        {invitation?.company && (
          <p className="text-xs text-charcoal/30">
            Assessment for: {invitation.roleTitle} at {invitation.company}
          </p>
        )}
      </div>
    );
  }

  if (reason === 'completed') {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="font-heading text-2xl font-bold mb-3">You have already completed this assessment</h1>
        <p className="text-sm text-charcoal/50 leading-relaxed">
          Your results have been submitted to {invitation?.company || 'the company'}.
          They will be in touch regarding next steps.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-6 py-20 text-center">
      <h1 className="font-heading text-2xl font-bold mb-3">Assessment not found</h1>
      <p className="text-sm text-charcoal/50">
        This link is not valid. Please check with your hiring manager.
      </p>
    </div>
  );
}

// ─── Completion Screen ───

function CompletionScreen({ invitation }) {
  return (
    <div className="max-w-lg mx-auto px-6 py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mx-auto mb-6">
        <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="font-heading text-2xl font-bold mb-3 tracking-tight">
        Your assessment is complete
      </h1>
      <p className="text-charcoal/50 leading-relaxed mb-4">
        Thank you for your time, {invitation.candidateName}.
      </p>
      <p className="text-sm text-charcoal/50 leading-relaxed">
        {invitation.company} will be in touch regarding next steps.
      </p>
      <div className="mt-10 pt-6 border-t border-charcoal/8">
        <p className="text-xs text-charcoal/30">
          Powered by HospitalitySim — Leadership assessment for hospitality
        </p>
      </div>
    </div>
  );
}

// ─── Main Assessment Component ───

export default function CandidateAssessment() {
  const { token } = useParams();

  const [validationResult, setValidationResult] = useState(null);
  const [phase, setPhase] = useState('loading'); // loading | welcome | playing | between | complete
  const [currentScenarioIdx, setCurrentScenarioIdx] = useState(0);
  const [decisionIndex, setDecisionIndex] = useState(0);
  const [selections, setSelections] = useState([]);
  const [runningScores, setRunningScores] = useState([0, 0, 0]);
  const [scenarioStartTime, setScenarioStartTime] = useState(null);

  // Validate token on mount
  useEffect(() => {
    const result = validateInvitation(token);
    setValidationResult(result);
    if (result.valid) {
      setPhase('welcome');
    } else {
      setPhase('error');
    }
  }, [token]);

  useEffect(() => {
    document.title = 'HospitalitySim — Leadership Assessment';
  }, []);

  const invitation = validationResult?.invitation;

  // Resolve scenarios
  const assignedScenarios = useMemo(() => {
    if (!invitation) return [];
    return invitation.scenarioIds.map((id) => findScenarioById(id)).filter(Boolean);
  }, [invitation]);

  const currentScenario = assignedScenarios[currentScenarioIdx] || null;
  const totalScenarios = assignedScenarios.length;
  const decision = currentScenario?.decisions?.[decisionIndex];
  const labels = ['A', 'B', 'C', 'D'];

  // Start the assessment
  function handleBegin() {
    updateInvitationStatus(token, 'in_progress');
    setScenarioStartTime(Date.now());
    setPhase('playing');
  }

  // Handle option selection
  function handleSelect(optionIndex) {
    const option = decision.options[optionIndex];
    setSelections((prev) => [...prev, optionIndex]);
    setRunningScores((prev) => prev.map((s, i) => s + option.scores[i]));
    setPhase('outcome_brief');
  }

  // Move to next decision or finish scenario
  function handleNext() {
    if (decisionIndex + 1 < currentScenario.decisions.length) {
      setDecisionIndex((d) => d + 1);
      setPhase('playing');
    } else {
      // Scenario complete — save result
      const endTime = Date.now();
      saveHiringScenarioResult({
        invitationId: invitation.id,
        scenarioId: currentScenario.id,
        candidateName: invitation.candidateName,
        roleTitle: invitation.roleTitle,
        company: invitation.company,
        selections,
        scores: runningScores,
        dimensionLabels: currentScenario.scoreLabels,
        startTime: scenarioStartTime,
        endTime,
      });

      // Check if more scenarios
      if (currentScenarioIdx + 1 < totalScenarios) {
        setPhase('between');
      } else {
        // All done
        updateInvitationStatus(token, 'completed');
        setPhase('complete');
      }
    }
  }

  // Start next scenario
  function handleNextScenario() {
    setCurrentScenarioIdx((i) => i + 1);
    setDecisionIndex(0);
    setSelections([]);
    setRunningScores([0, 0, 0]);
    setScenarioStartTime(Date.now());
    setPhase('playing');
  }

  // ─── Render ───

  if (phase === 'loading') {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <p className="text-charcoal/40">Loading assessment...</p>
      </div>
    );
  }

  if (phase === 'error') {
    return <ErrorState reason={validationResult?.reason} invitation={invitation} />;
  }

  if (phase === 'complete') {
    return <CompletionScreen invitation={invitation} />;
  }

  // Welcome screen
  if (phase === 'welcome') {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12 sm:py-16">
        <div className="text-center mb-10">
          <p className="font-heading text-2xl font-bold text-charcoal tracking-tight mb-1">HospitalitySim</p>
          <p className="text-xs text-charcoal/30 uppercase tracking-widest">Leadership Assessment</p>
        </div>

        <div className="bg-white rounded-xl border border-charcoal/8 p-8 mb-8">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight mb-4">
            Welcome, {invitation.candidateName}
          </h1>

          <p className="text-charcoal/60 leading-relaxed mb-6">
            You've been invited to complete a leadership assessment for
            <span className="font-semibold text-charcoal"> {invitation.roleTitle}</span> at
            <span className="font-semibold text-charcoal"> {invitation.company}</span>.
          </p>

          <div className="bg-cream border-l-4 border-amber/40 pl-5 py-4 rounded-r-lg mb-6">
            <p className="text-sm text-charcoal/70 leading-relaxed">
              This assessment places you in realistic hospitality leadership scenarios.
              There are no trick questions — we're interested in how you reason through complex situations.
            </p>
          </div>

          {/* Scenario list */}
          <div className="mb-6">
            <p className="text-sm font-semibold text-charcoal/60 mb-3">
              You will complete {totalScenarios} scenario{totalScenarios !== 1 ? 's' : ''}:
            </p>
            <div className="space-y-2">
              {assignedScenarios.map((sc, i) => (
                <div key={sc.id} className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-charcoal/[0.02] border border-charcoal/5">
                  <span className="w-6 h-6 rounded-full bg-amber/10 text-amber text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{sc.title}</p>
                    <p className="text-xs text-charcoal/40">~{sc.estimatedMinutes || 15} minutes</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {invitation.message && (
            <div className="bg-charcoal/[0.02] rounded-lg p-4 mb-6">
              <p className="text-xs text-charcoal/40 mb-1">Message from {invitation.company}:</p>
              <p className="text-sm text-charcoal/60 italic leading-relaxed">{invitation.message}</p>
            </div>
          )}

          <p className="text-xs text-charcoal/40 mb-6">
            No account required. Your results will be shared with {invitation.company}.
          </p>

          <button
            onClick={handleBegin}
            className="w-full px-8 py-3.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-base"
          >
            Begin Assessment
          </button>
        </div>
      </div>
    );
  }

  // Between scenarios
  if (phase === 'between') {
    const nextScenario = assignedScenarios[currentScenarioIdx + 1];
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center">
        <div className="w-12 h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mx-auto mb-6">
          <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-heading text-2xl font-bold mb-3">
          Scenario {currentScenarioIdx + 1} of {totalScenarios} complete
        </h2>
        <p className="text-charcoal/50 mb-8">
          Next up: <span className="font-semibold text-charcoal">{nextScenario?.title}</span>
        </p>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {assignedScenarios.map((_, i) => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full ${
                i <= currentScenarioIdx ? 'bg-green-500' : i === currentScenarioIdx + 1 ? 'bg-amber' : 'bg-charcoal/10'
              }`}
            />
          ))}
        </div>

        <button
          onClick={handleNextScenario}
          className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Continue to next scenario
        </button>
      </div>
    );
  }

  // Scenario intro (first decision of each scenario)
  if (phase === 'playing' && decisionIndex === 0 && selections.length === 0 && currentScenario) {
    const [propertyName, propertyDesc] = (currentScenario.property || '').includes('—')
      ? currentScenario.property.split('—').map((s) => s.trim())
      : [currentScenario.property, ''];

    return (
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-12">
        {/* Scenario counter */}
        <div className="flex items-center gap-2 mb-6">
          <span className="text-xs text-charcoal/30 uppercase tracking-wider">
            Scenario {currentScenarioIdx + 1} of {totalScenarios}
          </span>
        </div>

        <span
          className="inline-block text-xs font-semibold uppercase tracking-widest mb-4 px-3 py-1 rounded-full"
          style={{ backgroundColor: (currentScenario.accentColor || '#378ADD') + '18', color: currentScenario.accentColor || '#378ADD' }}
        >
          Leadership Assessment
        </span>

        <h1 className="font-heading text-2xl sm:text-3xl font-bold mb-3 tracking-tight">
          {currentScenario.title}
        </h1>
        <p className="text-sm text-charcoal/50 mb-8">{currentScenario.subtitle}</p>

        <div className="bg-white rounded-xl border border-charcoal/8 p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-heading font-bold text-sm"
              style={{ backgroundColor: currentScenario.accentColor || '#378ADD' }}
            >
              {(currentScenario.protagonist || 'P').split(' ').map((w) => w[0]).join('')}
            </div>
            <div>
              <p className="font-semibold leading-tight">{currentScenario.protagonist}</p>
              <p className="text-sm text-charcoal/60">{currentScenario.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-charcoal/8" />
            <span className="text-charcoal/20 text-xs">&#9670;</span>
            <div className="flex-1 h-px bg-charcoal/8" />
          </div>
          <p className="font-semibold text-sm">{propertyName}</p>
          {propertyDesc && <p className="text-sm text-charcoal/60 mt-0.5">{propertyDesc}</p>}
        </div>

        {currentScenario.socialPost && (
          <div className="bg-charcoal/[0.03] rounded-xl border border-charcoal/8 p-5 mb-8">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-charcoal/10 flex items-center justify-center text-xs font-bold text-charcoal/50">
                {currentScenario.socialPost.handle?.[1] || 'U'}
              </div>
              <span className="text-sm font-medium text-charcoal/60">{currentScenario.socialPost.handle}</span>
            </div>
            <p className="text-sm text-charcoal/80 leading-relaxed mb-2">{currentScenario.socialPost.text}</p>
            <p className="text-xs text-charcoal/40">{currentScenario.socialPost.meta}</p>
          </div>
        )}

        <div className="bg-cream border-l-4 border-amber/40 pl-5 py-4 mb-10">
          <p className="text-charcoal/70 leading-relaxed text-sm sm:text-base">{currentScenario.intro}</p>
        </div>

        <button
          onClick={() => setPhase('playing_decision')}
          className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Begin
        </button>
      </div>
    );
  }

  // Decision screen (playing or playing_decision)
  if ((phase === 'playing' || phase === 'playing_decision') && decision && currentScenario) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-12">
        <div className="flex items-center gap-2 mb-4 text-xs text-charcoal/30">
          <span>Scenario {currentScenarioIdx + 1} of {totalScenarios}</span>
        </div>
        <ProgressBar current={decisionIndex} total={currentScenario.decisions.length} />
        <div className="mt-8 mb-6">
          <div className="border-l-4 border-amber/40 pl-5 py-3 mb-8">
            <p className="text-sm text-charcoal/70 leading-relaxed">{decision.situation}</p>
          </div>
          <h2 className="font-heading text-lg sm:text-xl md:text-2xl font-semibold mb-6">
            {decision.question}
          </h2>
          <div className="space-y-3">
            {decision.options.map((option, i) => (
              <DecisionOption key={i} option={option} index={i} onSelect={handleSelect} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Brief outcome confirmation (no scores, no detailed feedback)
  if (phase === 'outcome_brief' && decision && currentScenario) {
    const selectedIdx = selections[selections.length - 1];
    const selectedOption = decision.options[selectedIdx];
    const isLast = decisionIndex + 1 >= currentScenario.decisions.length;
    const isLastScenario = currentScenarioIdx + 1 >= totalScenarios;

    return (
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-12">
        <div className="flex items-center gap-2 mb-4 text-xs text-charcoal/30">
          <span>Scenario {currentScenarioIdx + 1} of {totalScenarios}</span>
        </div>
        <ProgressBar current={decisionIndex} total={currentScenario.decisions.length} />
        <div className="mt-8">
          <div className="bg-charcoal/[0.03] rounded-lg border border-charcoal/8 p-4 mb-6">
            <span className="text-xs text-charcoal/40 uppercase tracking-wider">Your choice</span>
            <p className="text-sm font-medium mt-1">{selectedOption.text}</p>
          </div>

          <div className="bg-white rounded-xl border border-charcoal/8 p-5">
            <p className="text-sm text-charcoal/70 leading-relaxed">
              Your response has been recorded. {isLast ? '' : 'The situation continues to evolve.'}
            </p>
          </div>

          <div className="mt-8">
            <button
              onClick={handleNext}
              className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
            >
              {isLast
                ? (isLastScenario ? 'Complete assessment' : 'Finish scenario')
                : 'Next decision'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
