const COMPETITIONS_KEY = 'hospitality-sim-competitions';
const TEAMS_KEY = 'hospitality-sim-teams';

function generateId() {
  return 'comp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

// ─── Competition CRUD ───

export function getCompetitions() {
  try {
    const raw = localStorage.getItem(COMPETITIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveCompetitions(list) {
  try { localStorage.setItem(COMPETITIONS_KEY, JSON.stringify(list)); } catch {}
}

export function getCompetitionByScenario(scenarioId) {
  return getCompetitions().find((c) => String(c.scenarioId) === String(scenarioId) && c.active) || null;
}

export function getCompetitionById(id) {
  return getCompetitions().find((c) => c.id === id) || null;
}

export function activateCompetition({ scenarioId, startTime, endTime, showScoresDuring, showFullNames, teamDebateMode, createdBy }) {
  const list = getCompetitions();
  // Deactivate any existing competition for this scenario
  list.forEach((c) => { if (String(c.scenarioId) === String(scenarioId)) c.active = false; });

  const comp = {
    id: generateId(),
    scenarioId,
    active: true,
    startTime: startTime || new Date().toISOString(),
    endTime: endTime || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    showScoresDuring: showScoresDuring !== false,
    showFullNames: showFullNames !== false,
    teamDebateMode: teamDebateMode || false,
    createdBy,
    createdAt: new Date().toISOString(),
  };
  list.push(comp);
  saveCompetitions(list);
  return comp;
}

export function deactivateCompetition(scenarioId) {
  const list = getCompetitions();
  list.forEach((c) => { if (String(c.scenarioId) === String(scenarioId)) c.active = false; });
  saveCompetitions(list);
}

export function updateCompetition(id, updates) {
  const list = getCompetitions();
  const comp = list.find((c) => c.id === id);
  if (comp) Object.assign(comp, updates);
  saveCompetitions(list);
  return comp;
}

export function isCompetitionLive(competition) {
  if (!competition || !competition.active) return false;
  const now = new Date();
  return new Date(competition.startTime) <= now && now <= new Date(competition.endTime);
}

export function isCompetitionEnded(competition) {
  if (!competition) return false;
  return new Date(competition.endTime) < new Date();
}

// ─── Team Debate Mode ───

export function getTeams() {
  try {
    const raw = localStorage.getItem(TEAMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveTeams(list) {
  try { localStorage.setItem(TEAMS_KEY, JSON.stringify(list)); } catch {}
}

export function getTeamsByCompetition(competitionId) {
  return getTeams().filter((t) => t.competitionId === competitionId);
}

export function getTeamForUser(competitionId, userId) {
  return getTeams().find((t) => t.competitionId === competitionId && t.members.includes(userId)) || null;
}

export function saveTeamPairings(competitionId, pairings) {
  // pairings = [[userId1, userId2], [userId3, userId4], ...]
  let list = getTeams().filter((t) => t.competitionId !== competitionId);
  pairings.forEach((pair, i) => {
    list.push({
      id: `team-${competitionId}-${i}`,
      competitionId,
      members: pair,
      teamName: `Team ${i + 1}`,
      decisions: {}, // { decisionIndex: { agreed: boolean, choice: number, votes: { [userId]: number }, timedOut: boolean } }
    });
  });
  saveTeams(list);
}

export function submitTeamVote(teamId, decisionIndex, userId, choice) {
  const list = getTeams();
  const team = list.find((t) => t.id === teamId);
  if (!team) return null;
  if (!team.decisions[decisionIndex]) {
    team.decisions[decisionIndex] = { agreed: false, choice: null, votes: {}, timedOut: false };
  }
  team.decisions[decisionIndex].votes[userId] = choice;

  // Check if both voted same
  const votes = Object.values(team.decisions[decisionIndex].votes);
  if (votes.length === 2 && votes[0] === votes[1]) {
    team.decisions[decisionIndex].agreed = true;
    team.decisions[decisionIndex].choice = votes[0];
  }
  saveTeams(list);
  return team.decisions[decisionIndex];
}

export function forceTeamDecision(teamId, decisionIndex) {
  // Timer expired — each submits independently
  const list = getTeams();
  const team = list.find((t) => t.id === teamId);
  if (!team) return null;
  if (!team.decisions[decisionIndex]) return null;
  team.decisions[decisionIndex].timedOut = true;
  team.decisions[decisionIndex].agreed = false;
  saveTeams(list);
  return team.decisions[decisionIndex];
}

// ─── Cross-University Mock Data ───
// Simulated data from other institutions for platform ranking

const MOCK_INSTITUTIONS = [
  { name: 'Cornell University', avgScores: { 1: 84, 2: 81, 3: 86 } },
  { name: 'University of Nevada Las Vegas', avgScores: { 1: 78, 2: 80, 3: 77 } },
  { name: 'Florida International University', avgScores: { 1: 75, 2: 73, 3: 79 } },
  { name: 'Michigan State University', avgScores: { 1: 72, 2: 76, 3: 74 } },
  { name: 'Penn State University', avgScores: { 1: 80, 2: 78, 3: 82 } },
  { name: 'University of Houston', avgScores: { 1: 71, 2: 74, 3: 70 } },
  { name: 'Virginia Tech', avgScores: { 1: 77, 2: 75, 3: 78 } },
  { name: 'Purdue University', avgScores: { 1: 73, 2: 77, 3: 75 } },
];

const MOCK_TOP_SCORES = {
  1: [
    { firstName: 'Aiko', institution: 'Cornell University', score: 96 },
    { firstName: 'James', institution: 'Penn State University', score: 93 },
    { firstName: 'Maria', institution: 'Cornell University', score: 91 },
    { firstName: 'Chen', institution: 'University of Nevada Las Vegas', score: 89 },
    { firstName: 'Taylor', institution: 'Virginia Tech', score: 88 },
    { firstName: 'Andre', institution: 'Penn State University', score: 87 },
    { firstName: 'Noor', institution: 'Florida International University', score: 86 },
    { firstName: 'Lucas', institution: 'Michigan State University', score: 85 },
    { firstName: 'Priya', institution: 'Purdue University', score: 84 },
    { firstName: 'Olivia', institution: 'University of Houston', score: 83 },
  ],
  2: [
    { firstName: 'Kenji', institution: 'Cornell University', score: 95 },
    { firstName: 'Sarah', institution: 'Penn State University', score: 91 },
    { firstName: 'Luis', institution: 'University of Nevada Las Vegas', score: 89 },
    { firstName: 'Emma', institution: 'Virginia Tech', score: 88 },
    { firstName: 'Raj', institution: 'Florida International University', score: 86 },
    { firstName: 'Sophie', institution: 'Michigan State University', score: 85 },
    { firstName: 'David', institution: 'Purdue University', score: 84 },
    { firstName: 'Mia', institution: 'Cornell University', score: 83 },
    { firstName: 'Alex', institution: 'University of Houston', score: 82 },
    { firstName: 'Zara', institution: 'Penn State University', score: 81 },
  ],
  3: [
    { firstName: 'Lena', institution: 'Cornell University', score: 97 },
    { firstName: 'Omar', institution: 'Penn State University', score: 93 },
    { firstName: 'Yuki', institution: 'Virginia Tech', score: 91 },
    { firstName: 'Nina', institution: 'University of Nevada Las Vegas', score: 88 },
    { firstName: 'Marcus', institution: 'Florida International University', score: 87 },
    { firstName: 'Ava', institution: 'Purdue University', score: 86 },
    { firstName: 'Isaac', institution: 'Michigan State University', score: 84 },
    { firstName: 'Grace', institution: 'Cornell University', score: 83 },
    { firstName: 'Ethan', institution: 'University of Houston', score: 82 },
    { firstName: 'Lily', institution: 'Penn State University', score: 81 },
  ],
};

export function getPlatformTopScores(scenarioId) {
  return MOCK_TOP_SCORES[Number(scenarioId)] || MOCK_TOP_SCORES[1];
}

export function getInstitutionRankings(scenarioId) {
  return MOCK_INSTITUTIONS.map((inst) => ({
    ...inst,
    avgScore: inst.avgScores[Number(scenarioId)] || inst.avgScores[1],
  })).sort((a, b) => b.avgScore - a.avgScore);
}

export function getInstitutionRank(scenarioId, institutionName, cohortAvg) {
  const rankings = getInstitutionRankings(scenarioId);
  // Insert the institution's actual cohort average
  const allScores = [...rankings.map((r) => ({ name: r.name, avg: r.avgScore })), { name: institutionName, avg: cohortAvg }];
  allScores.sort((a, b) => b.avg - a.avg);
  const rank = allScores.findIndex((s) => s.name === institutionName) + 1;
  return { rank, total: allScores.length };
}
