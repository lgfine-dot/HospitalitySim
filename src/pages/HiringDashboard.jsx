import { useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requireHiringManager } from '../data/authStore';
import {
  getInvitations,
  getHiringSessions,
  getHiringStats,
  getUniqueRoles,
} from '../data/hiringStore';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatRelativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function statusBadge(status) {
  const styles = {
    pending: 'bg-blue-50 text-blue-600 border-blue-100',
    in_progress: 'bg-amber-50 text-amber-600 border-amber-100',
    completed: 'bg-green-50 text-green-600 border-green-100',
    expired: 'bg-charcoal/5 text-charcoal/40 border-charcoal/10',
  };
  const labels = { pending: 'Pending', in_progress: 'In Progress', completed: 'Completed', expired: 'Expired' };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${styles[status] || styles.pending}`}>
      {labels[status] || status}
    </span>
  );
}

export default function HiringDashboard() {
  const navigate = useNavigate();
  const user = requireHiringManager();

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'HospitalitySim — Hiring Dashboard';
  }, []);

  const stats = useMemo(() => user ? getHiringStats(user.id) : {}, [user]);
  const roles = useMemo(() => user ? getUniqueRoles(user.id) : [], [user]);
  const invitations = useMemo(() => user ? getInvitations().filter((i) => i.createdBy === user.id) : [], [user]);
  const sessions = useMemo(() => getHiringSessions(), []);

  // Recent completions
  const recentCompletions = useMemo(() => {
    return invitations
      .filter((i) => i.status === 'completed')
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 8)
      .map((inv) => {
        const invSessions = sessions.filter((s) => s.invitationId === inv.id);
        const avgScore = invSessions.length > 0
          ? Math.round(invSessions.reduce((sum, s) => sum + s.totalScore, 0) / invSessions.length)
          : 0;
        return { ...inv, avgScore, sessionCount: invSessions.length };
      });
  }, [invitations, sessions]);

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight mb-1">
            Hiring Assessments
          </h1>
          <p className="text-sm text-charcoal/50">{user.company}</p>
        </div>
        <Link
          to="/hiring/new"
          className="px-5 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New invitation
        </Link>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { value: stats.completedThisMonth || 0, label: 'Screened this month' },
          { value: stats.avgScore ? `${stats.avgScore}%` : '—', label: 'Average score' },
          { value: stats.activeRoles || 0, label: 'Active roles' },
          { value: stats.totalInvitations || 0, label: 'Total invitations' },
        ].map((m) => (
          <div key={m.label} className="bg-white rounded-xl border border-charcoal/8 p-5">
            <span className="font-heading text-3xl font-bold">{m.value}</span>
            <p className="text-sm text-charcoal/50 mt-1">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Active roles */}
      <section className="mb-10">
        <h2 className="font-heading text-xl font-semibold mb-4">Roles</h2>
        {roles.length === 0 ? (
          <div className="bg-white rounded-xl border border-charcoal/8 p-8 text-center">
            <p className="text-charcoal/40 mb-3">No roles yet. Create your first hiring invitation.</p>
            <Link to="/hiring/new" className="text-sm text-amber hover:underline">Create invitation</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {roles.map((role) => (
              <div key={role.roleTitle} className="bg-white rounded-xl border border-charcoal/8 p-5">
                <h3 className="font-semibold mb-2">{role.roleTitle}</h3>
                <div className="flex items-center gap-3 text-sm text-charcoal/50 mb-3">
                  <span>{role.candidates} candidate{role.candidates !== 1 ? 's' : ''}</span>
                  <span>&middot;</span>
                  <span>{role.completed} completed</span>
                </div>
                {role.completed >= 2 && (
                  <Link
                    to={`/hiring/roles/${encodeURIComponent(role.roleTitle)}/compare`}
                    className="text-xs font-medium text-amber hover:underline"
                  >
                    Compare candidates
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent completions */}
      {recentCompletions.length > 0 && (
        <section className="mb-10">
          <h2 className="font-heading text-xl font-semibold mb-4">Recent completions</h2>
          <div className="bg-white rounded-xl border border-charcoal/8 divide-y divide-charcoal/5">
            {recentCompletions.map((inv) => {
              // Find first session to link to report
              const firstSession = sessions.find((s) => s.invitationId === inv.id);
              return (
                <div key={inv.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-amber/10 text-amber font-heading font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {inv.candidateName.split(' ').map((w) => w[0]).join('')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{inv.candidateName}</p>
                      <p className="text-xs text-charcoal/40">{inv.roleTitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className={`text-sm font-semibold ${
                      inv.avgScore >= 80 ? 'text-green-700' : inv.avgScore >= 60 ? 'text-amber-700' : 'text-red-600'
                    }`}>
                      {inv.avgScore}%
                    </span>
                    <span className="text-xs text-charcoal/30">{formatRelativeTime(inv.completedAt)}</span>
                    {firstSession && (
                      <Link
                        to={`/hiring/candidates/${firstSession.id}`}
                        className="text-xs font-medium text-amber hover:underline"
                      >
                        View report
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* All invitations */}
      <section className="mb-10">
        <h2 className="font-heading text-xl font-semibold mb-4">All invitations</h2>
        {invitations.length === 0 ? (
          <p className="text-sm text-charcoal/40">No invitations created yet.</p>
        ) : (
          <div className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-charcoal/8 bg-charcoal/[0.02]">
                    <th className="text-left px-4 py-3 font-semibold text-charcoal/60">Candidate</th>
                    <th className="text-left px-4 py-3 font-semibold text-charcoal/60">Role</th>
                    <th className="text-left px-4 py-3 font-semibold text-charcoal/60">Status</th>
                    <th className="text-left px-4 py-3 font-semibold text-charcoal/60">Created</th>
                    <th className="text-left px-4 py-3 font-semibold text-charcoal/60">Expires</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {[...invitations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((inv) => {
                    const invSessions = sessions.filter((s) => s.invitationId === inv.id);
                    const firstSession = invSessions[0];
                    return (
                      <tr key={inv.id} className="border-b border-charcoal/5 last:border-0 hover:bg-charcoal/[0.01]">
                        <td className="px-4 py-3">
                          <p className="font-medium">{inv.candidateName}</p>
                          <p className="text-xs text-charcoal/40">{inv.candidateEmail}</p>
                        </td>
                        <td className="px-4 py-3 text-charcoal/70">{inv.roleTitle}</td>
                        <td className="px-4 py-3">{statusBadge(inv.status)}</td>
                        <td className="px-4 py-3 text-charcoal/50">{formatDate(inv.createdAt)}</td>
                        <td className="px-4 py-3 text-charcoal/50">{formatDate(inv.expiresAt)}</td>
                        <td className="px-4 py-3 text-right">
                          {inv.status === 'completed' && firstSession ? (
                            <Link to={`/hiring/candidates/${firstSession.id}`} className="text-xs font-medium text-amber hover:underline">
                              Report
                            </Link>
                          ) : inv.status === 'pending' ? (
                            <button
                              onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/assess/${inv.token}`); }}
                              className="text-xs font-medium text-charcoal/40 hover:text-amber transition-colors"
                            >
                              Copy link
                            </button>
                          ) : null}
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
    </div>
  );
}
