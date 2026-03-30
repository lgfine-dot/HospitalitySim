import { useState, useMemo, useEffect } from 'react';
import scenarios from '../data/scenarios';
import { getAllSessions } from '../data/sessionStore';

const optionLabels = ['A', 'B', 'C', 'D'];

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function today() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function Instructor() {
  const [activeTab, setActiveTab] = useState(1);
  const [sortField, setSortField] = useState('totalScore');
  const [sortDir, setSortDir] = useState('desc');

  useEffect(() => {
    document.title = 'HospitalitySim — Instructor Dashboard';
  }, []);

  const allSessions = useMemo(() => getAllSessions(), []);
  const scenario = scenarios.find((s) => s.id === activeTab);
  const sessions = useMemo(
    () => allSessions.filter((s) => s.scenarioId === activeTab),
    [allSessions, activeTab]
  );

  // Summary metrics
  const totalAttempts = sessions.length;
  const avgScore =
    totalAttempts > 0
      ? Math.round(sessions.reduce((sum, s) => sum + s.totalScore, 0) / totalAttempts)
      : 0;
  // All sessions in the store reached the results page, so completion = 100%
  const completionRate = totalAttempts > 0 ? 100 : 0;

  // Decision breakdown
  const decisionBreakdown = useMemo(() => {
    if (!scenario || totalAttempts === 0) return [];
    return scenario.decisions.map((dec, dIdx) => {
      const counts = [0, 0, 0, 0];
      sessions.forEach((s) => {
        const pick = s.selections[dIdx];
        if (pick >= 0 && pick < 4) counts[pick]++;
      });
      const mostChosen = counts.indexOf(Math.max(...counts));
      const badOptions = dec.options
        .map((o, i) => ({ outcome: o.outcome, idx: i }))
        .filter((o) => o.outcome === 'bad');
      const badMajority = badOptions.some((b) => counts[b.idx] / totalAttempts > 0.5);
      return { decision: dec, counts, mostChosen, badMajority };
    });
  }, [scenario, sessions, totalAttempts]);

  // Score distribution
  const distribution = useMemo(() => {
    const bands = { low: 0, mid: 0, high: 0 };
    sessions.forEach((s) => {
      if (s.totalScore >= 80) bands.high++;
      else if (s.totalScore >= 60) bands.mid++;
      else bands.low++;
    });
    return bands;
  }, [sessions]);
  const maxBand = Math.max(distribution.low, distribution.mid, distribution.high, 1);

  // Sorted student list
  const sortedStudents = useMemo(() => {
    const copy = [...sessions];
    copy.sort((a, b) => {
      let va, vb;
      if (sortField === 'totalScore') {
        va = a.totalScore;
        vb = b.totalScore;
      } else if (sortField === 'name') {
        va = (a.studentName || 'Anonymous').toLowerCase();
        vb = (b.studentName || 'Anonymous').toLowerCase();
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      } else if (sortField === 'date') {
        va = new Date(a.timestamp).getTime();
        vb = new Date(b.timestamp).getTime();
      } else {
        // dimension index stored as d0, d1, d2
        const idx = Number(sortField.replace('d', ''));
        va = a.scores[idx] || 0;
        vb = b.scores[idx] || 0;
      }
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  }, [sessions, sortField, sortDir]);

  function handleSort(field) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  }

  function sortIndicator(field) {
    if (sortField !== field) return '';
    return sortDir === 'asc' ? ' \u25B2' : ' \u25BC';
  }

  // CSV export
  function handleExport() {
    if (!scenario || sessions.length === 0) return;
    const dimLabels = scenario.scoreLabels;
    const maxPerDim = scenario.decisions.length * 9;
    const header = ['Name', 'Date', ...dimLabels, 'Overall %'];
    const rows = sortedStudents.map((s) => {
      const dimPcts = s.scores.map((v) => Math.round((v / maxPerDim) * 100) + '%');
      return [
        s.studentName || 'Anonymous',
        formatDate(s.timestamp),
        ...dimPcts,
        s.totalScore + '%',
      ];
    });
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospitalitysim-scenario${activeTab}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-2">
        <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight">
          Instructor Dashboard
        </h1>
        <span className="text-sm text-charcoal/40">{today()}</span>
      </div>
      <p className="text-xs text-charcoal/40 mb-8 border-l-2 border-amber/40 pl-3">
        Demo mode — authentication will be added before production deployment.
      </p>

      {/* Scenario tabs */}
      <div className="flex gap-1 mb-8 border-b border-charcoal/8">
        {scenarios.map((sc) => (
          <button
            key={sc.id}
            onClick={() => setActiveTab(sc.id)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative ${
              activeTab === sc.id
                ? 'text-charcoal'
                : 'text-charcoal/40 hover:text-charcoal/70'
            }`}
          >
            Scenario {sc.id}
            {activeTab === sc.id && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber rounded-t" />
            )}
          </button>
        ))}
      </div>

      {scenario && (
        <>
          <p className="text-sm text-charcoal/60 mb-6">{scenario.title}</p>

          {/* Summary metric cards */}
          <div className="grid sm:grid-cols-3 gap-4 mb-10">
            <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
              <span className="font-heading text-3xl font-bold">{totalAttempts}</span>
              <p className="text-sm text-charcoal/50 mt-1">Total attempts</p>
            </div>
            <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
              <span className="font-heading text-3xl font-bold">{avgScore}%</span>
              <p className="text-sm text-charcoal/50 mt-1">Average score</p>
            </div>
            <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
              <span className="font-heading text-3xl font-bold">{completionRate}%</span>
              <p className="text-sm text-charcoal/50 mt-1">Completion rate</p>
            </div>
          </div>

          {/* Decision breakdown */}
          <section className="mb-10">
            <h2 className="font-heading text-xl font-semibold mb-4">Decision breakdown</h2>
            {totalAttempts === 0 ? (
              <p className="text-sm text-charcoal/40">No data yet for this scenario.</p>
            ) : (
              <div className="space-y-4">
                {decisionBreakdown.map(({ decision, counts, mostChosen, badMajority }, dIdx) => (
                  <div
                    key={decision.id}
                    className="bg-white rounded-xl border border-charcoal/8 p-5"
                  >
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-charcoal/70 mb-0.5">
                          Decision {dIdx + 1}
                        </h3>
                        <p className="text-xs text-charcoal/50 truncate">{decision.question}</p>
                      </div>
                      {badMajority && (
                        <span className="flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                          Majority chose weak option
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {decision.options.map((opt, oIdx) => {
                        const pct = Math.round((counts[oIdx] / totalAttempts) * 100);
                        const isMost = oIdx === mostChosen;
                        const isBad = opt.outcome === 'bad';
                        return (
                          <div key={oIdx}>
                            <div className="flex items-center justify-between text-xs mb-0.5">
                              <span
                                className={`${isMost ? 'font-semibold text-charcoal' : 'text-charcoal/60'}`}
                              >
                                {optionLabels[oIdx]}. {opt.text.length > 70 ? opt.text.slice(0, 70) + '...' : opt.text}
                                {isMost && ' ★'}
                              </span>
                              <span
                                className={`font-semibold ml-2 flex-shrink-0 ${
                                  isBad && pct > 50 ? 'text-red-600' : 'text-charcoal/70'
                                }`}
                              >
                                {pct}%
                              </span>
                            </div>
                            <div className="h-2 bg-charcoal/5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isBad
                                    ? 'bg-red-400'
                                    : opt.outcome === 'good'
                                    ? 'bg-green-500'
                                    : 'bg-amber'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Score distribution */}
          <section className="mb-10">
            <h2 className="font-heading text-xl font-semibold mb-4">Score distribution</h2>
            {totalAttempts === 0 ? (
              <p className="text-sm text-charcoal/40">No data yet.</p>
            ) : (
              <div className="bg-white rounded-xl border border-charcoal/8 p-5">
                <div className="flex items-end gap-4 h-40">
                  {[
                    { label: '0–59%', count: distribution.low, color: 'bg-red-400' },
                    { label: '60–79%', count: distribution.mid, color: 'bg-amber' },
                    { label: '80–100%', count: distribution.high, color: 'bg-green-500' },
                  ].map((band) => (
                    <div key={band.label} className="flex-1 flex flex-col items-center justify-end h-full">
                      <span className="text-sm font-semibold text-charcoal mb-1">{band.count}</span>
                      <div
                        className={`w-full max-w-[80px] ${band.color} rounded-t-lg transition-all duration-500`}
                        style={{
                          height: `${Math.max((band.count / maxBand) * 100, band.count > 0 ? 8 : 0)}%`,
                        }}
                      />
                      <span className="text-xs text-charcoal/50 mt-2">{band.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Student results table */}
          <section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading text-xl font-semibold">Student results</h2>
              {totalAttempts > 0 && (
                <button
                  onClick={handleExport}
                  className="px-4 py-2 text-xs font-semibold border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors text-charcoal/70"
                >
                  Export CSV
                </button>
              )}
            </div>
            {totalAttempts === 0 ? (
              <p className="text-sm text-charcoal/40">No student results yet.</p>
            ) : (
              <div className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-charcoal/8 bg-charcoal/[0.02]">
                        <th
                          onClick={() => handleSort('name')}
                          className="text-left px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none"
                        >
                          Name{sortIndicator('name')}
                        </th>
                        <th
                          onClick={() => handleSort('date')}
                          className="text-left px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none"
                        >
                          Date{sortIndicator('date')}
                        </th>
                        {scenario.scoreLabels.map((label, i) => (
                          <th
                            key={label}
                            onClick={() => handleSort(`d${i}`)}
                            className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none whitespace-nowrap"
                          >
                            {label}{sortIndicator(`d${i}`)}
                          </th>
                        ))}
                        <th
                          onClick={() => handleSort('totalScore')}
                          className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none"
                        >
                          Overall{sortIndicator('totalScore')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedStudents.map((s) => {
                        const maxPerDim = scenario.decisions.length * 9;
                        const dimPcts = s.scores.map((v) =>
                          Math.round((v / maxPerDim) * 100)
                        );
                        return (
                          <tr
                            key={s.sessionId}
                            className="border-b border-charcoal/5 last:border-0 hover:bg-charcoal/[0.01]"
                          >
                            <td className="px-4 py-3 font-medium">
                              {s.studentName || 'Anonymous'}
                            </td>
                            <td className="px-4 py-3 text-charcoal/50">
                              {formatDate(s.timestamp)}
                            </td>
                            {dimPcts.map((pct, i) => (
                              <td key={i} className="px-4 py-3 text-right">
                                <span
                                  className={`font-semibold ${
                                    pct >= 80
                                      ? 'text-green-700'
                                      : pct >= 60
                                      ? 'text-amber-700'
                                      : 'text-red-600'
                                  }`}
                                >
                                  {pct}%
                                </span>
                              </td>
                            ))}
                            <td className="px-4 py-3 text-right">
                              <span
                                className={`font-bold ${
                                  s.totalScore >= 80
                                    ? 'text-green-700'
                                    : s.totalScore >= 60
                                    ? 'text-amber-700'
                                    : 'text-red-600'
                                }`}
                              >
                                {s.totalScore}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
