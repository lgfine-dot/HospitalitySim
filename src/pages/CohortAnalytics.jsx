import { useState, useMemo, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { requireInstructor } from '../data/authStore';
import { findScenarioById } from '../data/scenarioStore';
import { getSessionsByScenario } from '../data/sessionStore';
import { getUserById } from '../data/users';
import gmBenchmarks from '../data/gmBenchmarks';

const optionLabels = ['A', 'B', 'C', 'D'];
const TAB_NAMES = ['Overview', 'Decision Breakdown', 'Discussion Guide', 'Student Results'];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Tab 1: Overview ───
function OverviewTab({ scenario, sessions, benchmark }) {
  const maxPerDim = scenario.decisions.length * 9;
  const dimAverages = scenario.scoreLabels.map((_, i) => {
    if (sessions.length === 0) return 0;
    const total = sessions.reduce((sum, s) => sum + (s.scores[i] || 0), 0);
    return Math.round((total / sessions.length / maxPerDim) * 100);
  });
  const classOverall = sessions.length > 0
    ? Math.round(sessions.reduce((sum, s) => sum + s.totalScore, 0) / sessions.length)
    : 0;

  // Score distribution
  const bands = { low: 0, mid: 0, high: 0 };
  sessions.forEach((s) => {
    if (s.totalScore >= 80) bands.high++;
    else if (s.totalScore >= 60) bands.mid++;
    else bands.low++;
  });
  const maxBand = Math.max(bands.low, bands.mid, bands.high, 1);

  // Completion timeline — group by day
  const timeline = useMemo(() => {
    const dayMap = {};
    sessions.forEach((s) => {
      const day = new Date(s.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dayMap[day] = (dayMap[day] || 0) + 1;
    });
    return Object.entries(dayMap).sort((a, b) => {
      const da = sessions.find((s) => new Date(s.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) === a[0]);
      const db = sessions.find((s) => new Date(s.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) === b[0]);
      return new Date(da.timestamp) - new Date(db.timestamp);
    });
  }, [sessions]);
  const maxTimeline = Math.max(...timeline.map(([, c]) => c), 1);

  return (
    <div className="space-y-8">
      {/* Dimension score cards */}
      <div>
        <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-3">Class Average by Dimension</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          {scenario.scoreLabels.map((label, i) => {
            const avg = dimAverages[i];
            const bm = benchmark ? benchmark.dimensions[i].benchmark : null;
            const delta = bm ? avg - bm : null;
            return (
              <div key={label} className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
                <span className={`font-heading text-3xl font-bold ${avg >= 80 ? 'text-green-700' : avg >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                  {avg}%
                </span>
                {delta !== null && (
                  <span className={`ml-2 text-sm font-semibold ${delta >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {delta >= 0 ? '+' : ''}{delta}
                  </span>
                )}
                <p className="text-sm text-charcoal/50 mt-1">{label}</p>
                {bm && <p className="text-xs text-charcoal/30 mt-0.5">GM benchmark: {bm}%</p>}
              </div>
            );
          })}
        </div>
      </div>

      {/* GM Benchmark comparison */}
      {benchmark && (
        <div className="bg-white rounded-xl border border-charcoal/8 p-5">
          <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-4">vs. Industry GMs</h3>
          <div className="space-y-4">
            {scenario.scoreLabels.map((label, i) => {
              const classAvg = dimAverages[i];
              const gmAvg = benchmark.dimensions[i].benchmark;
              return (
                <div key={label}>
                  <p className="text-sm font-medium text-charcoal/70 mb-1.5">{label}</p>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-charcoal/50 w-14">Class</span>
                    <div className="flex-1 h-3 bg-charcoal/5 rounded-full overflow-hidden">
                      <div className="h-full bg-amber rounded-full transition-all duration-500" style={{ width: `${classAvg}%` }} />
                    </div>
                    <span className="text-xs font-semibold w-10 text-right">{classAvg}%</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-charcoal/50 w-14">GMs</span>
                    <div className="flex-1 h-3 bg-charcoal/5 rounded-full overflow-hidden">
                      <div className="h-full bg-charcoal/30 rounded-full transition-all duration-500" style={{ width: `${gmAvg}%` }} />
                    </div>
                    <span className="text-xs font-semibold w-10 text-right">{gmAvg}%</span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-charcoal/30 italic mt-4">
            Industry benchmark based on responses from practicing hotel GMs and ownership executives
          </p>
        </div>
      )}

      {/* Score distribution */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-5">
        <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-4">Score Distribution</h3>
        {sessions.length === 0 ? (
          <p className="text-sm text-charcoal/40">No data yet.</p>
        ) : (
          <div className="flex items-end gap-6 h-40">
            {[
              { label: '0-59%', count: bands.low, color: 'bg-red-400' },
              { label: '60-79%', count: bands.mid, color: 'bg-amber' },
              { label: '80-100%', count: bands.high, color: 'bg-green-500' },
            ].map((band) => (
              <div key={band.label} className="flex-1 flex flex-col items-center justify-end h-full">
                <span className="text-sm font-semibold text-charcoal mb-1">{band.count}</span>
                <div
                  className={`w-full max-w-[80px] ${band.color} rounded-t-lg transition-all duration-500`}
                  style={{ height: `${Math.max((band.count / maxBand) * 100, band.count > 0 ? 8 : 0)}%` }}
                />
                <span className="text-xs text-charcoal/50 mt-2">{band.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completion timeline */}
      {timeline.length > 0 && (
        <div className="bg-white rounded-xl border border-charcoal/8 p-5">
          <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-4">Completion Timeline</h3>
          <div className="flex items-end gap-2 h-32">
            {timeline.map(([day, count]) => (
              <div key={day} className="flex-1 flex flex-col items-center justify-end h-full">
                <span className="text-xs font-semibold text-charcoal mb-1">{count}</span>
                <div
                  className="w-full max-w-[40px] bg-amber/70 rounded-t transition-all duration-500"
                  style={{ height: `${Math.max((count / maxTimeline) * 100, 8)}%` }}
                />
                <span className="text-[10px] text-charcoal/40 mt-1.5 whitespace-nowrap">{day}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Decision Breakdown ───
function DecisionBreakdownTab({ scenario, sessions }) {
  const totalAttempts = sessions.length;

  if (totalAttempts === 0) return <p className="text-sm text-charcoal/40">No data yet for this scenario.</p>;

  return (
    <div className="space-y-6">
      {scenario.decisions.map((dec, dIdx) => {
        const counts = [0, 0, 0, 0];
        sessions.forEach((s) => {
          const pick = s.selections[dIdx];
          if (pick >= 0 && pick < 4) counts[pick]++;
        });
        const mostChosen = counts.indexOf(Math.max(...counts));

        // Find optimal choice (highest average score across all dimensions)
        const optimalIdx = dec.options.reduce((best, opt, idx) => {
          const sum = opt.scores.reduce((a, b) => a + b, 0);
          const bestSum = dec.options[best].scores.reduce((a, b) => a + b, 0);
          return sum > bestSum ? idx : best;
        }, 0);

        const majorityBad = dec.options.some((opt, idx) =>
          opt.outcome === 'bad' && counts[idx] / totalAttempts > 0.5
        );

        return (
          <div key={dec.id} className="bg-white rounded-xl border border-charcoal/8 p-5">
            <div className="flex items-start justify-between gap-3 mb-1">
              <h3 className="text-sm font-semibold text-charcoal">Decision {dIdx + 1}</h3>
              {mostChosen === optimalIdx && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                  Majority chose optimal
                </span>
              )}
            </div>
            <p className="text-xs text-charcoal/50 mb-4">{dec.question}</p>

            {majorityBad && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 mb-4">
                <p className="text-sm font-semibold text-red-700">
                  Alert: Majority of the class chose a suboptimal path on this decision.
                </p>
                <p className="text-xs text-red-600 mt-0.5">
                  Consider dedicating extra discussion time to this decision point.
                </p>
              </div>
            )}

            {/* Stacked horizontal bars */}
            <div className="space-y-3">
              {dec.options.map((opt, oIdx) => {
                const pct = Math.round((counts[oIdx] / totalAttempts) * 100);
                const isMost = oIdx === mostChosen;
                const isOptimal = oIdx === optimalIdx;
                const barColor = opt.outcome === 'good' ? 'bg-green-500' : opt.outcome === 'bad' ? 'bg-red-400' : 'bg-amber';

                return (
                  <div key={oIdx}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className={`${isMost ? 'font-semibold text-charcoal' : 'text-charcoal/60'} flex items-center gap-1.5`}>
                        <span className={`inline-block w-5 h-5 rounded text-center leading-5 text-[10px] font-bold ${
                          opt.outcome === 'good' ? 'bg-green-100 text-green-700' :
                          opt.outcome === 'bad' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {optionLabels[oIdx]}
                        </span>
                        <span className="truncate max-w-[400px]">
                          {opt.text.length > 80 ? opt.text.slice(0, 80) + '...' : opt.text}
                        </span>
                        {isOptimal && <span className="text-green-600 font-bold ml-1" title="Optimal choice">*</span>}
                        {isMost && <span className="text-charcoal/40 ml-1">most chosen</span>}
                      </span>
                      <span className={`font-semibold ml-2 flex-shrink-0 ${
                        opt.outcome === 'bad' && pct > 50 ? 'text-red-600' : 'text-charcoal/70'
                      }`}>
                        {counts[oIdx]} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3 bg-charcoal/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Tab 3: Discussion Guide ───
function DiscussionGuideTab({ scenario, sessions }) {
  const totalAttempts = sessions.length;
  const maxPerDim = scenario.decisions.length * 9;

  const classOverall = totalAttempts > 0
    ? Math.round(sessions.reduce((sum, s) => sum + s.totalScore, 0) / totalAttempts)
    : 0;

  const dimAverages = scenario.scoreLabels.map((_, i) => {
    if (totalAttempts === 0) return 0;
    const total = sessions.reduce((sum, s) => sum + (s.scores[i] || 0), 0);
    return Math.round((total / totalAttempts / maxPerDim) * 100);
  });

  // Decision analysis for generating discussion content
  const decisionAnalysis = scenario.decisions.map((dec, dIdx) => {
    const counts = [0, 0, 0, 0];
    sessions.forEach((s) => {
      const pick = s.selections[dIdx];
      if (pick >= 0 && pick < 4) counts[pick]++;
    });
    const mostChosenIdx = counts.indexOf(Math.max(...counts));
    const mostChosenPct = Math.round((counts[mostChosenIdx] / totalAttempts) * 100);

    const optimalIdx = dec.options.reduce((best, opt, idx) => {
      const sum = opt.scores.reduce((a, b) => a + b, 0);
      const bestSum = dec.options[best].scores.reduce((a, b) => a + b, 0);
      return sum > bestSum ? idx : best;
    }, 0);

    // Find second most chosen
    const countsCopy = [...counts];
    countsCopy[mostChosenIdx] = -1;
    const secondIdx = countsCopy.indexOf(Math.max(...countsCopy));
    const secondPct = Math.round((counts[secondIdx] / totalAttempts) * 100);

    return {
      decision: dec,
      counts,
      mostChosenIdx,
      mostChosenPct,
      optimalIdx,
      secondIdx,
      secondPct,
      majorityOptimal: mostChosenIdx === optimalIdx,
    };
  });

  // Generate opening framing
  function getFramingParagraph() {
    if (classOverall >= 80) {
      return `Your class performed strongly on this scenario, averaging ${classOverall}% overall. This gives you a solid foundation for discussion — the class generally demonstrated good instincts, so the conversation can focus on nuance, edge cases, and the reasoning behind their strongest decisions.`;
    }
    if (classOverall >= 60) {
      return `Your class averaged ${classOverall}% on this scenario — a mixed result that creates excellent discussion opportunities. Several decision points split the class, which means you have natural disagreements to surface and explore. The goal is not to reveal the "right" answer but to help students articulate the reasoning behind each approach.`;
    }
    return `Your class found this scenario challenging, averaging ${classOverall}% overall. This is actually ideal for learning — the decisions that tripped students up are the ones worth spending the most time on. Frame the discussion as exploration, not evaluation. Many students likely felt uncertain at key moments, and naming that uncertainty builds trust.`;
  }

  // Generate discussion questions per decision
  function getDiscussionContent(analysis) {
    const { decision, mostChosenIdx, mostChosenPct, optimalIdx, secondIdx, secondPct, majorityOptimal } = analysis;
    const mostOption = decision.options[mostChosenIdx];
    const secondOption = decision.options[secondIdx];
    const optimalOption = decision.options[optimalIdx];

    let prompt, tension;

    if (majorityOptimal) {
      prompt = `${mostChosenPct}% of your class chose Option ${optionLabels[mostChosenIdx]} (${mostOption.text.slice(0, 60)}...). Ask a student who chose Option ${optionLabels[secondIdx]} (${secondOption.text.slice(0, 50)}...) to explain their reasoning.`;
      tension = `Key tension to surface: Why did the minority approach feel reasonable in the moment? What situational factor might make it the better call in a different context?`;
    } else {
      prompt = `${mostChosenPct}% of your class chose Option ${optionLabels[mostChosenIdx]} (${mostOption.text.slice(0, 60)}...), but the stronger choice was Option ${optionLabels[optimalIdx]} (${optimalOption.text.slice(0, 50)}...). Open by asking a student who chose the optimal path to explain their reasoning.`;
      tension = `Key tension to surface: ${mostOption.title} vs. ${optimalOption.title}. What assumption led the majority toward their choice? What would need to change for them to choose differently?`;
    }

    return { prompt, tension };
  }

  // Synthesis questions
  const synthesisQuestions = [
    `Looking across all three decisions, which one did you find most difficult? What made it hard?`,
    `If you could go back and change one decision, which would it be and why? What new information from the debrief changed your thinking?`,
    `How would you apply the leadership principles from this scenario to a situation you've experienced or observed in your own hospitality career?`,
  ];

  async function handleDownloadPDF() {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const maxWidth = pageWidth - margin * 2;
    let y = 20;

    function addText(text, size, style, color) {
      doc.setFontSize(size);
      doc.setFont('helvetica', style);
      if (color) doc.setTextColor(...color);
      else doc.setTextColor(30, 30, 30);
      const lines = doc.splitTextToSize(text, maxWidth);
      if (y + lines.length * (size * 0.5) > 270) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, margin, y);
      y += lines.length * (size * 0.45) + 4;
    }

    addText(`Discussion Guide`, 18, 'bold');
    addText(scenario.title, 12, 'normal', [100, 100, 100]);
    y += 4;
    addText(`Class Average: ${classOverall}%`, 11, 'bold');
    y += 2;
    addText(getFramingParagraph(), 10, 'normal');
    y += 6;

    decisionAnalysis.forEach((analysis, i) => {
      const { prompt, tension } = getDiscussionContent(analysis);
      addText(`Decision ${i + 1}: ${analysis.decision.question}`, 12, 'bold');
      addText(prompt, 10, 'normal');
      addText(tension, 10, 'italic', [80, 80, 80]);
      y += 4;
    });

    addText(`Synthesis Questions`, 14, 'bold');
    synthesisQuestions.forEach((q, i) => {
      addText(`${i + 1}. ${q}`, 10, 'normal');
    });

    y += 6;
    addText(`Generated by HospitalitySim — ${new Date().toLocaleDateString()}`, 8, 'italic', [150, 150, 150]);

    doc.save(`discussion-guide-scenario-${scenario.id}.pdf`);
  }

  if (totalAttempts === 0) return <p className="text-sm text-charcoal/40">No data yet.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-lg font-semibold">
          Your class discussion guide for {scenario.title}
        </h3>
        <button
          onClick={handleDownloadPDF}
          className="px-4 py-2 text-xs font-semibold border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors text-charcoal/70 flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download as PDF
        </button>
      </div>

      {/* Opening framing */}
      <div className="bg-cream border-l-4 border-amber/40 pl-5 py-4 rounded-r-lg">
        <p className="text-sm text-charcoal/70 leading-relaxed">{getFramingParagraph()}</p>
      </div>

      {/* Per-decision discussion questions */}
      {decisionAnalysis.map((analysis, i) => {
        const { prompt, tension } = getDiscussionContent(analysis);
        return (
          <div key={i} className="bg-white rounded-xl border border-charcoal/8 p-5">
            <h4 className="text-sm font-semibold text-charcoal mb-1">
              Decision {i + 1}
            </h4>
            <p className="text-xs text-charcoal/50 mb-3">{analysis.decision.question}</p>
            <div className="bg-amber/5 rounded-lg p-4 mb-2">
              <p className="text-sm text-charcoal/80 leading-relaxed">{prompt}</p>
            </div>
            <p className="text-xs text-charcoal/50 italic leading-relaxed">{tension}</p>
          </div>
        );
      })}

      {/* Synthesis questions */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-5">
        <h4 className="text-sm font-semibold text-charcoal mb-3">Synthesis Questions</h4>
        <ol className="space-y-3">
          {synthesisQuestions.map((q, i) => (
            <li key={i} className="text-sm text-charcoal/70 leading-relaxed flex gap-2">
              <span className="font-semibold text-amber flex-shrink-0">{i + 1}.</span>
              {q}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// ─── Tab 4: Student Results ───
function StudentResultsTab({ scenario, sessions }) {
  const [sortField, setSortField] = useState('totalScore');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedRow, setExpandedRow] = useState(null);

  const maxPerDim = scenario.decisions.length * 9;

  const sorted = useMemo(() => {
    const copy = [...sessions];
    copy.sort((a, b) => {
      let va, vb;
      if (sortField === 'totalScore') { va = a.totalScore; vb = b.totalScore; }
      else if (sortField === 'name') {
        va = (a.studentName || 'Anonymous').toLowerCase();
        vb = (b.studentName || 'Anonymous').toLowerCase();
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      } else if (sortField === 'date') { va = new Date(a.timestamp).getTime(); vb = new Date(b.timestamp).getTime(); }
      else {
        const idx = Number(sortField.replace('d', ''));
        va = a.scores[idx] || 0; vb = b.scores[idx] || 0;
      }
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  }, [sessions, sortField, sortDir]);

  function handleSort(field) {
    if (sortField === field) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  }

  function sortIndicator(field) {
    if (sortField !== field) return '';
    return sortDir === 'asc' ? ' \u25B2' : ' \u25BC';
  }

  function handleExport() {
    const header = ['Name', 'Date', ...scenario.scoreLabels, 'Overall %'];
    const rows = sorted.map((s) => {
      const dimPcts = s.scores.map((v) => Math.round((v / maxPerDim) * 100) + '%');
      return [s.studentName || 'Anonymous', formatDate(s.timestamp), ...dimPcts, s.totalScore + '%'];
    });
    const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospitalitysim-scenario${scenario.id}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (sessions.length === 0) return <p className="text-sm text-charcoal/40">No student results yet.</p>;

  return (
    <div>
      <div className="flex items-center justify-end mb-4">
        <button
          onClick={handleExport}
          className="px-4 py-2 text-xs font-semibold border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors text-charcoal/70"
        >
          Export CSV
        </button>
      </div>
      <div className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-charcoal/8 bg-charcoal/[0.02]">
                <th onClick={() => handleSort('name')} className="text-left px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none">
                  Name{sortIndicator('name')}
                </th>
                <th onClick={() => handleSort('date')} className="text-left px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none">
                  Date{sortIndicator('date')}
                </th>
                {scenario.scoreLabels.map((label, i) => (
                  <th key={label} onClick={() => handleSort(`d${i}`)} className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none whitespace-nowrap">
                    {label}{sortIndicator(`d${i}`)}
                  </th>
                ))}
                <th onClick={() => handleSort('totalScore')} className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none">
                  Overall{sortIndicator('totalScore')}
                </th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => {
                const dimPcts = s.scores.map((v) => Math.round((v / maxPerDim) * 100));
                const isExpanded = expandedRow === s.sessionId;
                return (
                  <>
                    <tr
                      key={s.sessionId}
                      className={`border-b border-charcoal/5 last:border-0 hover:bg-charcoal/[0.01] cursor-pointer ${isExpanded ? 'bg-charcoal/[0.02]' : ''}`}
                      onClick={() => setExpandedRow(isExpanded ? null : s.sessionId)}
                    >
                      <td className="px-4 py-3 font-medium">
                        {s.userId ? (
                          <Link to={`/instructor/student/${s.userId}`} className="text-amber hover:underline" onClick={(e) => e.stopPropagation()}>
                            {s.studentName || 'Anonymous'}
                          </Link>
                        ) : (s.studentName || 'Anonymous')}
                      </td>
                      <td className="px-4 py-3 text-charcoal/50">{formatDate(s.timestamp)}</td>
                      {dimPcts.map((pct, i) => (
                        <td key={i} className="px-4 py-3 text-right">
                          <span className={`font-semibold ${pct >= 80 ? 'text-green-700' : pct >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                            {pct}%
                          </span>
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right">
                        <span className={`font-bold ${s.totalScore >= 80 ? 'text-green-700' : s.totalScore >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                          {s.totalScore}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <svg className={`w-4 h-4 text-charcoal/30 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${s.sessionId}-detail`} className="border-b border-charcoal/5">
                        <td colSpan={scenario.scoreLabels.length + 4} className="px-4 py-4 bg-charcoal/[0.02]">
                          <p className="text-xs text-charcoal/50 uppercase tracking-wider mb-3">Decision-by-decision choices</p>
                          <div className="space-y-2">
                            {scenario.decisions.map((dec, dIdx) => {
                              const pick = s.selections[dIdx];
                              const opt = dec.options[pick];
                              const style = opt.outcome === 'good' ? 'bg-green-100 text-green-700' :
                                opt.outcome === 'bad' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700';
                              return (
                                <div key={dIdx} className="flex items-start gap-2">
                                  <span className="text-xs font-semibold text-charcoal/40 mt-0.5 w-4">D{dIdx + 1}</span>
                                  <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${style}`}>
                                    {optionLabels[pick]}
                                  </span>
                                  <span className="text-xs text-charcoal/60 flex-1">
                                    {opt.text.length > 90 ? opt.text.slice(0, 90) + '...' : opt.text}
                                  </span>
                                  <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${style}`}>
                                    {opt.outcome === 'good' ? 'Strong' : opt.outcome === 'bad' ? 'Weak' : 'Mixed'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Main CohortAnalytics Component ───
export default function CohortAnalytics() {
  const { scenarioId } = useParams();
  const navigate = useNavigate();
  const user = requireInstructor();
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  const scenario = findScenarioById(scenarioId);
  const sessions = useMemo(() => getSessionsByScenario(Number(scenarioId) || scenarioId), [scenarioId]);
  const benchmark = gmBenchmarks[Number(scenarioId)] || null;

  useEffect(() => {
    document.title = scenario
      ? `HospitalitySim — ${scenario.title} — Cohort`
      : 'HospitalitySim';
  }, [scenario]);

  if (!user || !scenario) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <Link to="/instructor" className="hover:text-amber transition-colors">Dashboard</Link>
        <span>/</span>
        <span className="text-charcoal/60">{scenario.title}</span>
      </div>

      <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-1">
        {scenario.title}
      </h1>
      <p className="text-sm text-charcoal/50 mb-6">{scenario.subtitle}</p>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 border-b border-charcoal/8 overflow-x-auto">
        {TAB_NAMES.map((name, i) => (
          <button
            key={name}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap ${
              activeTab === i ? 'text-charcoal' : 'text-charcoal/40 hover:text-charcoal/70'
            }`}
          >
            {name}
            {activeTab === i && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber rounded-t" />
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 0 && <OverviewTab scenario={scenario} sessions={sessions} benchmark={benchmark} />}
      {activeTab === 1 && <DecisionBreakdownTab scenario={scenario} sessions={sessions} />}
      {activeTab === 2 && <DiscussionGuideTab scenario={scenario} sessions={sessions} />}
      {activeTab === 3 && <StudentResultsTab scenario={scenario} sessions={sessions} />}
    </div>
  );
}
