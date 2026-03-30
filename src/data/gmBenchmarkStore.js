import gmBenchmarksStatic from './gmBenchmarks';
import scenarios from './scenarios';

const GM_RESPONSES_KEY = 'hospitality-sim-gm-responses';

function generateId() {
  return 'gm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
}

// ─── GM Response CRUD ───

export function getGmResponses() {
  try {
    const raw = localStorage.getItem(GM_RESPONSES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveGmResponses(list) {
  try { localStorage.setItem(GM_RESPONSES_KEY, JSON.stringify(list)); } catch {}
}

export function getGmResponsesByScenario(scenarioId) {
  return getGmResponses().filter((r) => String(r.scenarioId) === String(scenarioId));
}

export function saveGmResponse({ scenarioId, gmTitle, yearsExperience, propertyType, selections, scores, dimensionLabels }) {
  const maxPerDimension = selections.length * 9;
  const dimPcts = scores.map((s) => Math.round((s / maxPerDimension) * 100));
  const totalScore = Math.round(dimPcts.reduce((a, b) => a + b, 0) / dimPcts.length);

  const response = {
    id: generateId(),
    scenarioId,
    gmTitle,
    yearsExperience,
    propertyType,
    selections,
    scores,
    dimensionLabels,
    totalScore,
    timestamp: new Date().toISOString(),
  };

  const list = getGmResponses();
  list.push(response);
  saveGmResponses(list);
  return response;
}

export function deleteGmResponse(id) {
  const list = getGmResponses().filter((r) => r.id !== id);
  saveGmResponses(list);
}

// ─── Aggregated benchmarks ───
// Merges static benchmarks with any live GM responses

export function getAggregatedBenchmark(scenarioId) {
  const numId = Number(scenarioId);
  const responses = getGmResponsesByScenario(scenarioId);
  const staticBm = gmBenchmarksStatic[numId];
  const sc = scenarios.find((s) => s.id === numId);

  if (responses.length === 0 && staticBm) {
    return {
      ...staticBm,
      responseCount: 5, // static benchmarks represent ~5 GMs
      isReady: true,
      source: 'static',
    };
  }

  if (responses.length === 0) return null;

  const maxPerDim = sc ? sc.decisions.length * 9 : 27;
  const labels = responses[0]?.dimensionLabels || sc?.scoreLabels || [];

  const dimSums = labels.map(() => 0);
  let totalSum = 0;

  responses.forEach((r) => {
    totalSum += r.totalScore;
    r.scores.forEach((s, i) => { dimSums[i] = (dimSums[i] || 0) + Math.round((s / maxPerDim) * 100); });
  });

  const dimensions = labels.map((label, i) => ({
    label,
    benchmark: Math.round(dimSums[i] / responses.length),
  }));

  return {
    label: sc?.title || `Scenario ${scenarioId}`,
    dimensions,
    overall: Math.round(totalSum / responses.length),
    responseCount: responses.length,
    isReady: responses.length >= 5,
    source: 'live',
  };
}

// ─── Stats for dashboard ───

export function getBenchmarkStats() {
  const responses = getGmResponses();
  const byScenario = {};
  responses.forEach((r) => {
    const key = String(r.scenarioId);
    if (!byScenario[key]) byScenario[key] = [];
    byScenario[key].push(r);
  });

  return {
    totalResponses: responses.length,
    scenariosWithResponses: Object.keys(byScenario).length,
    readyScenarios: Object.values(byScenario).filter((rs) => rs.length >= 5).length,
    byScenario,
  };
}

// ─── Decision comparison: GM vs Students ───

export function getDecisionComparison(scenarioId, studentSessions) {
  const sc = scenarios.find((s) => s.id === Number(scenarioId));
  if (!sc) return [];

  const gmResponses = getGmResponsesByScenario(scenarioId);
  if (gmResponses.length === 0) return [];

  return sc.decisions.map((dec, dIdx) => {
    const gmCounts = [0, 0, 0, 0];
    const stuCounts = [0, 0, 0, 0];

    gmResponses.forEach((r) => {
      const pick = r.selections[dIdx];
      if (pick >= 0 && pick < 4) gmCounts[pick]++;
    });

    studentSessions.forEach((s) => {
      const pick = s.selections[dIdx];
      if (pick >= 0 && pick < 4) stuCounts[pick]++;
    });

    const gmTotal = gmResponses.length || 1;
    const stuTotal = studentSessions.length || 1;

    return {
      decision: dec,
      gmDistribution: gmCounts.map((c) => Math.round((c / gmTotal) * 100)),
      studentDistribution: stuCounts.map((c) => Math.round((c / stuTotal) * 100)),
      gmMostChosen: gmCounts.indexOf(Math.max(...gmCounts)),
      studentMostChosen: stuCounts.indexOf(Math.max(...stuCounts)),
    };
  });
}
