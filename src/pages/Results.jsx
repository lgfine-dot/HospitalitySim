import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { findScenarioById } from '../data/scenarioStore';
import gmBenchmarks from '../data/gmBenchmarks';
import ScoreDisplay from '../components/ScoreDisplay';

const outcomeStyles = {
  good: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    badge: 'bg-green-100 text-green-800',
    label: 'Strong choice',
  },
  neutral: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    badge: 'bg-amber-100 text-amber-800',
    label: 'Mixed outcome',
  },
  bad: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    badge: 'bg-red-100 text-red-800',
    label: 'Weak choice',
  },
};

function getPerformanceSummary(overallPct) {
  if (overallPct >= 80) {
    return 'Exceptional leadership under pressure. Your decisions reflect strong instincts across all three dimensions.';
  }
  if (overallPct >= 60) {
    return "Solid performance with room to grow. Some strong instincts — a few moments where a different approach would have improved outcomes.";
  }
  return "A challenging run. Review the debrief below and consider which decisions you'd approach differently on a second attempt.";
}

function colorForPct(pct) {
  if (pct >= 80) return { text: 'text-green-700', bg: 'bg-green-50', border: 'border-green-200', ring: 'ring-green-500' };
  if (pct >= 60) return { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', ring: 'ring-amber-500' };
  return { text: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200', ring: 'ring-red-500' };
}

export default function Results() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const scenario = findScenarioById(id);

  // Try router state first, then fall back to localStorage
  const routerState = location.state;
  const storageKey = `hospitality-sim-results-${id}`;
  const savedState = !routerState ? (() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })() : null;

  const state = routerState || savedState;

  // Persist to localStorage when arriving with fresh router state
  useEffect(() => {
    if (routerState && scenario) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(routerState));
      } catch { /* ignore quota errors */ }
    }
  }, [routerState, storageKey, scenario]);

  useEffect(() => {
    document.title = scenario
      ? `HospitalitySim — Results`
      : 'HospitalitySim';
  }, [scenario]);

  const [openAccordion, setOpenAccordion] = useState(null);
  const [showBenchmark, setShowBenchmark] = useState(false);

  // Trigger benchmark reveal after a delay
  useEffect(() => {
    if (scenario && state) {
      const timer = setTimeout(() => setShowBenchmark(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [scenario, state]);

  if (!scenario || !state) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h2 className="font-heading text-2xl font-bold mb-4">No results available</h2>
        <button onClick={() => navigate('/')} className="text-amber font-medium hover:underline">
          Return home
        </button>
      </div>
    );
  }

  const { selections, scores, startTime, endTime } = state;
  const numDecisions = scenario.decisions.length;
  const maxPerDimension = numDecisions * 9;
  const labels = ['A', 'B', 'C', 'D'];

  // Per-dimension percentages
  const dimensionPcts = scenario.scoreLabels.map((_, i) =>
    Math.round(((scores[i] || 0) / maxPerDimension) * 100)
  );

  // Overall = average of the three dimension percentages
  const overallPct = Math.round(dimensionPcts.reduce((a, b) => a + b, 0) / dimensionPcts.length);
  const overallColor = colorForPct(overallPct);

  const elapsed = Math.round(((endTime || Date.now()) - (startTime || Date.now())) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      {/* 1. Header */}
      <h1 className="font-heading text-3xl md:text-4xl font-bold mb-1 tracking-tight">
        Your results
      </h1>
      <p className="text-charcoal/50 mb-2">{scenario.title}</p>
      <p className="text-xs text-charcoal/40 mb-10">
        Completed in {minutes > 0 ? `${minutes}m ` : ''}{seconds}s
      </p>

      {/* 2. Dimension score cards */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        {scenario.scoreLabels.map((label, i) => {
          const pct = dimensionPcts[i];
          const c = colorForPct(pct);
          return (
            <div
              key={label}
              className={`rounded-xl border ${c.border} ${c.bg} p-5 text-center`}
            >
              <span className={`font-heading text-3xl font-bold ${c.text}`}>{pct}%</span>
              <p className="text-sm text-charcoal/60 mt-1 font-medium">{label}</p>
              <p className="text-xs text-charcoal/40 mt-0.5">{scores[i]}/{maxPerDimension} pts</p>
            </div>
          );
        })}
      </div>

      {/* 3. Overall score card */}
      <div className={`rounded-xl border ${overallColor.border} ${overallColor.bg} p-6 text-center mb-6`}>
        <span className={`font-heading text-5xl font-bold ${overallColor.text}`}>{overallPct}%</span>
        <p className="text-sm text-charcoal/60 mt-1 font-medium">Overall performance</p>
      </div>

      {/* 4. Performance summary */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-10">
        <p className="text-sm text-charcoal/70 leading-relaxed">
          {getPerformanceSummary(overallPct)}
        </p>
      </div>

      {/* 5. Benchmark comparison — animated reveal */}
      {showBenchmark && (() => {
        const bm = gmBenchmarks[Number(id)];
        if (!bm) return null;

        const beats = [];
        const gaps = [];
        dimensionPcts.forEach((pct, i) => {
          const gmAvg = bm.dimensions[i]?.benchmark;
          if (gmAvg && pct >= gmAvg) beats.push(scenario.scoreLabels[i]);
          else if (gmAvg) gaps.push(scenario.scoreLabels[i]);
        });

        let insightText = '';
        if (beats.length === dimensionPcts.length) {
          insightText = `Outstanding — you outperformed practicing GMs across all dimensions. This level of judgment is rare among early-career professionals.`;
        } else if (beats.length > 0 && gaps.length > 0) {
          insightText = `You outperformed practicing GMs on ${beats.join(' and ')} but have room to grow on ${gaps.join(' and ')} — the dimension${gaps.length > 1 ? 's' : ''} where most managers-in-training lag behind seasoned professionals.`;
        } else {
          insightText = `Industry GMs scored higher across all dimensions on this scenario. This is common for early-career professionals — the gap narrows with experience and deliberate practice.`;
        }

        return (
          <div className="mb-10 animate-slide-up">
            <h2 className="font-heading text-xl font-semibold mb-2">How do you compare to industry professionals?</h2>
            <p className="text-xs text-charcoal/40 mb-4 italic">Industry benchmark based on responses from practicing hotel GMs and ownership executives</p>

            <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-4">
              {scenario.scoreLabels.map((label, i) => {
                const pct = dimensionPcts[i];
                const gmAvg = bm.dimensions[i]?.benchmark || 0;
                const beat = pct >= gmAvg;
                return (
                  <div key={label} className={`mb-4 last:mb-0 ${beat ? 'bg-green-50/50 -mx-2 px-2 py-1.5 rounded-lg' : ''}`}>
                    <p className="text-sm font-medium text-charcoal/70 mb-1.5">{label}</p>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-xs text-charcoal/50 w-10">You</span>
                      <div className="flex-1 h-3 bg-charcoal/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${beat ? 'bg-green-500' : 'bg-amber'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className={`text-xs font-semibold w-10 text-right ${beat ? 'text-green-700' : ''}`}>{pct}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-charcoal/50 w-10">GMs</span>
                      <div className="flex-1 h-3 bg-charcoal/5 rounded-full overflow-hidden">
                        <div className="h-full bg-charcoal/25 rounded-full transition-all duration-700" style={{ width: `${gmAvg}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-charcoal/40 w-10 text-right">{gmAvg}%</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-cream border-l-4 border-amber/40 pl-5 py-4 rounded-r-lg">
              <p className="text-sm text-charcoal/70 leading-relaxed">{insightText}</p>
            </div>
          </div>
        );
      })()}

      {/* 6. Decision review — accordion */}
      <div className="mb-10">
        <h2 className="font-heading text-xl font-semibold mb-4">Decision review</h2>
        <div className="space-y-3">
          {scenario.decisions.map((decision, i) => {
            const selectedIdx = selections[i];
            const option = decision.options[selectedIdx];
            const style = outcomeStyles[option.outcome] || outcomeStyles.neutral;
            const isOpen = openAccordion === i;

            return (
              <div
                key={decision.id}
                className="bg-white rounded-xl border border-charcoal/8 overflow-hidden"
              >
                <button
                  onClick={() => setOpenAccordion(isOpen ? null : i)}
                  className="w-full text-left px-5 py-4 flex items-center justify-between gap-3 hover:bg-charcoal/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex-shrink-0 text-sm font-semibold text-charcoal/50">
                      {i + 1}
                    </span>
                    <span className="text-sm font-medium text-charcoal/80 truncate">
                      {decision.question}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    <svg
                      className={`w-4 h-4 text-charcoal/30 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 border-t border-charcoal/5">
                    <div className="pt-4 mb-4">
                      <span className="text-xs text-charcoal/40 uppercase tracking-wider">
                        Your choice — Option {labels[selectedIdx]}
                      </span>
                      <p className="text-sm text-charcoal/70 mt-1">{option.text}</p>
                    </div>

                    <div className={`rounded-lg border ${style.border} ${style.bg} p-4`}>
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${style.badge}`}
                        >
                          {style.label}
                        </span>
                      </div>
                      <h4 className="font-heading text-base font-semibold mb-1.5">
                        {option.title}
                      </h4>
                      <p className="text-sm text-charcoal/70 leading-relaxed">
                        {option.detail}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. Instructor debrief */}
      <div className="rounded-xl border-l-4 border-amber/50 bg-charcoal/[0.03] p-6 mb-10">
        <h2 className="font-heading text-xl font-semibold mb-3">{scenario.debrief.title}</h2>
        <p className="text-sm text-charcoal/70 leading-relaxed">{scenario.debrief.body}</p>
      </div>

      {/* 8. Action buttons */}
      <div className="flex flex-wrap gap-4">
        <Link
          to={`/scenario/${scenario.id}`}
          className="px-6 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm"
        >
          Try again
        </Link>
        <Link
          to="/"
          className="px-6 py-2.5 border border-charcoal/15 text-charcoal/70 font-semibold rounded-lg hover:bg-charcoal/5 transition-colors text-sm"
        >
          Choose another scenario
        </Link>
      </div>
    </div>
  );
}
