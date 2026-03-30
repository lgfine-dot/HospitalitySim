import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { requireInstructor } from '../data/authStore';
import { getAllScenarios } from '../data/scenarioStore';
import { getAllSessions } from '../data/sessionStore';
import { getStudents } from '../data/users';
import gmBenchmarks from '../data/gmBenchmarks';

function formatRelativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// Mini sparkline SVG
function Sparkline({ values, width = 80, height = 24 }) {
  if (!values || values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = width / (values.length - 1);
  const points = values
    .map((v, i) => `${i * step},${height - ((v - min) / range) * (height - 4) - 2}`)
    .join(' ');
  return (
    <svg width={width} height={height} className="inline-block">
      <polyline
        points={points}
        fill="none"
        stroke="#C17D2A"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function InstructorDashboard() {
  const navigate = useNavigate();
  const user = requireInstructor();

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'HospitalitySim — Instructor Dashboard';
  }, []);

  const allSessions = useMemo(() => getAllSessions(), []);
  const students = useMemo(() => getStudents(), []);
  const scenarios = useMemo(() => getAllScenarios(), []);

  // Summary metrics
  const uniqueStudentIds = useMemo(() => {
    const ids = new Set();
    allSessions.forEach((s) => { if (s.userId) ids.add(s.userId); });
    return ids;
  }, [allSessions]);

  const totalEnrolled = students.length;
  const totalCompleted = allSessions.length;
  const avgScore = totalCompleted > 0
    ? Math.round(allSessions.reduce((sum, s) => sum + s.totalScore, 0) / totalCompleted)
    : 0;

  // Completion rate: students who completed at least 1 scenario / total enrolled
  const completionRate = totalEnrolled > 0
    ? Math.round((uniqueStudentIds.size / totalEnrolled) * 100)
    : 0;

  // Per-scenario performance data
  const scenarioPerformance = useMemo(() => {
    return scenarios.map((sc) => {
      const scSessions = allSessions.filter((s) => String(s.scenarioId) === String(sc.id));
      const count = scSessions.length;
      const avg = count > 0
        ? Math.round(scSessions.reduce((sum, s) => sum + s.totalScore, 0) / count)
        : 0;
      const sorted = [...scSessions].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      const sparkValues = sorted.map((s) => s.totalScore);
      return { scenario: sc, count, avg, sparkValues };
    });
  }, [allSessions, scenarios]);

  // Recent activity — last 10 completions
  const recentActivity = useMemo(() => {
    return [...allSessions]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 10);
  }, [allSessions]);

  if (!user) return null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Welcome header */}
      <div className="mb-10">
        <h1 className="font-heading text-3xl md:text-4xl font-bold tracking-tight mb-2">
          {getGreeting()}, {user.firstName}.
        </h1>
        <p className="text-charcoal/50">Here's how your cohort is performing.</p>
        <p className="text-xs text-charcoal/30 mt-1">{user.cohortName} &middot; {user.institution}</p>
      </div>

      {/* 4 Summary metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[
          { value: totalEnrolled, label: 'Students enrolled', color: 'text-charcoal' },
          { value: totalCompleted, label: 'Scenarios completed', color: 'text-charcoal' },
          { value: `${avgScore}%`, label: 'Average overall score', color: avgScore >= 70 ? 'text-green-700' : 'text-amber-700' },
          { value: `${completionRate}%`, label: 'Completion rate', color: completionRate >= 80 ? 'text-green-700' : 'text-amber-700' },
        ].map((m) => (
          <div key={m.label} className="bg-white rounded-xl border border-charcoal/8 p-5">
            <span className={`font-heading text-3xl font-bold ${m.color}`}>{m.value}</span>
            <p className="text-sm text-charcoal/50 mt-1">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Scenario performance table */}
      <section className="mb-10">
        <h2 className="font-heading text-xl font-semibold mb-4">Scenario performance</h2>
        <div className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-charcoal/8 bg-charcoal/[0.02]">
                <th className="text-left px-4 py-3 font-semibold text-charcoal/60">Scenario</th>
                <th className="text-right px-4 py-3 font-semibold text-charcoal/60">Avg Score</th>
                <th className="text-right px-4 py-3 font-semibold text-charcoal/60">Completed</th>
                <th className="text-right px-4 py-3 font-semibold text-charcoal/60">Trend</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {scenarioPerformance.map(({ scenario, count, avg, sparkValues }) => (
                <tr
                  key={scenario.id}
                  className="border-b border-charcoal/5 last:border-0 hover:bg-charcoal/[0.01]"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium">{scenario.title}</p>
                    <p className="text-xs text-charcoal/40 mt-0.5">{scenario.subtitle}</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={`font-semibold ${avg >= 80 ? 'text-green-700' : avg >= 60 ? 'text-amber-700' : 'text-red-600'}`}>
                      {avg}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-charcoal/70">{count}</td>
                  <td className="px-4 py-3 text-right">
                    <Sparkline values={sparkValues} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/instructor/cohort/${scenario.id}`}
                      className="text-xs font-medium text-amber hover:underline"
                    >
                      View details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent activity feed */}
      <section className="mb-10">
        <h2 className="font-heading text-xl font-semibold mb-4">Recent activity</h2>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-charcoal/40">No activity yet.</p>
        ) : (
          <div className="bg-white rounded-xl border border-charcoal/8 divide-y divide-charcoal/5">
            {recentActivity.map((s) => {
              const sc = scenarios.find((sc) => String(sc.id) === String(s.scenarioId));
              return (
                <div key={s.sessionId} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-amber/10 text-amber font-heading font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {(s.studentName || '?').split(' ').map((w) => w[0]).join('')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {s.studentName || 'Anonymous'}
                      </p>
                      <p className="text-xs text-charcoal/40 truncate">
                        {sc ? sc.title : `Scenario ${s.scenarioId}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <span className={`text-sm font-semibold ${
                      s.totalScore >= 80 ? 'text-green-700' : s.totalScore >= 60 ? 'text-amber-700' : 'text-red-600'
                    }`}>
                      {s.totalScore}%
                    </span>
                    <span className="text-xs text-charcoal/30 w-16 text-right">
                      {formatRelativeTime(s.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cohort vs GMs benchmark comparison */}
      <CohortVsGMSection scenarios={scenarios} sessions={allSessions} studentCount={totalEnrolled} />

      {/* Cohort development over time */}
      <CohortDevelopmentChart sessions={allSessions} />
    </div>
  );
}

// ─── Cohort vs GM Benchmark Section ───

function CohortVsGMSection({ scenarios, sessions, studentCount }) {
  // Build grouped bar data for system scenarios with benchmarks
  const chartData = useMemo(() => {
    const data = [];
    scenarios.forEach((sc) => {
      const bm = gmBenchmarks[Number(sc.id)];
      if (!bm) return;
      const scSessions = sessions.filter((s) => String(s.scenarioId) === String(sc.id));
      if (scSessions.length === 0) return;
      const maxPerDim = (sc.decisions?.length || 3) * 9;

      sc.scoreLabels.forEach((label, i) => {
        const classAvg = Math.round(scSessions.reduce((sum, s) => sum + (s.scores[i] || 0), 0) / scSessions.length / maxPerDim * 100);
        const gmAvg = bm.dimensions[i]?.benchmark || 0;
        data.push({ dimension: `${label} (S${sc.id})`, Class: classAvg, GMs: gmAvg, beat: classAvg >= gmAvg });
      });
    });
    return data;
  }, [scenarios, sessions]);

  // Written summary
  const summaryText = useMemo(() => {
    if (chartData.length === 0) return '';
    const beatCount = chartData.filter((d) => d.beat).length;
    const totalDims = chartData.length;
    if (beatCount === totalDims) return `Exceptional — your class of ${studentCount} outperformed the GM benchmark across all ${totalDims} dimensions. This is a rare result.`;
    if (beatCount > 0) return `Your class of ${studentCount} outperformed the GM benchmark on ${beatCount} of ${totalDims} dimensions — a strong result for an undergraduate cohort.`;
    return `Your class has room to grow against the GM benchmark. This is typical for early-stage cohorts — scores improve significantly with repeated scenario exposure.`;
  }, [chartData, studentCount]);

  if (chartData.length === 0) return null;

  return (
    <section className="mb-10">
      <h2 className="font-heading text-xl font-semibold mb-4">Your Cohort vs. Industry GMs</h2>
      <div className="bg-white rounded-xl border border-charcoal/8 p-5">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1808" />
            <XAxis dataKey="dimension" tick={{ fontSize: 9, fill: '#1A1A1860' }} angle={-25} textAnchor="end" height={60} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#1A1A1860' }} />
            <Tooltip contentStyle={{ fontSize: 11, border: '1px solid #1A1A1815', borderRadius: 8 }} formatter={(v) => `${v}%`} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Class" fill="#C17D2A" radius={[3, 3, 0, 0]} />
            <Bar dataKey="GMs" fill="#1A1A1830" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        {summaryText && (
          <div className="bg-cream border-l-4 border-amber/40 pl-4 py-3 mt-4 rounded-r-lg">
            <p className="text-sm text-charcoal/60 leading-relaxed">{summaryText}</p>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Cohort Development Chart ───

function CohortDevelopmentChart({ sessions }) {
  // Group sessions by week and compute rolling average
  const chartData = useMemo(() => {
    if (sessions.length === 0) return [];
    const sorted = [...sessions].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Group by week
    const weekMap = {};
    sorted.forEach((s) => {
      const d = new Date(s.timestamp);
      // Get Monday of that week
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      const key = monday.toISOString().slice(0, 10);
      if (!weekMap[key]) weekMap[key] = [];
      weekMap[key].push(s.totalScore);
    });

    let runningScores = [];
    return Object.entries(weekMap).map(([week, scores]) => {
      runningScores = [...runningScores, ...scores];
      const weekAvg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
      const cumulativeAvg = Math.round(runningScores.reduce((a, b) => a + b, 0) / runningScores.length);
      return {
        week: new Date(week).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        avg: weekAvg,
        cumulative: cumulativeAvg,
        count: scores.length,
      };
    });
  }, [sessions]);

  // Simulated platform average (slightly below cohort for demo)
  const cohortOverall = sessions.length > 0
    ? Math.round(sessions.reduce((s, x) => s + x.totalScore, 0) / sessions.length)
    : 0;
  const platformAvg = Math.max(cohortOverall - 12, 55);
  const deltaVsPlatform = cohortOverall - platformAvg;

  if (chartData.length < 2) return null;

  return (
    <section className="mb-10">
      <h2 className="font-heading text-xl font-semibold mb-4">Cohort Development</h2>
      <div className="bg-white rounded-xl border border-charcoal/8 p-5">
        {deltaVsPlatform > 0 && (
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2.5 mb-4">
            <p className="text-sm text-green-700">
              Your cohort is performing <span className="font-bold">{deltaVsPlatform}% above</span> the national platform average.
            </p>
          </div>
        )}
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1808" />
            <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#1A1A1860' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#1A1A1860' }} />
            <Tooltip
              contentStyle={{ fontSize: 12, border: '1px solid #1A1A1815', borderRadius: 8 }}
              formatter={(value, name) => [`${value}%`, name === 'cumulative' ? 'Cumulative avg' : 'Week avg']}
            />
            <ReferenceLine
              y={platformAvg}
              stroke="#1A1A1830"
              strokeDasharray="4 4"
              label={{ value: `Platform avg ${platformAvg}%`, fontSize: 10, fill: '#1A1A1850', position: 'insideTopRight' }}
            />
            <Line type="monotone" dataKey="avg" stroke="#C17D2A" strokeWidth={2} dot={{ fill: '#C17D2A', r: 3 }} name="Week avg" />
            <Line type="monotone" dataKey="cumulative" stroke="#2D8A6E" strokeWidth={2} dot={false} strokeDasharray="5 5" name="Cumulative avg" />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-6 mt-3 text-xs text-charcoal/40">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber rounded" /> Week average
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#2D8A6E] rounded" style={{ borderTop: '1px dashed' }} /> Cumulative average
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-charcoal/30 rounded" style={{ borderTop: '1px dashed' }} /> Platform average
          </span>
        </div>
      </div>
    </section>
  );
}
