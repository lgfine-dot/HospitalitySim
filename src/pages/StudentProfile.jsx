import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { requireInstructor } from '../data/authStore';
import { getUserById } from '../data/users';
import { getSessionsByUser, getInstructorNotes, addInstructorNote, deleteInstructorNote } from '../data/sessionStore';
import { getAllScenarios } from '../data/scenarioStore';

const optionLabels = ['A', 'B', 'C', 'D'];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

// Simple longitudinal line chart
function LongitudinalChart({ sessions }) {
  if (sessions.length < 1) return null;

  const sorted = [...sessions].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const width = 400;
  const height = 120;
  const padX = 40;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = sorted.map((s, i) => {
    const x = sorted.length === 1 ? innerW / 2 : (i / (sorted.length - 1)) * innerW;
    const y = innerH - (s.totalScore / 100) * innerH;
    return { x: x + padX, y: y + padY, session: s };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-lg" preserveAspectRatio="xMidYMid meet">
      {/* Y-axis labels */}
      {[0, 50, 100].map((v) => {
        const y = padY + innerH - (v / 100) * innerH;
        return (
          <g key={v}>
            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#1A1A1810" strokeWidth="0.5" />
            <text x={padX - 6} y={y + 3} textAnchor="end" className="fill-charcoal/30" fontSize="8">{v}%</text>
          </g>
        );
      })}
      {/* Line */}
      <path d={pathD} fill="none" stroke="#C17D2A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Points */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#C17D2A" />
          <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="8" className="fill-charcoal/70 font-semibold">
            {p.session.totalScore}%
          </text>
          <text x={p.x} y={height - 4} textAnchor="middle" fontSize="7" className="fill-charcoal/30">
            {new Date(p.session.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function StudentProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const instructor = requireInstructor();
  const student = getUserById(userId);

  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [expandedSession, setExpandedSession] = useState(null);

  useEffect(() => {
    if (!instructor) navigate('/login');
  }, [instructor, navigate]);

  useEffect(() => {
    document.title = student
      ? `HospitalitySim — ${student.name}`
      : 'HospitalitySim';
  }, [student]);

  useEffect(() => {
    if (userId) setNotes(getInstructorNotes(userId));
  }, [userId]);

  const sessions = useMemo(() => {
    return getSessionsByUser(userId).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  }, [userId]);

  const scenarios = useMemo(() => getAllScenarios(), []);

  function handleAddNote() {
    if (!noteText.trim()) return;
    const updated = addInstructorNote(userId, noteText.trim());
    setNotes(updated);
    setNoteText('');
  }

  function handleDeleteNote(noteId) {
    const updated = deleteInstructorNote(userId, noteId);
    setNotes(updated);
  }

  if (!instructor || !student) return null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <Link to="/instructor" className="hover:text-amber transition-colors">Dashboard</Link>
        <span>/</span>
        <span className="text-charcoal/60">{student.name}</span>
      </div>

      {/* Student header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-full bg-amber/10 text-amber font-heading font-bold text-lg flex items-center justify-center flex-shrink-0">
          {student.name.split(' ').map((w) => w[0]).join('')}
        </div>
        <div>
          <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight">{student.name}</h1>
          <p className="text-sm text-charcoal/50">{student.email}</p>
        </div>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
          <span className="font-heading text-3xl font-bold">{sessions.length}</span>
          <p className="text-sm text-charcoal/50 mt-1">Scenarios completed</p>
        </div>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
          <span className={`font-heading text-3xl font-bold ${
            sessions.length > 0
              ? (Math.round(sessions.reduce((s, x) => s + x.totalScore, 0) / sessions.length) >= 70 ? 'text-green-700' : 'text-amber-700')
              : ''
          }`}>
            {sessions.length > 0 ? Math.round(sessions.reduce((s, x) => s + x.totalScore, 0) / sessions.length) + '%' : '--'}
          </span>
          <p className="text-sm text-charcoal/50 mt-1">Average score</p>
        </div>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5 text-center">
          <span className="font-heading text-3xl font-bold">
            {sessions.length > 0 ? Math.max(...sessions.map((s) => s.totalScore)) + '%' : '--'}
          </span>
          <p className="text-sm text-charcoal/50 mt-1">Best score</p>
        </div>
      </div>

      {/* Longitudinal performance chart */}
      {sessions.length > 1 && (
        <section className="mb-8">
          <h2 className="font-heading text-lg font-semibold mb-3">Performance over time</h2>
          <div className="bg-white rounded-xl border border-charcoal/8 p-5">
            <LongitudinalChart sessions={sessions} />
          </div>
        </section>
      )}

      {/* Completed scenarios with decision breakdown */}
      <section className="mb-8">
        <h2 className="font-heading text-lg font-semibold mb-4">Completed scenarios</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-charcoal/40">No completed scenarios yet.</p>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => {
              const sc = scenarios.find((sc) => String(sc.id) === String(s.scenarioId));
              if (!sc) return null;
              const maxPerDim = sc.decisions.length * 9;
              const dimPcts = s.scores.map((v) => Math.round((v / maxPerDim) * 100));
              const isExpanded = expandedSession === s.sessionId;

              return (
                <div key={s.sessionId} className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
                  <button
                    onClick={() => setExpandedSession(isExpanded ? null : s.sessionId)}
                    className="w-full text-left px-5 py-4 flex items-center justify-between gap-3 hover:bg-charcoal/[0.02] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{sc.title}</p>
                      <p className="text-xs text-charcoal/40 mt-0.5">{formatDate(s.timestamp)}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={`text-sm font-bold ${
                        s.totalScore >= 80 ? 'text-green-700' : s.totalScore >= 60 ? 'text-amber-700' : 'text-red-600'
                      }`}>
                        {s.totalScore}%
                      </span>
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
                            <span className={`text-lg font-bold ${
                              dimPcts[i] >= 80 ? 'text-green-700' : dimPcts[i] >= 60 ? 'text-amber-700' : 'text-red-600'
                            }`}>
                              {dimPcts[i]}%
                            </span>
                            <p className="text-xs text-charcoal/50">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Decision-by-decision */}
                      <div className="space-y-2">
                        {sc.decisions.map((dec, dIdx) => {
                          const pick = s.selections[dIdx];
                          const opt = dec.options[pick];
                          const style = opt.outcome === 'good'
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
                            <div key={dIdx} className={`rounded-lg border p-3 ${style}`}>
                              <div className="flex items-start gap-2">
                                <span className="text-xs font-semibold text-charcoal/40 mt-0.5">D{dIdx + 1}</span>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className={`text-xs font-semibold px-1.5 py-0.5 rounded ${badge}`}>
                                      Option {optionLabels[pick]} — {opt.outcome === 'good' ? 'Strong' : opt.outcome === 'bad' ? 'Weak' : 'Mixed'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-charcoal/60">{opt.text}</p>
                                  <p className="text-xs text-charcoal/40 italic mt-1">{opt.title}: {opt.detail.slice(0, 120)}...</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Instructor notes */}
      <section className="mb-8">
        <h2 className="font-heading text-lg font-semibold mb-4">Instructor Notes</h2>
        <div className="bg-white rounded-xl border border-charcoal/8 p-5">
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note about this student's performance..."
              className="flex-1 px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
              onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
            />
            <button
              onClick={handleAddNote}
              disabled={!noteText.trim()}
              className="px-5 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Add note
            </button>
          </div>

          {notes.length === 0 ? (
            <p className="text-sm text-charcoal/40">No notes yet.</p>
          ) : (
            <div className="space-y-2">
              {[...notes].reverse().map((note) => (
                <div key={note.id} className="flex items-start justify-between gap-3 bg-charcoal/[0.02] rounded-lg px-4 py-3">
                  <div>
                    <p className="text-sm text-charcoal/80">{note.text}</p>
                    <p className="text-xs text-charcoal/30 mt-1">{formatDateTime(note.timestamp)}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteNote(note.id)}
                    className="text-xs text-charcoal/30 hover:text-red-500 transition-colors flex-shrink-0"
                    title="Delete note"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
