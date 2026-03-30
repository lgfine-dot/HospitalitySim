import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { requireHiringManager } from '../data/authStore';
import { getInvitationsByRole, getHiringSessions } from '../data/hiringStore';
import { findScenarioById } from '../data/scenarioStore';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getRecommendationLabel(score) {
  if (score >= 80) return { label: 'Strong', style: 'bg-green-100 text-green-700' };
  if (score >= 60) return { label: 'Discuss', style: 'bg-amber-100 text-amber-700' };
  return { label: 'Assess', style: 'bg-red-100 text-red-700' };
}

export default function CandidateComparison() {
  const { roleId } = useParams();
  const roleTitle = decodeURIComponent(roleId);
  const navigate = useNavigate();
  const user = requireHiringManager();

  const [sortField, setSortField] = useState('avgScore');
  const [sortDir, setSortDir] = useState('desc');

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = `HospitalitySim — Compare: ${roleTitle}`;
  }, [roleTitle]);

  const allSessions = useMemo(() => getHiringSessions(), []);
  const invitations = useMemo(() => getInvitationsByRole(roleTitle).filter((i) => i.status === 'completed'), [roleTitle]);

  // Build candidate rows
  const candidates = useMemo(() => {
    return invitations.map((inv) => {
      const sessions = allSessions.filter((s) => s.invitationId === inv.id);
      if (sessions.length === 0) return null;

      const avgScore = Math.round(sessions.reduce((sum, s) => sum + s.totalScore, 0) / sessions.length);

      // Gather dimension averages across all completed scenarios
      const dimTotals = {};
      const dimCounts = {};
      sessions.forEach((sess) => {
        const sc = findScenarioById(sess.scenarioId);
        if (!sc) return;
        const maxPerDim = sc.decisions.length * 9;
        sess.scores.forEach((score, i) => {
          const label = sess.dimensionLabels?.[i] || sc.scoreLabels?.[i] || `D${i}`;
          if (!dimTotals[label]) { dimTotals[label] = 0; dimCounts[label] = 0; }
          dimTotals[label] += Math.round((score / maxPerDim) * 100);
          dimCounts[label]++;
        });
      });

      const dimAvgs = {};
      Object.keys(dimTotals).forEach((k) => {
        dimAvgs[k] = Math.round(dimTotals[k] / dimCounts[k]);
      });

      const totalDuration = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
      const firstSession = sessions[0];

      return {
        inv,
        candidateName: inv.candidateName,
        avgScore,
        dimAvgs,
        completedAt: inv.completedAt,
        totalDuration,
        firstSessionId: firstSession?.id,
        scenarioCount: sessions.length,
      };
    }).filter(Boolean);
  }, [invitations, allSessions]);

  // Collect all unique dimension labels
  const allDimLabels = useMemo(() => {
    const labels = new Set();
    candidates.forEach((c) => Object.keys(c.dimAvgs).forEach((k) => labels.add(k)));
    return Array.from(labels);
  }, [candidates]);

  // Find top performer per dimension
  const topPerDim = useMemo(() => {
    const tops = {};
    allDimLabels.forEach((label) => {
      let maxVal = -1;
      candidates.forEach((c) => {
        if ((c.dimAvgs[label] || 0) > maxVal) maxVal = c.dimAvgs[label] || 0;
      });
      tops[label] = maxVal;
    });
    return tops;
  }, [candidates, allDimLabels]);

  // Sorting
  const sorted = useMemo(() => {
    const copy = [...candidates];
    copy.sort((a, b) => {
      let va, vb;
      if (sortField === 'avgScore') { va = a.avgScore; vb = b.avgScore; }
      else if (sortField === 'name') {
        return sortDir === 'asc'
          ? a.candidateName.localeCompare(b.candidateName)
          : b.candidateName.localeCompare(a.candidateName);
      } else if (sortField === 'date') {
        va = new Date(a.completedAt).getTime(); vb = new Date(b.completedAt).getTime();
      } else {
        // dimension label
        va = a.dimAvgs[sortField] || 0; vb = b.dimAvgs[sortField] || 0;
      }
      return sortDir === 'asc' ? va - vb : vb - va;
    });
    return copy;
  }, [candidates, sortField, sortDir]);

  function handleSort(field) {
    if (sortField === field) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  }

  function sortIndicator(field) {
    if (sortField !== field) return '';
    return sortDir === 'asc' ? ' \u25B2' : ' \u25BC';
  }

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <Link to="/hiring" className="hover:text-amber transition-colors">Hiring</Link>
        <span>/</span>
        <span className="text-charcoal/60">{roleTitle} — Compare</span>
      </div>

      <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-2">
        Candidate Comparison
      </h1>
      <p className="text-sm text-charcoal/50 mb-8">{roleTitle} &middot; {candidates.length} candidate{candidates.length !== 1 ? 's' : ''}</p>

      {candidates.length === 0 ? (
        <div className="bg-white rounded-xl border border-charcoal/8 p-8 text-center">
          <p className="text-charcoal/40">No completed assessments for this role yet.</p>
        </div>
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
                    Candidate{sortIndicator('name')}
                  </th>
                  {allDimLabels.map((label) => (
                    <th
                      key={label}
                      onClick={() => handleSort(label)}
                      className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none whitespace-nowrap"
                    >
                      {label}{sortIndicator(label)}
                    </th>
                  ))}
                  <th
                    onClick={() => handleSort('avgScore')}
                    className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none"
                  >
                    Overall{sortIndicator('avgScore')}
                  </th>
                  <th className="text-right px-4 py-3 font-semibold text-charcoal/60">Rec.</th>
                  <th
                    onClick={() => handleSort('date')}
                    className="text-right px-4 py-3 font-semibold text-charcoal/60 cursor-pointer hover:text-charcoal select-none"
                  >
                    Date{sortIndicator('date')}
                  </th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => {
                  const rec = getRecommendationLabel(c.avgScore);
                  return (
                    <tr key={c.inv.id} className="border-b border-charcoal/5 last:border-0 hover:bg-charcoal/[0.01]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-amber/10 text-amber font-heading font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                            {c.candidateName.split(' ').map((w) => w[0]).join('')}
                          </div>
                          <span className="font-medium">{c.candidateName}</span>
                        </div>
                      </td>
                      {allDimLabels.map((label) => {
                        const val = c.dimAvgs[label] || 0;
                        const isTop = val > 0 && val === topPerDim[label] && candidates.length > 1;
                        return (
                          <td key={label} className="px-4 py-3 text-right">
                            <span className={`font-semibold ${
                              isTop ? 'text-green-700 bg-green-50 px-1.5 py-0.5 rounded' :
                              val >= 80 ? 'text-green-700' : val >= 60 ? 'text-amber-700' : 'text-red-600'
                            }`}>
                              {val}%
                            </span>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-right">
                        <span className={`font-bold ${
                          c.avgScore >= 80 ? 'text-green-700' : c.avgScore >= 60 ? 'text-amber-700' : 'text-red-600'
                        }`}>
                          {c.avgScore}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${rec.style}`}>
                          {rec.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-charcoal/50">
                        {formatDate(c.completedAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {c.firstSessionId && (
                          <Link
                            to={`/hiring/candidates/${c.firstSessionId}`}
                            className="text-xs font-medium text-amber hover:underline"
                          >
                            Report
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
