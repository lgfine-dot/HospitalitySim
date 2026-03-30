import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { findScenarioById } from '../data/scenarioStore';
import { saveSession, getStudentName, setStudentName } from '../data/sessionStore';
import { getBranchingModifier } from '../data/branchingData';
import DecisionOption from '../components/DecisionOption';
import OutcomePanel from '../components/OutcomePanel';
import ProgressBar from '../components/ProgressBar';
import SocialPostCard from '../components/SocialPostCard';

export default function ScenarioPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scenario = findScenarioById(id);

  const [phase, setPhase] = useState('intro');
  const [nameInput, setNameInput] = useState(getStudentName());
  const [studentName, setStudentNameLocal] = useState(getStudentName());
  const [decisionIndex, setDecisionIndex] = useState(0);
  const [selections, setSelections] = useState([]);
  const [runningScores, setRunningScores] = useState([0, 0, 0]);
  const [startTime] = useState(Date.now());

  useEffect(() => {
    if (scenario) {
      document.title = `HospitalitySim — ${scenario.title}`;
    }
  }, [scenario]);

  if (!scenario) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h2 className="font-heading text-2xl font-bold mb-4">Scenario not found</h2>
        <button onClick={() => navigate('/')} className="text-amber font-medium hover:underline">
          Return home
        </button>
      </div>
    );
  }

  const decision = scenario.decisions[decisionIndex];
  const currentSelection = selections[decisionIndex];
  const labels = ['A', 'B', 'C', 'D'];

  function handleSelect(optionIndex) {
    const option = decision.options[optionIndex];
    const newSelections = [...selections, optionIndex];
    const newScores = runningScores.map((s, i) => s + option.scores[i]);
    setSelections(newSelections);
    setRunningScores(newScores);
    setPhase('outcome');
  }

  function handleNameSubmit() {
    const trimmed = nameInput.trim();
    setStudentNameLocal(trimmed);
    if (trimmed) setStudentName(trimmed);
    setPhase('decision');
  }

  function handleNext() {
    if (decisionIndex + 1 < scenario.decisions.length) {
      setDecisionIndex(decisionIndex + 1);
      setPhase('decision');
    } else {
      const endTime = Date.now();
      saveSession({
        scenarioId: scenario.id,
        studentName,
        selections,
        scores: runningScores,
        dimensionLabels: scenario.scoreLabels,
      });
      navigate(`/results/${scenario.id}`, {
        state: { selections, scores: runningScores, startTime, endTime },
      });
    }
  }

  // Property name and description split on " — "
  const [propertyName, propertyDesc] = scenario.property.includes('—')
    ? scenario.property.split('—').map((s) => s.trim())
    : [scenario.property, ''];

  // Intro screen
  if (phase === 'intro') {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-12">
        <span
          className="inline-block text-xs font-semibold uppercase tracking-widest mb-6 px-3 py-1 rounded-full"
          style={{ backgroundColor: scenario.accentColor + '18', color: scenario.accentColor }}
        >
          {scenario.badge}
        </span>
        <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold mb-3 tracking-tight">
          {scenario.title}
        </h1>
        <p className="text-sm text-charcoal/50 mb-8">{scenario.subtitle}</p>

        {/* Enhanced property card */}
        <div className="bg-white rounded-xl border border-charcoal/8 p-6 mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-heading font-bold text-sm"
              style={{ backgroundColor: scenario.accentColor }}
            >
              {scenario.protagonist.split(' ').map((w) => w[0]).join('')}
            </div>
            <div>
              <p className="font-semibold leading-tight">{scenario.protagonist}</p>
              <p className="text-sm text-charcoal/60">{scenario.role}</p>
            </div>
          </div>

          {/* Decorative divider */}
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-charcoal/8" />
            <span className="text-charcoal/20 text-xs">&#9670;</span>
            <div className="flex-1 h-px bg-charcoal/8" />
          </div>

          <div>
            <p className="font-semibold text-sm">{propertyName}</p>
            {propertyDesc && (
              <p className="text-sm text-charcoal/60 mt-0.5">{propertyDesc}</p>
            )}
          </div>
        </div>

        {scenario.socialPost && (
          <SocialPostCard post={scenario.socialPost} accentColor={scenario.accentColor} />
        )}

        <div className="bg-cream border-l-4 border-amber/40 pl-5 py-4 mb-10">
          <p className="text-charcoal/70 leading-relaxed text-sm sm:text-base">{scenario.intro}</p>
        </div>

        <button
          onClick={() => setPhase('name')}
          className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Begin
        </button>
      </div>
    );
  }

  // Name prompt screen
  if (phase === 'name') {
    return (
      <div className="max-w-md mx-auto px-6 py-16 sm:py-20">
        <h2 className="font-heading text-2xl font-semibold mb-2">Before you begin</h2>
        <p className="text-sm text-charcoal/60 mb-6">
          Enter your name so your instructor can identify your results. You can also continue anonymously.
        </p>
        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          placeholder="Your name (optional)"
          className="w-full px-4 py-3 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30 mb-4"
          onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
          autoFocus
        />
        <button
          onClick={handleNameSubmit}
          className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Start scenario
        </button>
      </div>
    );
  }

  // Compute branching modifier for current decision
  const branchingText = getBranchingModifier(scenario.id, decisionIndex, selections, scenario);

  // Decision screen
  if (phase === 'decision') {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-12">
        <ProgressBar current={decisionIndex} total={scenario.decisions.length} />
        <div className="mt-8 mb-6">
          {branchingText && (
            <div className="bg-amber/5 border border-amber/20 rounded-lg px-5 py-3 mb-4 animate-slide-up">
              <p className="text-sm text-amber-800 leading-relaxed italic">{branchingText}</p>
            </div>
          )}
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

  // Outcome screen
  if (phase === 'outcome') {
    const selectedOption = decision.options[currentSelection];
    const isLast = decisionIndex + 1 >= scenario.decisions.length;
    return (
      <div className="max-w-3xl mx-auto px-6 py-10 sm:py-12">
        <ProgressBar current={decisionIndex} total={scenario.decisions.length} />
        <div className="mt-8">
          <div className="bg-charcoal/[0.03] rounded-lg border border-charcoal/8 p-4 mb-6">
            <span className="text-xs text-charcoal/40 uppercase tracking-wider">You selected</span>
            <p className="text-sm font-medium mt-1">{selectedOption.text}</p>
          </div>
          <OutcomePanel option={selectedOption} selectedLabel={labels[currentSelection]} />
          <div className="mt-8">
            <button
              onClick={handleNext}
              className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
            >
              {isLast ? 'See results' : 'Next decision'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
