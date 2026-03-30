const NOTIFICATIONS_KEY = 'hospitality-sim-notifications';

function generateId() {
  return 'notif-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

export function getNotifications(userId) {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    return all.filter((n) => n.userId === userId).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } catch { return []; }
}

function saveAllNotifications(list) {
  try { localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list)); } catch {}
}

export function addNotification({ userId, type, title, body, link }) {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    all.push({
      id: generateId(),
      userId,
      type, // completion, scenario_published, leaderboard, hiring_complete, invitation
      title,
      body,
      link: link || null,
      read: false,
      timestamp: new Date().toISOString(),
    });
    saveAllNotifications(all);
  } catch {}
}

export function markAllRead(userId) {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    all.forEach((n) => { if (n.userId === userId) n.read = true; });
    saveAllNotifications(all);
  } catch {}
}

export function markRead(notifId) {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    const all = raw ? JSON.parse(raw) : [];
    const n = all.find((x) => x.id === notifId);
    if (n) n.read = true;
    saveAllNotifications(all);
  } catch {}
}

export function getUnreadCount(userId) {
  return getNotifications(userId).filter((n) => !n.read).length;
}

// ─── Auto-generate notifications on events ───

export function notifyStudentCompletion(instructorId, studentName, scenarioTitle, score) {
  addNotification({
    userId: instructorId,
    type: 'completion',
    title: 'Student completed scenario',
    body: `${studentName} scored ${score}% on ${scenarioTitle}`,
    link: '/instructor',
  });
}

export function notifyResultsReady(studentId, scenarioTitle, score, scenarioId) {
  addNotification({
    userId: studentId,
    type: 'completion',
    title: 'Your results are ready',
    body: `You scored ${score}% on ${scenarioTitle}`,
    link: `/results/${scenarioId}`,
  });
}

export function notifyHiringComplete(hiringManagerId, candidateName, roleTitle, sessionId) {
  addNotification({
    userId: hiringManagerId,
    type: 'hiring_complete',
    title: 'Assessment complete',
    body: `${candidateName} completed the ${roleTitle} assessment`,
    link: `/hiring/candidates/${sessionId}`,
  });
}

export function notifyScenarioPublished(studentIds, scenarioTitle) {
  studentIds.forEach((id) => {
    addNotification({
      userId: id,
      type: 'scenario_published',
      title: 'New scenario available',
      body: `${scenarioTitle} has been published`,
      link: '/',
    });
  });
}
