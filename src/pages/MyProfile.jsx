import { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { requireStudent } from '../data/authStore';
import { getSessionsByUser, getOrCreateShareToken } from '../data/sessionStore';
import { findScenarioById } from '../data/scenarioStore';
import gmBenchmarks from '../data/gmBenchmarks';

const optionLabels = ['A', 'B', 'C', 'D'];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatShortDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Deterministic color from name
function nameColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 45%, 45%)`;
}

export default function MyProfile() {
  const navigate = useNavigate();
  const user = requireStudent();
  const [expandedSession, setExpandedSession] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'HospitalitySim — My Profile';
  }, []);

  const sessions = useMemo(() => {
    if (!user) return [];
    return getSessionsByUser(user.id).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [user]);

  // Resolve scenarios for each session
  const sessionScenarios = useMemo(() => {
    const map = {};
    sessions.forEach((s) => {
      if (!map[s.scenarioId]) map[s.scenarioId] = findScenarioById(s.scenarioId);
    });
    return map;
  }, [sessions]);

  // Stats
  const avgScore = sessions.length > 0
    ? Math.round(sessions.reduce((s, x) => s + x.totalScore, 0) / sessions.length)
    : 0;

  const bestScore = sessions.length > 0 ? Math.max(...sessions.map((s) => s.totalScore)) : 0;

  // Competency radar data — aggregate dimension averages across all scenarios
  const radarData = useMemo(() => {
    const dimTotals = {};
    const dimCounts = {};
    sessions.forEach((sess) => {
      const sc = sessionScenarios[sess.scenarioId];
      if (!sc) return;
      const maxPerDim = sc.decisions.length * 9;
      sess.scores.forEach((score, i) => {
        const label = sess.dimensionLabels?.[i] || sc.scoreLabels?.[i] || `Dim ${i + 1}`;
        if (!dimTotals[label]) { dimTotals[label] = 0; dimCounts[label] = 0; }
        dimTotals[label] += Math.round((score / maxPerDim) * 100);
        dimCounts[label]++;
      });
    });
    return Object.entries(dimTotals).map(([label, total]) => ({
      dimension: label,
      score: Math.round(total / dimCounts[label]),
      fullMark: 100,
    }));
  }, [sessions, sessionScenarios]);

  // Highest scoring dimension
  const highestDim = radarData.length > 0
    ? radarData.reduce((a, b) => a.score > b.score ? a : b).dimension
    : null;

  // Score trend data
  const trendData = useMemo(() => {
    return sessions.map((s) => ({
      date: formatShortDate(s.timestamp),
      score: s.totalScore,
      scenario: sessionScenarios[s.scenarioId]?.title?.split(' ').slice(0, 4).join(' ') || `Scenario ${s.scenarioId}`,
    }));
  }, [sessions, sessionScenarios]);

  // GM benchmark average for reference line
  const gmAverage = useMemo(() => {
    const vals = Object.values(gmBenchmarks).map((b) => b.overall);
    return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 82;
  }, []);

  // Share link
  const shareToken = useMemo(() => user ? getOrCreateShareToken(user.id) : '', [user]);
  const shareUrl = `${window.location.origin}/profile/public/${shareToken}`;

  function handleCopyShare() {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDownloadPDF() {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    const margin = 20;
    const maxW = doc.internal.pageSize.getWidth() - margin * 2;
    let y = 20;

    function addText(text, size, style, color) {
      doc.setFontSize(size);
      doc.setFont('helvetica', style);
      if (color) doc.setTextColor(...color);
      else doc.setTextColor(30, 30, 30);
      const lines = doc.splitTextToSize(text, maxW);
      if (y + lines.length * (size * 0.5) > 270) { doc.addPage(); y = 20; }
      doc.text(lines, margin, y);
      y += lines.length * (size * 0.45) + 4;
    }

    addText('Leadership Development Record', 18, 'bold');
    addText(`${user.name}`, 14, 'bold', [100, 100, 100]);
    addText(`${user.institution || ''} | ${sessions.length} scenarios completed | Average: ${avgScore}%`, 10, 'normal', [130, 130, 130]);
    y += 6;

    addText('Competency Profile', 12, 'bold');
    radarData.forEach((d) => {
      addText(`  ${d.dimension}: ${d.score}%`, 10, 'normal');
    });
    y += 4;

    addText('Scenario History', 12, 'bold');
    sessions.forEach((sess) => {
      const sc = sessionScenarios[sess.scenarioId];
      addText(`${sc?.title || 'Scenario'} — ${sess.totalScore}% (${formatDate(sess.timestamp)})`, 10, 'normal');
    });
    y += 6;

    addText(`Generated by HospitalitySim — ${new Date().toLocaleDateString()}`, 8, 'italic', [150, 150, 150]);
    addText(shareUrl, 8, 'normal', [100, 100, 200]);

    doc.save(`leadership-record-${user.name.replace(/\s+/g, '-').toLowerCase()}.pdf`);
  }

  if (!user) return null;

  const avatarColor = nameColor(user.name);

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Header section */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-6 sm:p-8 mb-8">
        <div className="flex items-start gap-5 mb-6">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-white font-heading font-bold text-xl flex-shrink-0"
            style={{ backgroundColor: avatarColor }}
          >
            {user.name.split(' ').map((w) => w[0]).join('')}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">{user.name}</h1>
            <p className="text-sm text-charcoal/50">{user.institution}</p>
            {user.enrolledAt && (
              <p className="text-xs text-charcoal/30 mt-0.5">Enrolled {formatDate(user.enrolledAt)}</p>
            )}
          </div>
        </div>
        <p className="text-xs text-charcoal/40 uppercase tracking-widest font-semibold mb-5">Leadership Development Record</p>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className="font-heading text-2xl font-bold">{sessions.length}</span>
            <p className="text-xs text-charcoal/50 mt-0.5">Scenarios completed</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className={`font-heading text-2xl font-bold ${avgScore >= 70 ? 'text-green-700' : 'text-amber-700'}`}>
              {avgScore}%
            </span>
            <p className="text-xs text-charcoal/50 mt-0.5">Average score</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className="font-heading text-2xl font-bold text-amber">{highestDim || '—'}</span>
            <p className="text-xs text-charcoal/50 mt-0.5">Top competency</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className="font-heading text-2xl font-bold text-green-700">{bestScore}%</span>
            <p className="text-xs text-charcoal/50 mt-0.5">Best score</p>
          </div>
        </div>
      </div>

      {/* Competency radar chart */}
      {radarData.length >= 3 && (
        <section className="mb-8">
          <h2 className="font-heading text-lg font-semibold mb-4">Competency Profile</h2>
          <div className="bg-white rounded-xl border border-charcoal/8 p-5">
            <ResponsiveContainer width="100%" height={320}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                <PolarGrid stroke="#1A1A1810" />
                <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#1A1A1880' }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9, fill: '#1A1A1840' }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#C17D2A"
                  fill="#C17D2A"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Score trend chart */}
      <section className="mb-8">
        <h2 className="font-heading text-lg font-semibold mb-4">Score Trend</h2>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5">
          {trendData.length <= 1 ? (
            <div className="text-center py-8">
              {trendData.length === 1 && (
                <span className="font-heading text-4xl font-bold text-amber">{trendData[0].score}%</span>
              )}
              <p className="text-sm text-charcoal/40 mt-2">
                {trendData.length === 0
                  ? 'Complete a scenario to see your score here.'
                  : 'Complete more scenarios to see your progress trend.'}
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1808" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#1A1A1860' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#1A1A1860' }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, border: '1px solid #1A1A1815', borderRadius: 8 }}
                  formatter={(value, name) => [`${value}%`, 'Score']}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.scenario || label}
                />
                <ReferenceLine y={gmAverage} stroke="#1A1A1830" strokeDasharray="4 4" label={{ value: `GM avg ${gmAverage}%`, fontSize: 10, fill: '#1A1A1850', position: 'insideTopRight' }} />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#C17D2A"
                  strokeWidth={2.5}
                  dot={{ fill: '#C17D2A', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Development timeline */}
      {sessions.length > 0 && (
        <section className="mb-8">
          <h2 className="font-heading text-lg font-semibold mb-4">Development Timeline</h2>
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-5 top-0 bottom-0 w-px bg-charcoal/10" />
            <div className="space-y-4">
              {[...sessions].reverse().map((sess, idx) => {
                const sc = sessionScenarios[sess.scenarioId];
                if (!sc) return null;
                const maxPerDim = sc.decisions.length * 9;
                const dimPcts = sess.scores.map((v) => Math.round((v / maxPerDim) * 100));

                return (
                  <div key={sess.sessionId} className="flex gap-4 relative">
                    {/* Dot on timeline */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 z-10 ${
                      sess.totalScore >= 80 ? 'bg-green-100 text-green-700' :
                      sess.totalScore >= 60 ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      <span className="text-xs font-bold">{sess.totalScore}%</span>
                    </div>
                    <div className="bg-white rounded-xl border border-charcoal/8 p-4 flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium truncate">{sc.title}</p>
                        <span className="text-xs text-charcoal/30 flex-shrink-0 ml-2">{formatDate(sess.timestamp)}</span>
                      </div>
                      <div className="flex gap-3 flex-wrap">
                        {sc.scoreLabels.map((label, i) => (
                          <span key={label} className={`text-xs ${dimPcts[i] >= 80 ? 'text-green-600' : dimPcts[i] >= 60 ? 'text-amber-600' : 'text-red-500'}`}>
                            {label}: <span className="font-semibold">{dimPcts[i]}%</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Scenario history — accordion */}
      <section className="mb-8">
        <h2 className="font-heading text-lg font-semibold mb-4">Scenario History</h2>
        {sessions.length === 0 ? (
          <div className="bg-white rounded-xl border border-charcoal/8 p-8 text-center">
            <p className="text-charcoal/40 mb-3">You haven't completed any scenarios yet.</p>
            <Link to="/" className="text-sm text-amber hover:underline">Start a scenario</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {[...sessions].reverse().map((sess) => {
              const sc = sessionScenarios[sess.scenarioId];
              if (!sc) return null;
              const maxPerDim = sc.decisions.length * 9;
              const dimPcts = sess.scores.map((v) => Math.round((v / maxPerDim) * 100));
              const isExpanded = expandedSession === sess.sessionId;

              return (
                <div key={sess.sessionId} className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
                  <button
                    onClick={() => setExpandedSession(isExpanded ? null : sess.sessionId)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-3 hover:bg-charcoal/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{sc.title}</p>
                      <p className="text-xs text-charcoal/40 mt-0.5">{formatDate(sess.timestamp)}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={`text-sm font-bold ${
                        sess.totalScore >= 80 ? 'text-green-700' : sess.totalScore >= 60 ? 'text-amber-700' : 'text-red-600'
                      }`}>{sess.totalScore}%</span>
                      <svg className={`w-4 h-4 text-charcoal/30 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-5 border-t border-charcoal/5">
                      {/* Dimension scores */}
                      <div className="grid grid-cols-3 gap-3 pt-4 mb-4">
                        {sc.scoreLabels.map((label, i) => (
                          <div key={label} className="text-center">
                            <span className={`text-lg font-bold ${dimPcts[i] >= 80 ? 'text-green-700' : dimPcts[i] >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                              {dimPcts[i]}%
                            </span>
                            <p className="text-xs text-charcoal/50">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Decisions */}
                      <div className="space-y-2 mb-4">
                        {sc.decisions.map((dec, dIdx) => {
                          const pick = sess.selections[dIdx];
                          const opt = dec.options[pick];
                          const style = opt.outcome === 'good' ? 'bg-green-50 border-green-200' :
                            opt.outcome === 'bad' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200';
                          const badge = opt.outcome === 'good' ? 'bg-green-100 text-green-700' :
                            opt.outcome === 'bad' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700';

                          return (
                            <div key={dIdx} className={`rounded-lg border p-3 ${style}`}>
                              <div className="flex items-start gap-2">
                                <span className="text-xs font-semibold text-charcoal/40 mt-0.5">D{dIdx + 1}</span>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${badge}`}>
                                      Option {optionLabels[pick]}
                                    </span>
                                    <span className="text-xs text-charcoal/40">{opt.title}</span>
                                  </div>
                                  <p className="text-xs text-charcoal/60">{opt.text}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <Link
                        to={`/scenario/${sc.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-amber hover:underline"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Replay this scenario
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Share & Download */}
      <section className="mb-8">
        <h2 className="font-heading text-lg font-semibold mb-4">Share Your Record</h2>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5">
          <p className="text-sm text-charcoal/60 mb-4">
            Share your leadership development record with employers. The public view shows your competency profile and scores without personal details.
          </p>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 px-4 py-2.5 rounded-lg bg-charcoal/[0.03] border border-charcoal/10 text-sm text-charcoal/60 font-mono"
              onClick={(e) => e.target.select()}
            />
            <button
              onClick={handleCopyShare}
              className="px-4 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm whitespace-nowrap"
            >
              {copied ? 'Copied!' : 'Copy link'}
            </button>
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
      </section>
    </div>
  );
}
