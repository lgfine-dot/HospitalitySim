import { useMemo, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import { getUserIdByShareToken, getSessionsByUser } from '../data/sessionStore';
import { getUserById } from '../data/users';
import { findScenarioById } from '../data/scenarioStore';
import gmBenchmarks from '../data/gmBenchmarks';

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatShortDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function nameColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${Math.abs(hash) % 360}, 45%, 45%)`;
}

export default function PublicProfile() {
  const { shareToken } = useParams();
  const userId = useMemo(() => getUserIdByShareToken(shareToken), [shareToken]);
  const user = useMemo(() => userId ? getUserById(userId) : null, [userId]);

  useEffect(() => {
    document.title = user ? `${user.name} — Leadership Record` : 'HospitalitySim';
  }, [user]);

  const sessions = useMemo(() => {
    if (!userId) return [];
    return getSessionsByUser(userId).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [userId]);

  const sessionScenarios = useMemo(() => {
    const map = {};
    sessions.forEach((s) => { if (!map[s.scenarioId]) map[s.scenarioId] = findScenarioById(s.scenarioId); });
    return map;
  }, [sessions]);

  const avgScore = sessions.length > 0
    ? Math.round(sessions.reduce((s, x) => s + x.totalScore, 0) / sessions.length) : 0;

  // Radar data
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
      dimension: label, score: Math.round(total / dimCounts[label]), fullMark: 100,
    }));
  }, [sessions, sessionScenarios]);

  // Trend data
  const trendData = useMemo(() => {
    return sessions.map((s) => ({
      date: formatShortDate(s.timestamp),
      score: s.totalScore,
      scenario: sessionScenarios[s.scenarioId]?.title?.split(' ').slice(0, 4).join(' ') || '',
    }));
  }, [sessions, sessionScenarios]);

  const gmAverage = useMemo(() => {
    const vals = Object.values(gmBenchmarks).map((b) => b.overall);
    return vals.length > 0 ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 82;
  }, []);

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
    addText(user?.name || 'Student', 14, 'bold', [100, 100, 100]);
    addText(`${user?.institution || ''} | ${sessions.length} scenarios | Average: ${avgScore}%`, 10, 'normal', [130, 130, 130]);
    y += 6;
    addText('Competency Profile', 12, 'bold');
    radarData.forEach((d) => addText(`  ${d.dimension}: ${d.score}%`, 10, 'normal'));
    y += 4;
    addText('Scenario History', 12, 'bold');
    sessions.forEach((sess) => {
      const sc = sessionScenarios[sess.scenarioId];
      addText(`${sc?.title || 'Scenario'} — ${sess.totalScore}% (${formatDate(sess.timestamp)})`, 10, 'normal');
    });
    y += 6;
    addText(`Verified by HospitalitySim — ${new Date().toLocaleDateString()}`, 8, 'italic', [150, 150, 150]);
    doc.save(`leadership-record-${(user?.name || 'student').replace(/\s+/g, '-').toLowerCase()}.pdf`);
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <h1 className="font-heading text-2xl font-bold mb-3">Profile not found</h1>
        <p className="text-sm text-charcoal/50">This share link is not valid or has expired.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-6 sm:p-8 mb-8">
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-white font-heading font-bold text-xl flex-shrink-0"
            style={{ backgroundColor: nameColor(user.name) }}
          >
            {user.name.split(' ').map((w) => w[0]).join('')}
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight">{user.name}</h1>
            <p className="text-sm text-charcoal/50">{user.institution}</p>
          </div>
        </div>
        <p className="text-xs text-charcoal/40 uppercase tracking-widest font-semibold mb-4">Leadership Development Record</p>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className="font-heading text-2xl font-bold">{sessions.length}</span>
            <p className="text-xs text-charcoal/50">Scenarios</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className={`font-heading text-2xl font-bold ${avgScore >= 70 ? 'text-green-700' : 'text-amber-700'}`}>{avgScore}%</span>
            <p className="text-xs text-charcoal/50">Average</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-charcoal/[0.02]">
            <span className="font-heading text-2xl font-bold">{radarData.length}</span>
            <p className="text-xs text-charcoal/50">Competencies</p>
          </div>
        </div>
      </div>

      {/* Radar */}
      {radarData.length >= 3 && (
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-8">
          <h2 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-3">Competency Profile</h2>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="#1A1A1810" />
              <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#1A1A1880' }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9, fill: '#1A1A1840' }} />
              <Radar dataKey="score" stroke="#C17D2A" fill="#C17D2A" fillOpacity={0.2} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Score trend */}
      {trendData.length >= 2 && (
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-8">
          <h2 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-3">Score Trend</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1808" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#1A1A1860' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#1A1A1860' }} />
              <Tooltip contentStyle={{ fontSize: 12, border: '1px solid #1A1A1815', borderRadius: 8 }} formatter={(v) => [`${v}%`, 'Score']} />
              <ReferenceLine y={gmAverage} stroke="#1A1A1830" strokeDasharray="4 4" label={{ value: `GM avg ${gmAverage}%`, fontSize: 10, fill: '#1A1A1850', position: 'insideTopRight' }} />
              <Line type="monotone" dataKey="score" stroke="#C17D2A" strokeWidth={2.5} dot={{ fill: '#C17D2A', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Scenario list */}
      <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-8">
        <h2 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-3">Completed Scenarios</h2>
        <div className="space-y-2">
          {[...sessions].reverse().map((sess) => {
            const sc = sessionScenarios[sess.scenarioId];
            return (
              <div key={sess.sessionId} className="flex items-center justify-between py-2 border-b border-charcoal/5 last:border-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{sc?.title || 'Scenario'}</p>
                  <p className="text-xs text-charcoal/40">{formatDate(sess.timestamp)}</p>
                </div>
                <span className={`text-sm font-bold flex-shrink-0 ml-3 ${
                  sess.totalScore >= 80 ? 'text-green-700' : sess.totalScore >= 60 ? 'text-amber-700' : 'text-red-600'
                }`}>{sess.totalScore}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Download PDF */}
      <div className="flex items-center justify-between">
        <button
          onClick={handleDownloadPDF}
          className="px-4 py-2 text-xs font-semibold border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors text-charcoal/70 flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download PDF
        </button>
        <p className="text-xs text-charcoal/30">Verified by HospitalitySim</p>
      </div>
    </div>
  );
}
