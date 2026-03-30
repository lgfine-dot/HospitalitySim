import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { requireHiringManager } from '../data/authStore';
import { getHiringSessionById, getCompletedAssessment, getInvitationById } from '../data/hiringStore';
import { findScenarioById } from '../data/scenarioStore';
import gmBenchmarks from '../data/gmBenchmarks';

const optionLabels = ['A', 'B', 'C', 'D'];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function formatDuration(ms) {
  const mins = Math.floor(ms / 60000);
  const secs = Math.floor((ms % 60000) / 1000);
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

// Generate leadership profile based on score patterns
function generateLeadershipProfile(sessions, scenarios) {
  if (sessions.length === 0) return 'Insufficient data for leadership profile.';

  const avgTotal = Math.round(sessions.reduce((s, x) => s + x.totalScore, 0) / sessions.length);

  // Gather dimension scores across all scenarios
  const dimMap = {};
  sessions.forEach((sess) => {
    const sc = scenarios.find((s) => String(s.id) === String(sess.scenarioId));
    if (!sc) return;
    const maxPerDim = sc.decisions.length * 9;
    sess.scores.forEach((score, i) => {
      const label = sess.dimensionLabels?.[i] || sc.scoreLabels?.[i] || `D${i}`;
      const pct = Math.round((score / maxPerDim) * 100);
      if (!dimMap[label]) dimMap[label] = [];
      dimMap[label].push(pct);
    });
  });

  const dimAvgs = {};
  Object.entries(dimMap).forEach(([label, vals]) => {
    dimAvgs[label] = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  });

  const sortedDims = Object.entries(dimAvgs).sort((a, b) => b[1] - a[1]);
  const strongest = sortedDims[0];
  const weakest = sortedDims[sortedDims.length - 1];

  const sentences = [];

  if (avgTotal >= 80) {
    sentences.push('Consistently sound leadership judgment across all measured dimensions.');
  } else if (avgTotal >= 60) {
    sentences.push('Demonstrates solid foundational leadership instincts with clear areas for development.');
  } else {
    sentences.push('Shows developing leadership awareness with significant opportunities for growth.');
  }

  if (strongest && weakest && strongest[0] !== weakest[0]) {
    const gap = strongest[1] - weakest[1];
    if (gap > 15) {
      // Specific pattern-based insights
      const strongLower = strongest[0].toLowerCase();
      const weakLower = weakest[0].toLowerCase();

      if (strongLower.includes('guest') && weakLower.includes('operational')) {
        sentences.push('Strong guest-first instincts with an opportunity to develop systems thinking and operational rigor.');
      } else if (strongLower.includes('operational') && weakLower.includes('team')) {
        sentences.push('Strong process orientation; further exploration of team leadership and collaborative approaches recommended.');
      } else if (weakLower.includes('team') || weakLower.includes('morale')) {
        sentences.push('Further exploration of team leadership approach recommended in follow-up discussions.');
      } else {
        sentences.push(`Strongest in ${strongest[0].toLowerCase()} (${strongest[1]}%); development opportunity in ${weakest[0].toLowerCase()} (${weakest[1]}%).`);
      }
    } else {
      sentences.push('Well-balanced performance across all assessed dimensions.');
    }
  }

  return sentences.join(' ');
}

// Recommendation badge
function getRecommendation(avgScore) {
  if (avgScore >= 80) return { label: 'Strong consideration', style: 'bg-green-50 text-green-700 border-green-200' };
  if (avgScore >= 60) return { label: 'Further discussion recommended', style: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { label: 'Additional assessment suggested', style: 'bg-red-50 text-red-700 border-red-200' };
}

export default function CandidateReport() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const user = requireHiringManager();

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  // Find the session and invitation
  const session = useMemo(() => getHiringSessionById(sessionId), [sessionId]);
  const invitation = useMemo(() => {
    if (!session) return null;
    return getInvitationById(session.invitationId);
  }, [session]);

  // Get all sessions for this invitation (multiple scenarios)
  const allSessions = useMemo(() => {
    if (!session) return [];
    return getCompletedAssessment(session.invitationId);
  }, [session]);

  // Resolve scenarios
  const scenarioMap = useMemo(() => {
    const map = {};
    allSessions.forEach((s) => {
      const sc = findScenarioById(s.scenarioId);
      if (sc) map[s.scenarioId] = sc;
    });
    return map;
  }, [allSessions]);

  const scenarios = Object.values(scenarioMap);

  // Aggregated stats
  const avgScore = allSessions.length > 0
    ? Math.round(allSessions.reduce((sum, s) => sum + s.totalScore, 0) / allSessions.length)
    : 0;

  const totalDuration = allSessions.reduce((sum, s) => sum + (s.duration || 0), 0);
  const recommendation = getRecommendation(avgScore);
  const profile = generateLeadershipProfile(allSessions, scenarios);

  useEffect(() => {
    document.title = session
      ? `HospitalitySim — ${session.candidateName} Report`
      : 'HospitalitySim';
  }, [session]);

  // PDF download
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
      if (y + lines.length * (size * 0.5) > 270) { doc.addPage(); y = 20; }
      doc.text(lines, margin, y);
      y += lines.length * (size * 0.45) + 4;
    }

    addText('Candidate Assessment Report', 18, 'bold');
    addText(`${session.candidateName} — ${session.roleTitle}`, 12, 'normal', [100, 100, 100]);
    addText(`${session.company} | ${formatDate(session.timestamp)}`, 10, 'normal', [130, 130, 130]);
    y += 6;

    addText(`Overall Score: ${avgScore}%`, 14, 'bold');
    addText(`Recommendation: ${recommendation.label}`, 11, 'bold', avgScore >= 80 ? [22, 101, 52] : avgScore >= 60 ? [161, 98, 7] : [185, 28, 28]);
    y += 4;

    addText('Leadership Profile', 12, 'bold');
    addText(profile, 10, 'normal');
    y += 6;

    allSessions.forEach((sess) => {
      const sc = scenarioMap[sess.scenarioId];
      if (!sc) return;
      const maxPerDim = sc.decisions.length * 9;
      addText(sc.title, 12, 'bold');
      addText(`Score: ${sess.totalScore}% | Duration: ${formatDuration(sess.duration || 0)}`, 10, 'normal', [100, 100, 100]);

      sc.scoreLabels.forEach((label, i) => {
        const pct = Math.round((sess.scores[i] / maxPerDim) * 100);
        addText(`  ${label}: ${pct}%`, 10, 'normal');
      });

      sc.decisions.forEach((dec, dIdx) => {
        const pick = sess.selections[dIdx];
        const opt = dec.options[pick];
        addText(`  D${dIdx + 1}: Option ${optionLabels[pick]} — ${opt.title} (${opt.outcome === 'bad' ? 'challenging' : opt.outcome})`, 9, 'normal', [80, 80, 80]);
      });
      y += 4;
    });

    y += 4;
    addText(`Generated by HospitalitySim — ${new Date().toLocaleDateString()}`, 8, 'italic', [150, 150, 150]);
    doc.save(`candidate-report-${session.candidateName.replace(/\s+/g, '-').toLowerCase()}.pdf`);
  }

  if (!user || !session) return null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <Link to="/hiring" className="hover:text-amber transition-colors">Hiring</Link>
        <span>/</span>
        <span className="text-charcoal/60">{session.candidateName}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-amber/10 text-amber font-heading font-bold text-lg flex items-center justify-center flex-shrink-0">
            {session.candidateName.split(' ').map((w) => w[0]).join('')}
          </div>
          <div>
            <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">{session.candidateName}</h1>
            <p className="text-sm text-charcoal/50">{session.roleTitle} &middot; {session.company}</p>
            <p className="text-xs text-charcoal/30 mt-0.5">
              Completed {formatDate(session.timestamp)} &middot; Total time: {formatDuration(totalDuration)}
            </p>
          </div>
        </div>
        <button
          onClick={handleDownloadPDF}
          className="px-4 py-2 text-xs font-semibold border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors text-charcoal/70 flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download PDF
        </button>
      </div>

      {/* Recommendation badge + Overall score */}
      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-charcoal/8 p-6 text-center">
          <span className={`font-heading text-5xl font-bold ${
            avgScore >= 80 ? 'text-green-700' : avgScore >= 60 ? 'text-amber-700' : 'text-red-600'
          }`}>
            {avgScore}%
          </span>
          <p className="text-sm text-charcoal/50 mt-1">Overall score</p>
        </div>
        <div className={`rounded-xl border p-6 text-center ${recommendation.style}`}>
          <p className="font-heading text-xl font-bold mb-1">{recommendation.label}</p>
          <p className="text-xs opacity-70">Based on overall assessment performance</p>
        </div>
      </div>

      {/* Leadership profile */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-8">
        <h2 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Leadership Profile</h2>
        <p className="text-sm text-charcoal/70 leading-relaxed">{profile}</p>
      </div>

      {/* Per-scenario results */}
      {allSessions.map((sess) => {
        const sc = scenarioMap[sess.scenarioId];
        if (!sc) return null;
        const maxPerDim = sc.decisions.length * 9;
        const dimPcts = sess.scores.map((v) => Math.round((v / maxPerDim) * 100));
        const benchmark = gmBenchmarks[Number(sess.scenarioId)] || null;

        return (
          <div key={sess.id} className="bg-white rounded-xl border border-charcoal/8 p-5 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-heading text-lg font-semibold">{sc.title}</h3>
                <p className="text-xs text-charcoal/40">{sc.subtitle} &middot; {formatDuration(sess.duration || 0)}</p>
              </div>
              <span className={`font-heading text-2xl font-bold ${
                sess.totalScore >= 80 ? 'text-green-700' : sess.totalScore >= 60 ? 'text-amber-700' : 'text-red-600'
              }`}>
                {sess.totalScore}%
              </span>
            </div>

            {/* Dimension scores with GM benchmark */}
            <div className="grid sm:grid-cols-3 gap-3 mb-5">
              {sc.scoreLabels.map((label, i) => {
                const pct = dimPcts[i];
                const bm = benchmark?.dimensions?.[i]?.benchmark;
                const delta = bm ? pct - bm : null;
                return (
                  <div key={label} className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
                    <span className={`text-xl font-bold ${pct >= 80 ? 'text-green-700' : pct >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                      {pct}%
                    </span>
                    {delta !== null && (
                      <span className={`ml-1.5 text-xs font-semibold ${delta >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {delta >= 0 ? '+' : ''}{delta}
                      </span>
                    )}
                    <p className="text-xs text-charcoal/50 mt-0.5">{label}</p>
                    {bm && <p className="text-[10px] text-charcoal/30">GM: {bm}%</p>}
                  </div>
                );
              })}
            </div>

            {/* GM benchmark bars */}
            {benchmark && (
              <div className="mb-5 px-2">
                <p className="text-xs font-semibold text-charcoal/40 uppercase tracking-wider mb-2">vs. Industry GMs</p>
                {sc.scoreLabels.map((label, i) => {
                  const pct = dimPcts[i];
                  const bm = benchmark.dimensions[i].benchmark;
                  return (
                    <div key={label} className="mb-2">
                      <p className="text-xs text-charcoal/50 mb-1">{label}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-charcoal/40 w-12">Candidate</span>
                        <div className="flex-1 h-2 bg-charcoal/5 rounded-full overflow-hidden">
                          <div className="h-full bg-amber rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[10px] font-semibold w-8 text-right">{pct}%</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-charcoal/40 w-12">GMs</span>
                        <div className="flex-1 h-2 bg-charcoal/5 rounded-full overflow-hidden">
                          <div className="h-full bg-charcoal/25 rounded-full" style={{ width: `${bm}%` }} />
                        </div>
                        <span className="text-[10px] font-semibold w-8 text-right">{bm}%</span>
                      </div>
                    </div>
                  );
                })}
                <p className="text-[10px] text-charcoal/25 italic mt-2">
                  Industry benchmark based on responses from practicing hotel GMs and ownership executives
                </p>
              </div>
            )}

            {/* Decision-by-decision breakdown */}
            <div>
              <p className="text-xs font-semibold text-charcoal/40 uppercase tracking-wider mb-3">Decision Breakdown</p>
              <div className="space-y-2">
                {sc.decisions.map((dec, dIdx) => {
                  const pick = sess.selections[dIdx];
                  const opt = dec.options[pick];
                  const outcomeStyle = opt.outcome === 'good'
                    ? 'bg-green-50 border-green-200'
                    : opt.outcome === 'bad'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-amber-50 border-amber-200';
                  const badge = opt.outcome === 'good'
                    ? 'bg-green-100 text-green-700'
                    : opt.outcome === 'bad'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-amber-100 text-amber-700';

                  return (
                    <div key={dIdx} className={`rounded-lg border p-3 ${outcomeStyle}`}>
                      <div className="flex items-start gap-2 mb-2">
                        <span className="text-xs font-semibold text-charcoal/40">D{dIdx + 1}</span>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${badge}`}>
                              Option {optionLabels[pick]} — {opt.outcome === 'good' ? 'Good' : opt.outcome === 'bad' ? 'Challenging' : 'Neutral'}
                            </span>
                            <span className="text-xs text-charcoal/40">{opt.title}</span>
                          </div>
                          <p className="text-xs text-charcoal/60 mb-1">{opt.text}</p>
                          <p className="text-xs text-charcoal/40 italic">{opt.detail}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
