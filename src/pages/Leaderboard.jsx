import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getCurrentUser } from '../data/authStore';
import { getSessionsByScenario } from '../data/sessionStore';
import { findScenarioById } from '../data/scenarioStore';
import { getUserById, getStudents } from '../data/users';
import {
  getCompetitionByScenario,
  isCompetitionLive,
  isCompetitionEnded,
  getPlatformTopScores,
  getInstitutionRank,
  getTeamsByCompetition,
} from '../data/competitionStore';

const GOLD = '#B8860B';
const SILVER = '#9CA3AF';
const BRONZE = '#CD7F32';
const BG = '#1C1C1A';

function formatDuration(ms) {
  if (!ms) return '—';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function privacyName(fullName, showFull) {
  if (showFull || !fullName) return fullName || 'Anonymous';
  const parts = fullName.split(' ');
  if (parts.length < 2) return fullName;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

// ─── Confetti ───
function Confetti({ active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      vx: (Math.random() - 0.5) * 3,
      vy: 2 + Math.random() * 4,
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 10,
      color: ['#B8860B', '#FFD700', '#FFA500', '#FFFFFF', '#C17D2A'][Math.floor(Math.random() * 5)],
    }));

    let frame;
    let elapsed = 0;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, 1 - elapsed / 3000);
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.vy += 0.1;
      });
      elapsed += 16;
      if (elapsed < 3000) frame = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(frame);
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} className="fixed inset-0 z-50 pointer-events-none" />;
}

// ─── Rank Badge ───
function RankBadge({ rank }) {
  if (rank === 1) return <span className="text-2xl">&#x1F947;</span>;
  if (rank === 2) return <span className="text-2xl">&#x1F948;</span>;
  if (rank === 3) return <span className="text-2xl">&#x1F949;</span>;
  return <span className="text-sm font-bold text-white/40">#{rank}</span>;
}

// ─── Main Leaderboard ───
export default function Leaderboard() {
  const { scenarioId } = useParams();
  const user = getCurrentUser();
  const scenario = findScenarioById(scenarioId);
  const competition = getCompetitionByScenario(scenarioId);
  const [tab, setTab] = useState('class');
  const [sessions, setSessions] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const prevLeaderRef = useRef(null);
  const students = useMemo(() => getStudents(), []);

  const live = competition && isCompetitionLive(competition);
  const ended = competition && isCompetitionEnded(competition);
  const showScores = competition?.showScoresDuring || ended;
  const showFullNames = competition?.showFullNames ?? true;

  // Load sessions and poll
  const loadSessions = useCallback(() => {
    const s = getSessionsByScenario(scenarioId);
    setSessions(s);
  }, [scenarioId]);

  useEffect(() => {
    loadSessions();
    if (live) {
      const interval = setInterval(loadSessions, 15000);
      return () => clearInterval(interval);
    }
  }, [loadSessions, live]);

  useEffect(() => {
    document.title = scenario ? `Leaderboard — ${scenario.title}` : 'Leaderboard';
  }, [scenario]);

  // Build ranked entries
  const leaderboard = useMemo(() => {
    // Only sessions within competition window
    const validSessions = competition
      ? sessions.filter((s) => {
          const t = new Date(s.timestamp);
          return t >= new Date(competition.startTime) && t <= new Date(competition.endTime);
        })
      : sessions;

    // Keep best per student
    const bestByStudent = {};
    validSessions.forEach((s) => {
      const key = s.userId || s.studentName || s.sessionId;
      if (!bestByStudent[key] || s.totalScore > bestByStudent[key].totalScore) {
        bestByStudent[key] = s;
      }
    });

    return Object.values(bestByStudent)
      .sort((a, b) => b.totalScore - a.totalScore || new Date(a.timestamp) - new Date(b.timestamp))
      .map((s, i) => ({ ...s, rank: i + 1 }));
  }, [sessions, competition]);

  // Confetti when #1 changes
  useEffect(() => {
    if (leaderboard.length > 0) {
      const currentLeader = leaderboard[0]?.userId || leaderboard[0]?.studentName;
      if (prevLeaderRef.current && currentLeader !== prevLeaderRef.current) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3500);
      }
      prevLeaderRef.current = currentLeader;
    }
  }, [leaderboard]);

  // Waiting students (enrolled but not completed)
  const completedIds = new Set(leaderboard.map((s) => s.userId).filter(Boolean));
  const waitingStudents = students.filter((s) => !completedIds.has(s.id));

  // Team debate results
  const teams = useMemo(() => {
    if (!competition?.teamDebateMode) return [];
    return getTeamsByCompetition(competition.id);
  }, [competition]);

  // Cross-university data
  const platformScores = useMemo(() => getPlatformTopScores(scenarioId), [scenarioId]);
  const cohortAvg = leaderboard.length > 0
    ? Math.round(leaderboard.reduce((s, x) => s + x.totalScore, 0) / leaderboard.length)
    : 0;
  const instRank = useMemo(() => {
    return getInstitutionRank(scenarioId, 'West Virginia University', cohortAvg);
  }, [scenarioId, cohortAvg]);

  if (!scenario) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: BG }}>
        <p className="text-white/40">Scenario not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: BG }}>
      <Confetti active={showConfetti} />

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <Link to={user?.role === 'instructor' ? '/instructor/scenarios' : '/'} className="text-xs text-white/30 hover:text-white/50 transition-colors">
            &larr; Back
          </Link>
          {live && (
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: GOLD }} />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ backgroundColor: GOLD }} />
              </span>
              <span className="text-xs font-bold uppercase tracking-widest" style={{ color: GOLD }}>Live</span>
            </div>
          )}
          {ended && <span className="text-xs font-semibold text-white/30 uppercase tracking-wider">Competition ended</span>}
        </div>

        <h1 className="font-heading text-2xl md:text-3xl font-bold text-white tracking-tight mb-1">
          {scenario.title}
        </h1>
        <p className="text-sm text-white/40 mb-6">{scenario.subtitle}</p>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-white/10">
          {['class', 'platform', ...(competition?.teamDebateMode ? ['teams'] : [])].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-sm font-medium transition-colors relative capitalize ${
                tab === t ? 'text-white' : 'text-white/30 hover:text-white/60'
              }`}
            >
              {t === 'class' ? 'Class Leaderboard' : t === 'platform' ? 'Platform Ranking' : 'Team Debate'}
              {tab === t && <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t" style={{ backgroundColor: GOLD }} />}
            </button>
          ))}
        </div>

        {/* ─── Class Leaderboard Tab ─── */}
        {tab === 'class' && (
          <>
            {/* Top 3 podium */}
            {leaderboard.length >= 1 && showScores && (
              <div className="grid grid-cols-3 gap-3 mb-8">
                {[1, 0, 2].map((podiumIdx) => {
                  const entry = leaderboard[podiumIdx];
                  if (!entry) return <div key={podiumIdx} />;
                  const colors = [GOLD, SILVER, BRONZE];
                  const color = colors[entry.rank - 1] || SILVER;
                  const isMe = user && entry.userId === user.id;

                  return (
                    <div
                      key={entry.sessionId}
                      className={`rounded-xl p-5 text-center border ${podiumIdx === 0 ? 'row-start-1 scale-105' : ''}`}
                      style={{
                        borderColor: color + '40',
                        backgroundColor: color + '10',
                        order: podiumIdx === 0 ? -1 : podiumIdx,
                      }}
                    >
                      <RankBadge rank={entry.rank} />
                      <p className={`font-heading text-lg font-bold mt-2 ${isMe ? 'text-amber-300' : 'text-white'}`}>
                        {privacyName(entry.studentName, showFullNames)}
                      </p>
                      <p className="text-3xl font-heading font-bold mt-1" style={{ color }}>
                        {entry.totalScore}%
                      </p>
                      {isMe && <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">You</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full table */}
            <div className="rounded-xl border border-white/10 overflow-hidden mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10" style={{ backgroundColor: '#ffffff08' }}>
                    <th className="text-left px-4 py-3 font-semibold text-white/40 w-12">Rank</th>
                    <th className="text-left px-4 py-3 font-semibold text-white/40">Name</th>
                    {showScores && <th className="text-right px-4 py-3 font-semibold text-white/40">Score</th>}
                    <th className="text-right px-4 py-3 font-semibold text-white/40">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry) => {
                    const isMe = user && entry.userId === user.id;
                    return (
                      <tr
                        key={entry.sessionId}
                        className={`border-b border-white/5 ${isMe ? 'bg-amber-900/20' : 'hover:bg-white/[0.02]'}`}
                      >
                        <td className="px-4 py-3">
                          {entry.rank <= 3 ? <RankBadge rank={entry.rank} /> : <span className="text-white/30">#{entry.rank}</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-medium ${isMe ? 'text-amber-300' : 'text-white/80'}`}>
                            {privacyName(entry.studentName, showFullNames)}
                          </span>
                          {isMe && <span className="ml-2 text-[10px] font-semibold text-amber-400 uppercase">You</span>}
                        </td>
                        {showScores && (
                          <td className="px-4 py-3 text-right">
                            <span className={`font-bold ${
                              entry.totalScore >= 80 ? 'text-green-400' : entry.totalScore >= 60 ? 'text-amber-400' : 'text-red-400'
                            }`}>
                              {entry.totalScore}%
                            </span>
                          </td>
                        )}
                        <td className="px-4 py-3 text-right text-white/30">
                          {new Date(entry.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Waiting students */}
                  {live && waitingStudents.map((stu) => {
                    const isMe = user && stu.id === user.id;
                    return (
                      <tr key={stu.id} className={`border-b border-white/5 ${isMe ? 'bg-amber-900/10' : ''}`}>
                        <td className="px-4 py-3 text-white/15">—</td>
                        <td className="px-4 py-3">
                          <span className="text-white/25">{privacyName(stu.name, showFullNames)}</span>
                          {isMe && <span className="ml-2 text-[10px] font-semibold text-amber-400 uppercase">You</span>}
                        </td>
                        {showScores && <td className="px-4 py-3 text-right text-white/15">—</td>}
                        <td className="px-4 py-3 text-right">
                          <span className="text-white/20 text-xs animate-pulse">Waiting for results...</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Student CTA if not completed */}
            {user && user.role === 'student' && !completedIds.has(user.id) && live && (
              <div className="rounded-xl border border-amber-600/30 bg-amber-900/10 p-5 text-center mb-6">
                <p className="text-amber-300 font-medium mb-2">Complete the scenario to see your ranking</p>
                <Link
                  to={`/scenario/${scenarioId}`}
                  className="inline-block px-6 py-2.5 text-sm font-semibold rounded-lg text-white"
                  style={{ backgroundColor: GOLD }}
                >
                  Start Scenario
                </Link>
              </div>
            )}

            {live && (
              <p className="text-[10px] text-white/20 text-center">Auto-refreshes every 15 seconds</p>
            )}
          </>
        )}

        {/* ─── Platform Ranking Tab ─── */}
        {tab === 'platform' && (
          <div>
            {/* Institution ranking */}
            {cohortAvg > 0 && (
              <div className="rounded-xl border p-5 mb-6" style={{ borderColor: GOLD + '40', backgroundColor: GOLD + '10' }}>
                <p className="text-white font-medium text-center">
                  WVU ranks <span className="font-heading text-2xl font-bold mx-1" style={{ color: GOLD }}>#{instRank.rank}</span>
                  among {instRank.total} institutions on this scenario
                </p>
                <p className="text-xs text-white/30 text-center mt-1">Cohort average: {cohortAvg}%</p>
              </div>
            )}

            {/* Top 10 platform scores */}
            <h3 className="text-sm font-semibold text-white/50 uppercase tracking-wider mb-3">Top 10 Platform Scores</h3>
            <div className="rounded-xl border border-white/10 overflow-hidden mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10" style={{ backgroundColor: '#ffffff08' }}>
                    <th className="text-left px-4 py-3 font-semibold text-white/40 w-12">Rank</th>
                    <th className="text-left px-4 py-3 font-semibold text-white/40">Name</th>
                    <th className="text-left px-4 py-3 font-semibold text-white/40">Institution</th>
                    <th className="text-right px-4 py-3 font-semibold text-white/40">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {platformScores.map((entry, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        {i < 3 ? <RankBadge rank={i + 1} /> : <span className="text-white/30">#{i + 1}</span>}
                      </td>
                      <td className="px-4 py-3 text-white/80 font-medium">{entry.firstName}</td>
                      <td className="px-4 py-3 text-white/40">{entry.institution}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-bold ${
                          entry.score >= 80 ? 'text-green-400' : entry.score >= 60 ? 'text-amber-400' : 'text-red-400'
                        }`}>
                          {entry.score}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[10px] text-white/20 text-center">Platform rankings update weekly</p>
          </div>
        )}

        {/* ─── Team Debate Tab ─── */}
        {tab === 'teams' && competition?.teamDebateMode && (
          <div>
            {teams.length === 0 ? (
              <p className="text-white/30 text-center py-8">No team pairings created yet.</p>
            ) : (
              <div className="space-y-4">
                {teams.map((team) => {
                  const memberNames = team.members.map((id) => {
                    const u = getUserById(id);
                    return u ? privacyName(u.name, showFullNames) : 'Unknown';
                  });
                  const decKeys = Object.keys(team.decisions || {}).sort();
                  const agreements = decKeys.filter((k) => team.decisions[k]?.agreed).length;
                  const disagreements = decKeys.filter((k) => !team.decisions[k]?.agreed && Object.keys(team.decisions[k]?.votes || {}).length >= 2).length;

                  return (
                    <div key={team.id} className="rounded-xl border border-white/10 p-5" style={{ backgroundColor: '#ffffff05' }}>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-white">{team.teamName}</h4>
                        {decKeys.length > 0 && (
                          <div className="flex gap-2 text-xs">
                            <span className="text-green-400">{agreements} agreed</span>
                            {disagreements > 0 && <span className="text-red-400">{disagreements} split</span>}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 mb-3">
                        {memberNames.map((name, i) => (
                          <span key={i} className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/70">
                            {name}
                          </span>
                        ))}
                      </div>
                      {decKeys.length > 0 && (
                        <div className="space-y-1.5">
                          {decKeys.map((k) => {
                            const dec = team.decisions[k];
                            const votes = Object.entries(dec.votes || {});
                            return (
                              <div key={k} className="flex items-center gap-2 text-xs">
                                <span className="text-white/30 w-10">D{Number(k) + 1}</span>
                                {dec.agreed ? (
                                  <span className="px-2 py-0.5 rounded bg-green-900/30 text-green-400 font-medium">
                                    Agreed — Option {['A','B','C','D'][dec.choice]}
                                  </span>
                                ) : dec.timedOut ? (
                                  <span className="px-2 py-0.5 rounded bg-red-900/30 text-red-400 font-medium">
                                    Timer expired — Split decision
                                  </span>
                                ) : votes.length >= 2 ? (
                                  <span className="px-2 py-0.5 rounded bg-amber-900/30 text-amber-400 font-medium">
                                    Disagreed — {votes.map(([uid, v]) => {
                                      const u = getUserById(uid);
                                      return `${u?.firstName || '?'}: ${['A','B','C','D'][v]}`;
                                    }).join(', ')}
                                  </span>
                                ) : (
                                  <span className="text-white/20 animate-pulse">Waiting...</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {decKeys.length === 0 && (
                        <p className="text-xs text-white/20">No decisions submitted yet</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
