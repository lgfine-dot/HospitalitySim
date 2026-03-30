const SESSIONS_KEY = 'hospitality-sim-sessions';
const NOTES_KEY = 'hospitality-sim-instructor-notes';
const SHARE_TOKENS_KEY = 'hospitality-sim-share-tokens';

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getAllSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getSessionsByScenario(scenarioId) {
  return getAllSessions().filter((s) => String(s.scenarioId) === String(scenarioId));
}

export function getSessionsByUser(userId) {
  return getAllSessions().filter((s) => s.userId === userId);
}

export function saveSession({ scenarioId, userId, studentName, selections, scores, dimensionLabels }) {
  const maxPerDimension = selections.length * 9;
  const dimPcts = scores.map((s) => Math.round((s / maxPerDimension) * 100));
  const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);

  const session = {
    sessionId: generateId(),
    scenarioId,
    userId: userId || '',
    timestamp: new Date().toISOString(),
    studentName: studentName || '',
    selections,
    scores,
    dimensionLabels,
    totalScore,
  };

  const sessions = getAllSessions();
  sessions.push(session);
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch { /* ignore */ }

  return session;
}

export function getStudentName() {
  try {
    return localStorage.getItem('hospitality-sim-student-name') || '';
  } catch {
    return '';
  }
}

export function setStudentName(name) {
  try {
    localStorage.setItem('hospitality-sim-student-name', name);
  } catch { /* ignore */ }
}

// Instructor notes per student
export function getInstructorNotes(userId) {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const all = raw ? JSON.parse(raw) : {};
    return all[userId] || [];
  } catch {
    return [];
  }
}

export function addInstructorNote(userId, text) {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const all = raw ? JSON.parse(raw) : {};
    if (!all[userId]) all[userId] = [];
    all[userId].push({
      id: generateId(),
      text,
      timestamp: new Date().toISOString(),
    });
    localStorage.setItem(NOTES_KEY, JSON.stringify(all));
    return all[userId];
  } catch {
    return [];
  }
}

export function deleteInstructorNote(userId, noteId) {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const all = raw ? JSON.parse(raw) : {};
    if (all[userId]) {
      all[userId] = all[userId].filter((n) => n.id !== noteId);
      localStorage.setItem(NOTES_KEY, JSON.stringify(all));
    }
    return all[userId] || [];
  } catch {
    return [];
  }
}

// ─── Share tokens for public profiles ───

function getShareTokens() {
  try {
    const raw = localStorage.getItem(SHARE_TOKENS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

export function getOrCreateShareToken(userId) {
  const tokens = getShareTokens();
  if (tokens[userId]) return tokens[userId];
  const token = generateId().replace(/-/g, '').slice(0, 16);
  tokens[userId] = token;
  try { localStorage.setItem(SHARE_TOKENS_KEY, JSON.stringify(tokens)); } catch {}
  return token;
}

export function getUserIdByShareToken(token) {
  const tokens = getShareTokens();
  return Object.entries(tokens).find(([, t]) => t === token)?.[0] || null;
}
