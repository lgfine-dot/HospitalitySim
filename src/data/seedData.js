import scenarios from './scenarios';
import users from './users';

const SEED_FLAG = 'hospitality-sim-seeded-v3';
const SESSIONS_KEY = 'hospitality-sim-sessions';
const NOTES_KEY = 'hospitality-sim-instructor-notes';
const GM_RESPONSES_KEY = 'hospitality-sim-gm-responses';
const HIRING_INVITATIONS_KEY = 'hospitality-sim-hiring-invitations';
const HIRING_SESSIONS_KEY = 'hospitality-sim-hiring-sessions';
const COMPETITIONS_KEY = 'hospitality-sim-competitions';
const CUSTOM_SCENARIOS_KEY = 'hospitality-sim-custom-scenarios';
const NOTIFICATIONS_KEY = 'hospitality-sim-notifications';

function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function daysAgo(d, h = 10) {
  const ts = new Date();
  ts.setDate(ts.getDate() - d);
  ts.setHours(h, Math.floor(Math.random() * 60), Math.floor(Math.random() * 60));
  return ts.toISOString();
}

function buildSession(s) {
  const scenario = scenarios.find((sc) => sc.id === s.scenarioId);
  const user = users.find((u) => u.id === s.userId);
  const scores = [0, 0, 0];
  s.selections.forEach((optIdx, decIdx) => {
    const option = scenario.decisions[decIdx].options[optIdx];
    scores[0] += option.scores[0];
    scores[1] += option.scores[1];
    scores[2] += option.scores[2];
  });
  const maxPerDim = scenario.decisions.length * 9;
  const dimPcts = scores.map((v) => Math.round((v / maxPerDim) * 100));
  const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);
  return {
    sessionId: generateId(),
    scenarioId: s.scenarioId,
    userId: s.userId,
    timestamp: daysAgo(s.daysAgo, s.hour || 10),
    studentName: user ? user.name : 'Unknown',
    selections: s.selections,
    scores,
    dimensionLabels: scenario.scoreLabels,
    totalScore,
  };
}

// ─── Student sessions — 10 students, varied completions over 3 weeks ───
const studentSessions = [
  // Elena — all 3, strong
  { userId: 'usr-stu-001', scenarioId: 1, selections: [2, 0, 0], daysAgo: 20, hour: 10 },
  { userId: 'usr-stu-001', scenarioId: 2, selections: [0, 0, 0], daysAgo: 14, hour: 14 },
  { userId: 'usr-stu-001', scenarioId: 3, selections: [0, 0, 0], daysAgo: 7, hour: 9 },
  // David — 2 scenarios, mixed
  { userId: 'usr-stu-002', scenarioId: 1, selections: [0, 2, 1], daysAgo: 19, hour: 11 },
  { userId: 'usr-stu-002', scenarioId: 2, selections: [2, 0, 3], daysAgo: 13, hour: 16 },
  // Sofia — all 3, consistently good
  { userId: 'usr-stu-003', scenarioId: 1, selections: [2, 0, 0], daysAgo: 18, hour: 13 },
  { userId: 'usr-stu-003', scenarioId: 2, selections: [0, 0, 3], daysAgo: 12, hour: 10 },
  { userId: 'usr-stu-003', scenarioId: 3, selections: [0, 0, 0], daysAgo: 5, hour: 15 },
  // James — 2 scenarios, weaker
  { userId: 'usr-stu-004', scenarioId: 1, selections: [3, 3, 2], daysAgo: 17, hour: 20 },
  { userId: 'usr-stu-004', scenarioId: 3, selections: [1, 1, 2], daysAgo: 8, hour: 18 },
  // Priya — 2 scenarios, moderate
  { userId: 'usr-stu-005', scenarioId: 1, selections: [1, 1, 0], daysAgo: 16, hour: 9 },
  { userId: 'usr-stu-005', scenarioId: 2, selections: [3, 2, 0], daysAgo: 11, hour: 12 },
  // Marcus — all 3, strong
  { userId: 'usr-stu-006', scenarioId: 1, selections: [2, 0, 0], daysAgo: 19, hour: 15 },
  { userId: 'usr-stu-006', scenarioId: 2, selections: [0, 0, 0], daysAgo: 13, hour: 10 },
  { userId: 'usr-stu-006', scenarioId: 3, selections: [0, 0, 0], daysAgo: 4, hour: 11 },
  // Hannah — 2, mixed
  { userId: 'usr-stu-007', scenarioId: 1, selections: [0, 1, 1], daysAgo: 15, hour: 17 },
  { userId: 'usr-stu-007', scenarioId: 2, selections: [2, 0, 3], daysAgo: 10, hour: 14 },
  // Liam — 1 scenario only
  { userId: 'usr-stu-008', scenarioId: 2, selections: [1, 2, 2], daysAgo: 12, hour: 19 },
  // Aisha — all 3, strong
  { userId: 'usr-stu-009', scenarioId: 1, selections: [2, 0, 0], daysAgo: 18, hour: 8 },
  { userId: 'usr-stu-009', scenarioId: 2, selections: [0, 0, 0], daysAgo: 11, hour: 11 },
  { userId: 'usr-stu-009', scenarioId: 3, selections: [0, 0, 0], daysAgo: 3, hour: 13 },
  // Carlos — 2, moderate-good
  { userId: 'usr-stu-010', scenarioId: 1, selections: [0, 0, 1], daysAgo: 17, hour: 12 },
  { userId: 'usr-stu-010', scenarioId: 3, selections: [0, 0, 0], daysAgo: 4, hour: 10 },
];

// ─── GM Benchmark responses — 8 per scenario ───
function buildGmResponses() {
  const titles = ['General Manager', 'Director of Operations', 'VP of Operations', 'Owner', 'Managing Director'];
  const propTypes = ['Luxury resort', 'Convention hotel', 'Boutique', 'Full-service urban', 'Management company', 'Ownership group'];
  const gmSelections = {
    1: [
      [2, 0, 0], [0, 0, 0], [2, 2, 0], [2, 0, 0], [0, 0, 0], [2, 0, 3], [0, 2, 0], [2, 0, 0],
    ],
    2: [
      [0, 0, 0], [0, 0, 3], [2, 0, 0], [0, 0, 0], [0, 0, 3], [2, 0, 0], [0, 2, 0], [0, 0, 0],
    ],
    3: [
      [0, 0, 0], [0, 0, 0], [0, 2, 0], [0, 0, 0], [3, 0, 0], [0, 0, 0], [0, 0, 0], [0, 2, 0],
    ],
  };

  const responses = [];
  [1, 2, 3].forEach((scenarioId) => {
    const sc = scenarios.find((s) => s.id === scenarioId);
    gmSelections[scenarioId].forEach((sels, i) => {
      const scores = [0, 0, 0];
      sels.forEach((optIdx, decIdx) => {
        const opt = sc.decisions[decIdx].options[optIdx];
        scores[0] += opt.scores[0]; scores[1] += opt.scores[1]; scores[2] += opt.scores[2];
      });
      const maxPerDim = sc.decisions.length * 9;
      const dimPcts = scores.map((v) => Math.round((v / maxPerDim) * 100));
      const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);
      responses.push({
        id: `gm-${scenarioId}-${i}`,
        scenarioId,
        gmTitle: titles[i % titles.length],
        yearsExperience: 12 + Math.floor(Math.random() * 20),
        propertyType: propTypes[i % propTypes.length],
        selections: sels,
        scores,
        dimensionLabels: sc.scoreLabels,
        totalScore,
        timestamp: daysAgo(30 + Math.floor(Math.random() * 30), 10 + i),
      });
    });
  });
  return responses;
}

// ─── Hiring invitations — 2 completed, 1 pending ───
function buildHiringData() {
  const invitations = [];
  const sessions = [];

  // Completed: Sarah Mitchell — Front Office Manager
  const inv1Token = 'demo-sarah-fom-' + Date.now().toString(36).slice(-6);
  invitations.push({
    id: 'hire-inv-001',
    token: inv1Token,
    candidateName: 'Sarah Mitchell',
    candidateEmail: 'sarah.mitchell@gmail.com',
    roleTitle: 'Front Office Manager',
    company: 'Marriott International',
    scenarioIds: [1, 3],
    expiresAt: daysAgo(-30),
    message: 'Looking forward to seeing your approach to front office leadership situations.',
    createdBy: 'usr-hiring-001',
    status: 'completed',
    createdAt: daysAgo(10),
    completedAt: daysAgo(8),
  });

  // Sarah's assessment sessions
  [1, 3].forEach((scenarioId) => {
    const sc = scenarios.find((s) => s.id === scenarioId);
    const sels = scenarioId === 1 ? [0, 0, 0] : [0, 0, 0];
    const scores = [0, 0, 0];
    sels.forEach((optIdx, decIdx) => {
      const opt = sc.decisions[decIdx].options[optIdx];
      scores[0] += opt.scores[0]; scores[1] += opt.scores[1]; scores[2] += opt.scores[2];
    });
    const maxPerDim = sc.decisions.length * 9;
    const dimPcts = scores.map((v) => Math.round((v / maxPerDim) * 100));
    const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);
    sessions.push({
      id: `hire-sess-sarah-${scenarioId}`,
      invitationId: 'hire-inv-001',
      scenarioId,
      candidateName: 'Sarah Mitchell',
      roleTitle: 'Front Office Manager',
      company: 'Marriott International',
      selections: sels,
      scores,
      dimensionLabels: sc.scoreLabels,
      totalScore,
      startTime: new Date(daysAgo(8)).getTime(),
      endTime: new Date(daysAgo(8)).getTime() + 900000,
      duration: 900000,
      timestamp: daysAgo(8),
    });
  });

  // Completed: James Park — Banquet Manager
  invitations.push({
    id: 'hire-inv-002',
    token: 'demo-james-bm-' + Date.now().toString(36).slice(-6),
    candidateName: 'James Park',
    candidateEmail: 'james.park@email.com',
    roleTitle: 'Banquet Manager',
    company: 'Marriott International',
    scenarioIds: [2],
    expiresAt: daysAgo(-20),
    message: '',
    createdBy: 'usr-hiring-001',
    status: 'completed',
    createdAt: daysAgo(7),
    completedAt: daysAgo(5),
  });

  const sc2 = scenarios.find((s) => s.id === 2);
  const sels2 = [2, 0, 0];
  const scores2 = [0, 0, 0];
  sels2.forEach((optIdx, decIdx) => {
    const opt = sc2.decisions[decIdx].options[optIdx];
    scores2[0] += opt.scores[0]; scores2[1] += opt.scores[1]; scores2[2] += opt.scores[2];
  });
  const maxPerDim2 = sc2.decisions.length * 9;
  const dimPcts2 = scores2.map((v) => Math.round((v / maxPerDim2) * 100));
  const totalScore2 = Math.round(dimPcts2.reduce((a, b) => a + b, 0) / dimPcts2.length);
  sessions.push({
    id: 'hire-sess-james-2',
    invitationId: 'hire-inv-002',
    scenarioId: 2,
    candidateName: 'James Park',
    roleTitle: 'Banquet Manager',
    company: 'Marriott International',
    selections: sels2,
    scores: scores2,
    dimensionLabels: sc2.scoreLabels,
    totalScore: totalScore2,
    startTime: new Date(daysAgo(5)).getTime(),
    endTime: new Date(daysAgo(5)).getTime() + 720000,
    duration: 720000,
    timestamp: daysAgo(5),
  });

  // Pending: Rachel Kim — Assistant GM
  invitations.push({
    id: 'hire-inv-003',
    token: 'demo-rachel-agm-' + Date.now().toString(36).slice(-6),
    candidateName: 'Rachel Kim',
    candidateEmail: 'rachel.kim@email.com',
    roleTitle: 'Assistant GM',
    company: 'Marriott International',
    scenarioIds: [1, 2, 3],
    expiresAt: daysAgo(-14),
    message: 'We are excited to evaluate your leadership approach across multiple hospitality contexts.',
    createdBy: 'usr-hiring-001',
    status: 'pending',
    createdAt: daysAgo(2),
    completedAt: null,
  });

  return { invitations, sessions };
}

// ─── Competition for Scenario 1 ───
function buildCompetition() {
  return [{
    id: 'comp-demo-001',
    scenarioId: 1,
    active: true,
    startTime: daysAgo(21),
    endTime: daysAgo(-7),
    showScoresDuring: true,
    showFullNames: true,
    teamDebateMode: false,
    createdBy: 'usr-instructor-001',
    createdAt: daysAgo(21),
  }];
}

// ─── Draft custom scenario ───
function buildDraftScenario() {
  return [{
    id: 'sc-draft-demo-001',
    title: 'The Revenue Dilemma at Lakeside Inn',
    subtitle: 'Revenue Management · Independent Property · Decision Simulation',
    protagonist: 'Casey Williams',
    role: 'Revenue Manager',
    property: 'Lakeside Inn — an 85-room independent boutique property on Lake Michigan',
    intro: 'You are Casey Williams, Revenue Manager at the Lakeside Inn, a beloved independent property that has operated at a steady 72% annual occupancy for three decades. The ownership family has just hired you — their first-ever revenue manager — after watching competitors gain ground with dynamic pricing. Your mandate is clear: increase RevPAR by 15% within 18 months without alienating the loyal guest base that has sustained the property through three recessions. It is your second week. The spring shoulder season is approaching, and you are about to present your first pricing strategy to the owner, Margaret Chen, who has priced every room by hand for 30 years.',
    scoreLabels: ['Revenue impact', 'Owner trust', 'Guest loyalty'],
    accentColor: '#2D8A6E',
    difficulty: 'advanced',
    estimatedMinutes: 25,
    competencyTags: ['Revenue management', 'Financial acumen', 'Ethics & compliance'],
    decisions: [
      { id: 1, situation: 'Draft — situation text for Decision 1 to be completed', question: 'Decision 1: How do you present your pricing strategy to Margaret?', options: [
        { text: 'Present a full dynamic pricing model with data from competitor analysis', scores: [8, 5, 6], outcome: 'neutral', title: 'Data-forward', detail: 'Draft outcome detail.' },
        { text: 'Propose a phased approach starting with weekend rate adjustments only', scores: [6, 8, 7], outcome: 'good', title: 'Measured rollout', detail: 'Draft outcome detail.' },
        { text: 'Recommend maintaining current rates but adding value-add packages', scores: [4, 7, 8], outcome: 'neutral', title: 'Conservative', detail: 'Draft outcome detail.' },
        { text: 'Show Margaret what revenue she has left on the table over the past year', scores: [7, 3, 5], outcome: 'bad', title: 'Confrontational with data', detail: 'Draft outcome detail.' },
      ]},
      { id: 2, situation: 'Draft — Decision 2 situation', question: 'Decision 2: How do you handle repeat guest pricing?', options: [
        { text: 'Option A draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title A', detail: 'Detail A' },
        { text: 'Option B draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title B', detail: 'Detail B' },
        { text: 'Option C draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title C', detail: 'Detail C' },
        { text: 'Option D draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title D', detail: 'Detail D' },
      ]},
      { id: 3, situation: 'Draft — Decision 3 situation', question: 'Decision 3: Year-end revenue review with ownership', options: [
        { text: 'Option A draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title A', detail: 'Detail A' },
        { text: 'Option B draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title B', detail: 'Detail B' },
        { text: 'Option C draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title C', detail: 'Detail C' },
        { text: 'Option D draft', scores: [5, 5, 5], outcome: 'neutral', title: 'Title D', detail: 'Detail D' },
      ]},
    ],
    debrief: { title: 'Instructor debrief', body: 'Draft — debrief to be completed for this revenue management scenario.' },
    is_published: false,
    is_system: false,
    createdBy: 'usr-instructor-001',
    institution_id: 'West Virginia University',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(3),
  }];
}

// ─── Notifications ───
function buildNotifications() {
  return [
    { id: 'notif-1', userId: 'usr-instructor-001', type: 'completion', title: 'Student completed scenario', body: 'Elena Marchetti scored 89% on Crisis at Harborstone Resort', link: '/instructor', read: false, timestamp: daysAgo(7) },
    { id: 'notif-2', userId: 'usr-instructor-001', type: 'completion', title: 'Student completed scenario', body: 'Marcus Chen scored 93% on Crisis at Harborstone Resort', link: '/instructor', read: false, timestamp: daysAgo(4) },
    { id: 'notif-3', userId: 'usr-instructor-001', type: 'completion', title: 'Student completed scenario', body: 'Aisha Patel scored 93% on Crisis at Harborstone Resort', link: '/instructor', read: true, timestamp: daysAgo(3) },
    { id: 'notif-4', userId: 'usr-hiring-001', type: 'hiring_complete', title: 'Assessment complete', body: 'Sarah Mitchell completed the Front Office Manager assessment', link: '/hiring/candidates/hire-sess-sarah-1', read: false, timestamp: daysAgo(8) },
    { id: 'notif-5', userId: 'usr-hiring-001', type: 'hiring_complete', title: 'Assessment complete', body: 'James Park completed the Banquet Manager assessment', link: '/hiring/candidates/hire-sess-james-2', read: true, timestamp: daysAgo(5) },
    { id: 'notif-6', userId: 'usr-stu-001', type: 'completion', title: 'Your results are ready', body: 'You scored 93% on Crisis at Harborstone Resort', link: '/results/3', read: false, timestamp: daysAgo(7) },
  ];
}

// ─── Main seed function ───
export function seedDemoData() {
  try {
    if (localStorage.getItem(SEED_FLAG)) return;

    // Student sessions
    const sessions = studentSessions.map(buildSession);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));

    // GM benchmark responses
    localStorage.setItem(GM_RESPONSES_KEY, JSON.stringify(buildGmResponses()));

    // Hiring data
    const hiring = buildHiringData();
    localStorage.setItem(HIRING_INVITATIONS_KEY, JSON.stringify(hiring.invitations));
    localStorage.setItem(HIRING_SESSIONS_KEY, JSON.stringify(hiring.sessions));

    // Competition
    localStorage.setItem(COMPETITIONS_KEY, JSON.stringify(buildCompetition()));

    // Draft custom scenario
    localStorage.setItem(CUSTOM_SCENARIOS_KEY, JSON.stringify(buildDraftScenario()));

    // Notifications
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(buildNotifications()));

    localStorage.setItem(SEED_FLAG, 'true');

    // Clear old seed flags
    localStorage.removeItem('hospitality-sim-seeded');
    localStorage.removeItem('hospitality-sim-seeded-v2');
  } catch { /* ignore */ }
}

export function resetSeedData() {
  try {
    localStorage.removeItem(SEED_FLAG);
    localStorage.removeItem(SESSIONS_KEY);
    localStorage.removeItem(NOTES_KEY);
    localStorage.removeItem(GM_RESPONSES_KEY);
    localStorage.removeItem(HIRING_INVITATIONS_KEY);
    localStorage.removeItem(HIRING_SESSIONS_KEY);
    localStorage.removeItem(COMPETITIONS_KEY);
    localStorage.removeItem(CUSTOM_SCENARIOS_KEY);
    localStorage.removeItem(NOTIFICATIONS_KEY);
    seedDemoData();
  } catch { /* ignore */ }
}
