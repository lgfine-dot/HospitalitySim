import { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { requireAdmin } from '../data/authStore';
import { getAllScenarios, findScenarioById } from '../data/scenarioStore';
import { getSessionsByScenario } from '../data/sessionStore';
import {
  getGmResponses,
  getGmResponsesByScenario,
  saveGmResponse,
  deleteGmResponse,
  getAggregatedBenchmark,
  getDecisionComparison,
} from '../data/gmBenchmarkStore';
import DecisionOption from '../components/DecisionOption';
import ProgressBar from '../components/ProgressBar';

const GM_TITLES = ['General Manager', 'Director of Operations', 'VP of Operations', 'Owner', 'Managing Director'];
const PROPERTY_TYPES = ['Luxury resort', 'Convention hotel', 'Boutique', 'Full-service urban', 'Management company', 'Ownership group'];
const optionLabels = ['A', 'B', 'C', 'D'];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Benchmark Entry Form with Embedded Player ───

function BenchmarkEntryForm({ onComplete }) {
  const scenarios = useMemo(() => getAllScenarios(), []);
  const [scenarioId, setScenarioId] = useState('');
  const [gmTitle, setGmTitle] = useState('');
  const [yearsExperience, setYearsExperience] = useState(15);
  const [propertyType, setPropertyType] = useState('');
  const [phase, setPhase] = useState('setup'); // setup | playing | confirm
  const [decisionIndex, setDecisionIndex] = useState(0);
  const [selections, setSelections] = useState([]);
  const [runningScores, setRunningScores] = useState([0, 0, 0]);

  const scenario = scenarioId ? findScenarioById(scenarioId) : null;
  const decision = scenario?.decisions?.[decisionIndex];

  function handleStartBenchmark() {
    if (!scenarioId || !gmTitle || !propertyType) return;
    setPhase('playing');
    setDecisionIndex(0);
    setSelections([]);
    setRunningScores([0, 0, 0]);
  }

  function handleSelect(optionIndex) {
    const option = decision.options[optionIndex];
    setSelections((prev) => [...prev, optionIndex]);
    setRunningScores((prev) => prev.map((s, i) => s + option.scores[i]));

    if (decisionIndex + 1 < scenario.decisions.length) {
      setDecisionIndex((d) => d + 1);
    } else {
      setPhase('confirm');
    }
  }

  function handleConfirm() {
    saveGmResponse({
      scenarioId: scenario.id,
      gmTitle,
      yearsExperience,
      propertyType,
      selections,
      scores: runningScores,
      dimensionLabels: scenario.scoreLabels,
    });
    setPhase('setup');
    setScenarioId('');
    setGmTitle('');
    setPropertyType('');
    onComplete();
  }

  // Setup form
  if (phase === 'setup') {
    return (
      <div className="bg-white rounded-xl border border-charcoal/8 p-6">
        <h3 className="font-heading text-lg font-semibold mb-4">Record GM Benchmark Response</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-charcoal/70 mb-1">Scenario</label>
            <select
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
            >
              <option value="">Select a scenario...</option>
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>{sc.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal/70 mb-1">GM Title</label>
            <div className="flex flex-wrap gap-1.5">
              {GM_TITLES.map((t) => (
                <button
                  key={t}
                  onClick={() => setGmTitle(t)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    gmTitle === t ? 'border-amber bg-amber/10 text-amber' : 'border-charcoal/10 text-charcoal/50 hover:border-charcoal/20'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal/70 mb-1">
              Years of experience: <span className="font-bold">{yearsExperience}</span>
            </label>
            <input
              type="range"
              min={3}
              max={40}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(Number(e.target.value))}
              className="w-full h-1.5 bg-charcoal/10 rounded-full appearance-none cursor-pointer accent-amber"
            />
            <div className="flex justify-between text-[10px] text-charcoal/30 mt-1">
              <span>3 yrs</span><span>20 yrs</span><span>40 yrs</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal/70 mb-1">Property Type</label>
            <div className="flex flex-wrap gap-1.5">
              {PROPERTY_TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setPropertyType(t)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    propertyType === t ? 'border-amber bg-amber/10 text-amber' : 'border-charcoal/10 text-charcoal/50 hover:border-charcoal/20'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleStartBenchmark}
            disabled={!scenarioId || !gmTitle || !propertyType}
            className="px-6 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-sm"
          >
            Begin Benchmark Assessment
          </button>
        </div>
      </div>
    );
  }

  // Playing — benchmark mode player (no scores visible)
  if (phase === 'playing' && scenario && decision) {
    return (
      <div className="bg-white rounded-xl border border-charcoal/8 p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
            Benchmark Mode
          </span>
          <span className="text-xs text-charcoal/40">{gmTitle} &middot; {yearsExperience} yrs &middot; {propertyType}</span>
        </div>

        <h3 className="font-heading text-lg font-semibold mb-1">{scenario.title}</h3>
        <ProgressBar current={decisionIndex} total={scenario.decisions.length} />

        <div className="mt-6">
          <div className="border-l-4 border-amber/40 pl-4 py-2 mb-6">
            <p className="text-sm text-charcoal/70 leading-relaxed">{decision.situation}</p>
          </div>
          <h4 className="font-heading text-base font-semibold mb-4">{decision.question}</h4>
          <div className="space-y-2">
            {decision.options.map((option, i) => (
              <DecisionOption key={i} option={option} index={i} onSelect={handleSelect} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Confirm
  if (phase === 'confirm' && scenario) {
    const maxPerDim = scenario.decisions.length * 9;
    const dimPcts = runningScores.map((s) => Math.round((s / maxPerDim) * 100));
    const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);

    return (
      <div className="bg-white rounded-xl border border-charcoal/8 p-6">
        <h3 className="font-heading text-lg font-semibold mb-4">Confirm Benchmark Response</h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className="font-heading text-2xl font-bold">{totalScore}%</span>
            <p className="text-xs text-charcoal/50">Overall</p>
          </div>
          {scenario.scoreLabels.map((label, i) => (
            <div key={label} className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
              <span className={`font-heading text-xl font-bold ${dimPcts[i] >= 80 ? 'text-green-700' : dimPcts[i] >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                {dimPcts[i]}%
              </span>
              <p className="text-xs text-charcoal/50">{label}</p>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 mb-5">
          {scenario.decisions.map((dec, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span className="text-charcoal/40 w-8">D{i + 1}</span>
              <span className={`px-1.5 py-0.5 rounded font-semibold ${
                dec.options[selections[i]]?.outcome === 'good' ? 'bg-green-100 text-green-700' :
                dec.options[selections[i]]?.outcome === 'bad' ? 'bg-red-100 text-red-700' :
                'bg-amber-100 text-amber-700'
              }`}>
                {optionLabels[selections[i]]}
              </span>
              <span className="text-charcoal/50">{dec.options[selections[i]]?.title}</span>
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button onClick={handleConfirm} className="px-6 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm">
            Confirm &amp; Save
          </button>
          <button onClick={() => { setPhase('setup'); }} className="px-6 py-2.5 border border-charcoal/15 text-charcoal/60 rounded-lg hover:bg-charcoal/5 transition-colors text-sm">
            Discard
          </button>
        </div>
      </div>
    );
  }

  return null;
}

// ─── Benchmark Dashboard ───

function BenchmarkDashboard() {
  const scenarios = useMemo(() => getAllScenarios(), []);
  const allResponses = useMemo(() => getGmResponses(), []);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
          <span className="font-heading text-3xl font-bold">{allResponses.length}</span>
          <p className="text-sm text-charcoal/50 mt-1">Total GM responses</p>
        </div>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
          <span className="font-heading text-3xl font-bold">
            {new Set(allResponses.map((r) => String(r.scenarioId))).size}
          </span>
          <p className="text-sm text-charcoal/50 mt-1">Scenarios with data</p>
        </div>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
          <span className="font-heading text-3xl font-bold text-green-700">
            {scenarios.filter((sc) => {
              const bm = getAggregatedBenchmark(sc.id);
              return bm && bm.isReady;
            }).length}
          </span>
          <p className="text-sm text-charcoal/50 mt-1">Benchmarks ready</p>
        </div>
      </div>

      {scenarios.map((sc) => {
        const bm = getAggregatedBenchmark(sc.id);
        const responses = getGmResponsesByScenario(sc.id);
        const studentSessions = getSessionsByScenario(sc.id);
        const comparison = getDecisionComparison(sc.id, studentSessions);

        // Score distribution
        const bands = { low: 0, mid: 0, high: 0 };
        responses.forEach((r) => {
          if (r.totalScore >= 80) bands.high++;
          else if (r.totalScore >= 60) bands.mid++;
          else bands.low++;
        });

        return (
          <div key={sc.id} className="bg-white rounded-xl border border-charcoal/8 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-heading text-base font-semibold">{sc.title}</h3>
                <p className="text-xs text-charcoal/40">{responses.length} GM response{responses.length !== 1 ? 's' : ''}</p>
              </div>
              {bm?.isReady ? (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-100">
                  Benchmark ready
                </span>
              ) : (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-charcoal/5 text-charcoal/40 border border-charcoal/10">
                  {responses.length}/5 responses
                </span>
              )}
            </div>

            {bm && (
              <div className="grid sm:grid-cols-4 gap-3 mb-4">
                <div className="text-center p-2 rounded-lg bg-charcoal/[0.02]">
                  <span className="font-heading text-lg font-bold">{bm.overall}%</span>
                  <p className="text-[10px] text-charcoal/40">Overall avg</p>
                </div>
                {bm.dimensions.map((d) => (
                  <div key={d.label} className="text-center p-2 rounded-lg bg-charcoal/[0.02]">
                    <span className="font-heading text-lg font-bold">{d.benchmark}%</span>
                    <p className="text-[10px] text-charcoal/40">{d.label}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Score distribution */}
            {responses.length > 0 && (
              <div className="flex items-end gap-4 h-16 mb-4">
                {[
                  { label: '0-59%', count: bands.low, color: 'bg-red-400' },
                  { label: '60-79%', count: bands.mid, color: 'bg-amber' },
                  { label: '80-100%', count: bands.high, color: 'bg-green-500' },
                ].map((band) => {
                  const maxBand = Math.max(bands.low, bands.mid, bands.high, 1);
                  return (
                    <div key={band.label} className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-[10px] font-semibold text-charcoal mb-0.5">{band.count}</span>
                      <div
                        className={`w-full max-w-[40px] ${band.color} rounded-t transition-all`}
                        style={{ height: `${Math.max((band.count / maxBand) * 100, band.count > 0 ? 8 : 0)}%` }}
                      />
                      <span className="text-[9px] text-charcoal/30 mt-1">{band.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Decision comparison: GM vs Students */}
            {comparison.length > 0 && studentSessions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-charcoal/40 uppercase tracking-wider mb-2">GM vs Student Choices</p>
                <div className="space-y-2">
                  {comparison.map((c, i) => (
                    <div key={i} className="text-xs">
                      <p className="text-charcoal/60 mb-1">D{i + 1}: {c.decision.question.slice(0, 60)}...</p>
                      <div className="flex gap-1">
                        {c.decision.options.map((opt, oi) => {
                          const gmPct = c.gmDistribution[oi];
                          const stuPct = c.studentDistribution[oi];
                          const isGmTop = oi === c.gmMostChosen;
                          const isStuTop = oi === c.studentMostChosen;
                          return (
                            <div key={oi} className="flex-1 text-center">
                              <span className={`block text-[10px] font-bold ${isGmTop ? 'text-purple-600' : 'text-charcoal/30'}`}>
                                {gmPct}%
                              </span>
                              <span className={`block text-[10px] ${isStuTop ? 'font-bold text-amber-600' : 'text-charcoal/20'}`}>
                                {stuPct}%
                              </span>
                              <span className="block text-[9px] text-charcoal/20">{optionLabels[oi]}</span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex gap-3 mt-0.5">
                        <span className="text-[9px] text-purple-500">GM</span>
                        <span className="text-[9px] text-amber-500">Students</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Individual responses */}
            {responses.length > 0 && (
              <details className="mt-3">
                <summary className="text-xs text-charcoal/40 cursor-pointer hover:text-charcoal/60">
                  View individual responses ({responses.length})
                </summary>
                <div className="mt-2 space-y-1">
                  {responses.map((r) => (
                    <div key={r.id} className="flex items-center justify-between text-xs py-1.5 border-b border-charcoal/5 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="text-charcoal/50">{r.gmTitle}</span>
                        <span className="text-charcoal/30">{r.yearsExperience} yrs</span>
                        <span className="text-charcoal/30">{r.propertyType}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{r.totalScore}%</span>
                        <button
                          onClick={() => { deleteGmResponse(r.id); window.location.reload(); }}
                          className="text-charcoal/20 hover:text-red-500"
                          title="Delete"
                        >
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Page ───

export default function BenchmarkAdmin() {
  const navigate = useNavigate();
  const user = requireAdmin();
  const [tab, setTab] = useState('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'HospitalitySim — GM Benchmark Admin';
  }, []);

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <span className="text-charcoal/60">Admin</span>
        <span>/</span>
        <span className="text-charcoal/60">GM Benchmarks</span>
      </div>

      <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-2">
        GM Benchmark Administration
      </h1>
      <p className="text-sm text-charcoal/50 mb-6">
        Record benchmark responses from practicing GMs and industry executives.
      </p>

      <div className="flex gap-1 mb-8 border-b border-charcoal/8">
        {[
          { key: 'dashboard', label: 'Dashboard' },
          { key: 'entry', label: 'Record Response' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
              tab === t.key ? 'text-charcoal' : 'text-charcoal/40 hover:text-charcoal/70'
            }`}
          >
            {t.label}
            {tab === t.key && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber rounded-t" />}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <BenchmarkDashboard key={refreshKey} />}
      {tab === 'entry' && (
        <BenchmarkEntryForm onComplete={() => { setRefreshKey((k) => k + 1); setTab('dashboard'); }} />
      )}
    </div>
  );
}
