import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requireInstructor } from '../data/authStore';
import {
  getInstructorScenarios,
  deleteCustomScenario,
  duplicateCustomScenario,
  publishScenario,
  unpublishScenario,
} from '../data/scenarioStore';
import { getAllSessions } from '../data/sessionStore';
import { getStudents } from '../data/users';
import {
  getCompetitionByScenario,
  activateCompetition,
  deactivateCompetition,
  isCompetitionLive,
  saveTeamPairings,
  getTeamsByCompetition,
} from '../data/competitionStore';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'system', label: 'System' },
  { key: 'mine', label: 'Created by me' },
  { key: 'published', label: 'Published' },
  { key: 'drafts', label: 'Drafts' },
];

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ScenarioLibrary() {
  const navigate = useNavigate();
  const user = requireInstructor();
  const [filter, setFilter] = useState('all');
  const [scenarios, setScenarios] = useState([]);
  const [menuOpen, setMenuOpen] = useState(null);
  const [compPanel, setCompPanel] = useState(null); // scenarioId of open competition panel
  const [compForm, setCompForm] = useState({});

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'HospitalitySim — Scenario Library';
  }, []);

  // Load scenarios
  function loadScenarios() {
    setScenarios(getInstructorScenarios());
  }

  useEffect(() => {
    loadScenarios();
  }, []);

  const sessions = useMemo(() => getAllSessions(), []);

  // Completion counts by scenario id
  const completionCounts = useMemo(() => {
    const counts = {};
    sessions.forEach((s) => {
      const key = String(s.scenarioId);
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [sessions]);

  // Filtered scenarios
  const filtered = useMemo(() => {
    switch (filter) {
      case 'system': return scenarios.filter((s) => s.is_system);
      case 'mine': return scenarios.filter((s) => !s.is_system);
      case 'published': return scenarios.filter((s) => s.is_published);
      case 'drafts': return scenarios.filter((s) => !s.is_published && !s.is_system);
      default: return scenarios;
    }
  }, [scenarios, filter]);

  function handleDelete(id) {
    if (!confirm('Delete this scenario? This cannot be undone.')) return;
    deleteCustomScenario(id);
    loadScenarios();
    setMenuOpen(null);
  }

  function handleDuplicate(id) {
    duplicateCustomScenario(id);
    loadScenarios();
    setMenuOpen(null);
  }

  function handleTogglePublish(id, currentlyPublished) {
    if (currentlyPublished) unpublishScenario(id);
    else publishScenario(id);
    loadScenarios();
    setMenuOpen(null);
  }

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <Link to="/instructor" className="hover:text-amber transition-colors">Dashboard</Link>
        <span>/</span>
        <span className="text-charcoal/60">Scenarios</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">
          Scenario Library
        </h1>
        <Link
          to="/instructor/builder"
          className="px-5 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New scenario
        </Link>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-6 border-b border-charcoal/8 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap ${
              filter === f.key ? 'text-charcoal' : 'text-charcoal/40 hover:text-charcoal/70'
            }`}
          >
            {f.label}
            {filter === f.key && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber rounded-t" />
            )}
          </button>
        ))}
      </div>

      {/* Scenario grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-charcoal/40 mb-4">No scenarios match this filter.</p>
          <Link to="/instructor/builder" className="text-sm text-amber hover:underline">
            Create your first scenario
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((sc) => {
            const count = completionCounts[String(sc.id)] || 0;
            const isCustom = !sc.is_system;
            const isOpen = menuOpen === sc.id;

            return (
              <div
                key={sc.id}
                className="bg-white rounded-xl border border-charcoal/8 p-5 flex flex-col relative"
              >
                {/* Status badges */}
                <div className="flex items-center gap-1.5 mb-3">
                  {sc.is_system && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                      System
                    </span>
                  )}
                  {sc.is_published ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-100">
                      Published
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-charcoal/5 text-charcoal/40 border border-charcoal/10">
                      Draft
                    </span>
                  )}
                  {sc.difficulty && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-charcoal/[0.03] text-charcoal/30 capitalize">
                      {sc.difficulty}
                    </span>
                  )}
                </div>

                {/* Title & subtitle */}
                <h3 className="font-heading text-lg font-semibold mb-1 leading-snug">
                  {sc.title || 'Untitled Scenario'}
                </h3>
                <p className="text-xs text-charcoal/50 mb-3 flex-1">
                  {sc.subtitle || (sc.role ? `${sc.role} · ${sc.property?.split('—')[0]?.trim() || ''}` : '')}
                </p>

                {/* Meta */}
                <div className="flex items-center gap-3 text-xs text-charcoal/30 mb-4">
                  {sc.is_published && count > 0 && (
                    <span>{count} completion{count !== 1 ? 's' : ''}</span>
                  )}
                  {sc.updatedAt && (
                    <span>Edited {formatDate(sc.updatedAt)}</span>
                  )}
                  {!sc.updatedAt && sc.is_system && (
                    <span>Built-in scenario</span>
                  )}
                </div>

                {/* Competition status */}
                {(() => {
                  const comp = sc.is_published ? getCompetitionByScenario(sc.id) : null;
                  const live = comp && isCompetitionLive(comp);
                  return comp && live ? (
                    <div className="flex items-center gap-2 mb-3">
                      <span className="relative flex h-2.5 w-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" /></span>
                      <span className="text-[10px] font-semibold text-green-600">COMPETITION LIVE</span>
                      <Link to={`/leaderboard/${sc.id}`} className="text-[10px] text-amber font-medium hover:underline ml-auto">Leaderboard</Link>
                    </div>
                  ) : null;
                })()}

                {/* Accent color bar */}
                <div className="h-1 rounded-full mb-4" style={{ backgroundColor: sc.accentColor || '#C17D2A' }} />

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {sc.is_system ? (
                    <>
                      <Link
                        to={`/instructor/cohort/${sc.id}`}
                        className="flex-1 text-center px-3 py-2 text-xs font-semibold border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors"
                      >
                        Analytics
                      </Link>
                      <button
                        onClick={() => setCompPanel(compPanel === sc.id ? null : sc.id)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                          compPanel === sc.id ? 'bg-amber/10 text-amber' : 'text-charcoal/40 hover:text-amber'
                        }`}
                      >
                        Competition
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        to={`/instructor/builder/${sc.id}`}
                        className="flex-1 text-center px-3 py-2 text-xs font-semibold bg-amber/10 text-amber rounded-lg hover:bg-amber/20 transition-colors"
                      >
                        Edit
                      </Link>
                      {sc.is_published && (
                        <button
                          onClick={() => setCompPanel(compPanel === sc.id ? null : sc.id)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                            compPanel === sc.id ? 'bg-amber/10 text-amber' : 'text-charcoal/40 hover:text-amber'
                          }`}
                        >
                          Competition
                        </button>
                      )}
                    </>
                  )}

                  {/* More menu */}
                  {isCustom && (
                    <div className="relative">
                      <button
                        onClick={() => setMenuOpen(isOpen ? null : sc.id)}
                        className="px-2 py-2 text-charcoal/30 hover:text-charcoal/60 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01" />
                        </svg>
                      </button>
                      {isOpen && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />
                          <div className="absolute right-0 bottom-full mb-1 z-20 bg-white border border-charcoal/10 rounded-lg shadow-lg py-1 min-w-[160px]">
                            <button
                              onClick={() => handleDuplicate(sc.id)}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-charcoal/5 transition-colors"
                            >
                              Duplicate
                            </button>
                            <button
                              onClick={() => handleTogglePublish(sc.id, sc.is_published)}
                              className="w-full text-left px-4 py-2 text-sm hover:bg-charcoal/5 transition-colors"
                            >
                              {sc.is_published ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              onClick={() => handleDelete(sc.id)}
                              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Competition settings panel */}
                {compPanel === sc.id && sc.is_published && (
                  <CompetitionPanel
                    scenarioId={sc.id}
                    userId={user.id}
                    onClose={() => setCompPanel(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Competition Panel ───

function CompetitionPanel({ scenarioId, userId, onClose }) {
  const existing = getCompetitionByScenario(scenarioId);
  const students = getStudents();
  const [active, setActive] = useState(!!existing);
  const [showScoresDuring, setShowScoresDuring] = useState(existing?.showScoresDuring ?? true);
  const [showFullNames, setShowFullNames] = useState(existing?.showFullNames ?? true);
  const [teamDebateMode, setTeamDebateMode] = useState(existing?.teamDebateMode ?? false);
  const [startTime, setStartTime] = useState(
    existing ? existing.startTime.slice(0, 16) : new Date().toISOString().slice(0, 16)
  );
  const [endTime, setEndTime] = useState(
    existing ? existing.endTime.slice(0, 16) : new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );

  function handleActivate() {
    activateCompetition({
      scenarioId,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      showScoresDuring,
      showFullNames,
      teamDebateMode,
      createdBy: userId,
    });

    // Auto-create random team pairings if team debate mode
    if (teamDebateMode) {
      const shuffled = [...students].sort(() => Math.random() - 0.5);
      const pairs = [];
      for (let i = 0; i < shuffled.length - 1; i += 2) {
        pairs.push([shuffled[i].id, shuffled[i + 1].id]);
      }
      const comp = getCompetitionByScenario(scenarioId);
      if (comp) saveTeamPairings(comp.id, pairs);
    }

    setActive(true);
  }

  function handleDeactivate() {
    deactivateCompetition(scenarioId);
    setActive(false);
  }

  return (
    <div className="mt-4 pt-4 border-t border-charcoal/8">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold text-charcoal/60 uppercase tracking-wider">Competition Mode</h4>
        {active ? (
          <button onClick={handleDeactivate} className="text-[10px] font-semibold text-red-500 hover:text-red-600">
            Deactivate
          </button>
        ) : null}
      </div>

      {active ? (
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between text-charcoal/60">
            <span>Status</span>
            <span className="font-semibold text-green-600">Active</span>
          </div>
          <div className="flex items-center justify-between text-charcoal/60">
            <span>Scores visible during</span>
            <span className="font-medium">{showScoresDuring ? 'Yes' : 'After only'}</span>
          </div>
          <div className="flex items-center justify-between text-charcoal/60">
            <span>Team debate</span>
            <span className="font-medium">{teamDebateMode ? 'On' : 'Off'}</span>
          </div>
          <Link
            to={`/leaderboard/${scenarioId}`}
            className="block text-center w-full px-3 py-2 bg-[#1C1C1A] text-[#B8860B] text-xs font-semibold rounded-lg hover:bg-[#2a2a28] transition-colors mt-2"
          >
            Open Leaderboard
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-charcoal/40 block mb-0.5">Start</label>
              <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-2 py-1.5 text-xs rounded border border-charcoal/15 focus:outline-none focus:border-amber" />
            </div>
            <div>
              <label className="text-[10px] text-charcoal/40 block mb-0.5">End</label>
              <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-2 py-1.5 text-xs rounded border border-charcoal/15 focus:outline-none focus:border-amber" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-charcoal/60 cursor-pointer">
            <input type="checkbox" checked={showScoresDuring} onChange={(e) => setShowScoresDuring(e.target.checked)} className="accent-amber" />
            Show scores during competition
          </label>
          <label className="flex items-center gap-2 text-xs text-charcoal/60 cursor-pointer">
            <input type="checkbox" checked={showFullNames} onChange={(e) => setShowFullNames(e.target.checked)} className="accent-amber" />
            Show full names on leaderboard
          </label>
          <label className="flex items-center gap-2 text-xs text-charcoal/60 cursor-pointer">
            <input type="checkbox" checked={teamDebateMode} onChange={(e) => setTeamDebateMode(e.target.checked)} className="accent-amber" />
            Team debate mode (pairs of 2)
          </label>

          <button
            onClick={handleActivate}
            className="w-full px-3 py-2 bg-amber text-white text-xs font-semibold rounded-lg hover:bg-amber/90 transition-colors"
          >
            Activate Competition
          </button>
        </div>
      )}
    </div>
  );
}
