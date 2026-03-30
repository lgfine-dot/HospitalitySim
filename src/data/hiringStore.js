const INVITATIONS_KEY = 'hospitality-sim-hiring-invitations';
const HIRING_SESSIONS_KEY = 'hospitality-sim-hiring-sessions';

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let token = '';
  for (let i = 0; i < 24; i++) token += chars[Math.floor(Math.random() * chars.length)];
  return token;
}

// ─── Invitations ───

export function getInvitations() {
  try {
    const raw = localStorage.getItem(INVITATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveInvitations(list) {
  try { localStorage.setItem(INVITATIONS_KEY, JSON.stringify(list)); } catch {}
}

export function getInvitationByToken(token) {
  return getInvitations().find((inv) => inv.token === token) || null;
}

export function getInvitationById(id) {
  return getInvitations().find((inv) => inv.id === id) || null;
}

export function getInvitationsByRole(roleTitle) {
  return getInvitations().filter((inv) => inv.roleTitle === roleTitle);
}

export function createInvitation({ candidateName, candidateEmail, roleTitle, company, scenarioIds, expiresAt, message, createdBy }) {
  const inv = {
    id: generateId(),
    token: generateToken(),
    candidateName,
    candidateEmail,
    roleTitle,
    company,
    scenarioIds, // array of scenario IDs
    expiresAt,
    message: message || '',
    createdBy,
    status: 'pending', // pending | in_progress | completed | expired
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  const list = getInvitations();
  list.push(inv);
  saveInvitations(list);
  return inv;
}

export function updateInvitationStatus(token, status) {
  const list = getInvitations();
  const inv = list.find((i) => i.token === token);
  if (inv) {
    inv.status = status;
    if (status === 'completed') inv.completedAt = new Date().toISOString();
    saveInvitations(list);
  }
  return inv;
}

export function deleteInvitation(id) {
  const list = getInvitations().filter((i) => i.id !== id);
  saveInvitations(list);
}

// Check if invitation is valid (not expired, not completed)
export function validateInvitation(token) {
  const inv = getInvitationByToken(token);
  if (!inv) return { valid: false, reason: 'not_found', invitation: null };
  if (inv.status === 'completed') return { valid: false, reason: 'completed', invitation: inv };
  if (new Date(inv.expiresAt) < new Date()) {
    // Auto-mark as expired
    updateInvitationStatus(token, 'expired');
    return { valid: false, reason: 'expired', invitation: inv };
  }
  if (inv.status === 'expired') return { valid: false, reason: 'expired', invitation: inv };
  return { valid: true, reason: null, invitation: inv };
}

// ─── Hiring Assessment Sessions ───

export function getHiringSessions() {
  try {
    const raw = localStorage.getItem(HIRING_SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveHiringSessions(list) {
  try { localStorage.setItem(HIRING_SESSIONS_KEY, JSON.stringify(list)); } catch {}
}

export function getHiringSessionById(id) {
  return getHiringSessions().find((s) => s.id === id) || null;
}

export function getHiringSessionsByInvitation(invitationId) {
  return getHiringSessions().filter((s) => s.invitationId === invitationId);
}

export function getHiringSessionsByRole(roleTitle) {
  return getHiringSessions().filter((s) => s.roleTitle === roleTitle);
}

// Save a single scenario result within a hiring assessment
export function saveHiringScenarioResult({ invitationId, scenarioId, candidateName, roleTitle, company, selections, scores, dimensionLabels, startTime, endTime }) {
  const maxPerDimension = selections.length * 9;
  const dimPcts = scores.map((s) => Math.round((s / maxPerDimension) * 100));
  const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);

  const session = {
    id: generateId(),
    invitationId,
    scenarioId,
    candidateName,
    roleTitle,
    company,
    selections,
    scores,
    dimensionLabels,
    totalScore,
    startTime,
    endTime,
    duration: endTime - startTime,
    timestamp: new Date().toISOString(),
  };

  const list = getHiringSessions();
  list.push(session);
  saveHiringSessions(list);
  return session;
}

// Get all completed sessions for an invitation (one per scenario)
export function getCompletedAssessment(invitationId) {
  return getHiringSessions().filter((s) => s.invitationId === invitationId);
}

// ─── Aggregated stats for hiring dashboard ───

export function getHiringStats(userId) {
  const invitations = getInvitations().filter((i) => i.createdBy === userId);
  const sessions = getHiringSessions();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const completedThisMonth = invitations.filter(
    (i) => i.status === 'completed' && new Date(i.completedAt) >= startOfMonth
  ).length;

  const completedSessions = sessions.filter((s) => {
    const inv = invitations.find((i) => i.id === s.invitationId);
    return inv && inv.status === 'completed';
  });

  const avgScore = completedSessions.length > 0
    ? Math.round(completedSessions.reduce((sum, s) => sum + s.totalScore, 0) / completedSessions.length)
    : 0;

  const activeRoles = new Set(
    invitations.filter((i) => i.status === 'pending' || i.status === 'in_progress').map((i) => i.roleTitle)
  ).size;

  return { completedThisMonth, avgScore, activeRoles, totalInvitations: invitations.length };
}

// ─── Unique roles for grouping ───

export function getUniqueRoles(userId) {
  const invitations = getInvitations().filter((i) => i.createdBy === userId);
  const roleMap = {};
  invitations.forEach((inv) => {
    if (!roleMap[inv.roleTitle]) {
      roleMap[inv.roleTitle] = { roleTitle: inv.roleTitle, invitations: [], candidates: 0, completed: 0 };
    }
    roleMap[inv.roleTitle].invitations.push(inv);
    roleMap[inv.roleTitle].candidates++;
    if (inv.status === 'completed') roleMap[inv.roleTitle].completed++;
  });
  return Object.values(roleMap);
}
