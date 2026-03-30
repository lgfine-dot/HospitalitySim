import scenarios from './scenarios';

const CUSTOM_KEY = 'hospitality-sim-custom-scenarios';
const DRAFT_KEY = 'hospitality-sim-builder-draft';

function generateId() {
  return 'sc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

// ─── Custom scenario CRUD ───

export function getCustomScenarios() {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCustomScenarios(list) {
  try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(list)); } catch {}
}

export function getCustomScenarioById(id) {
  return getCustomScenarios().find((s) => s.id === id) || null;
}

export function saveCustomScenario(scenario) {
  const list = getCustomScenarios();
  const idx = list.findIndex((s) => s.id === scenario.id);
  const now = new Date().toISOString();
  if (idx >= 0) {
    list[idx] = { ...scenario, updatedAt: now };
  } else {
    list.push({ ...scenario, id: scenario.id || generateId(), createdAt: now, updatedAt: now });
  }
  saveCustomScenarios(list);
  return list[idx >= 0 ? idx : list.length - 1];
}

export function deleteCustomScenario(id) {
  const list = getCustomScenarios().filter((s) => s.id !== id);
  saveCustomScenarios(list);
}

export function duplicateCustomScenario(id) {
  const original = getCustomScenarioById(id);
  if (!original) return null;
  const copy = {
    ...JSON.parse(JSON.stringify(original)),
    id: generateId(),
    title: original.title + ' (copy)',
    is_published: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const list = getCustomScenarios();
  list.push(copy);
  saveCustomScenarios(list);
  return copy;
}

export function publishScenario(id) {
  const list = getCustomScenarios();
  const sc = list.find((s) => s.id === id);
  if (sc) { sc.is_published = true; sc.updatedAt = new Date().toISOString(); }
  saveCustomScenarios(list);
}

export function unpublishScenario(id) {
  const list = getCustomScenarios();
  const sc = list.find((s) => s.id === id);
  if (sc) { sc.is_published = false; sc.updatedAt = new Date().toISOString(); }
  saveCustomScenarios(list);
}

// ─── Unified scenario access ───

// System scenarios are always available. Custom published ones show for students.
export function getAllScenarios() {
  const system = scenarios.map((s) => ({ ...s, is_system: true, is_published: true }));
  const custom = getCustomScenarios().filter((s) => s.is_published);
  return [...system, ...custom];
}

// All scenarios visible to instructor (including drafts)
export function getInstructorScenarios() {
  const system = scenarios.map((s) => ({ ...s, is_system: true, is_published: true }));
  const custom = getCustomScenarios();
  return [...system, ...custom];
}

// Find any scenario by id (system or custom)
export function findScenarioById(id) {
  const numId = typeof id === 'string' ? id : Number(id);
  const sys = scenarios.find((s) => s.id === numId || s.id === Number(id));
  if (sys) return { ...sys, is_system: true, is_published: true };
  return getCustomScenarioById(id);
}

// ─── Builder draft (auto-save) ───

export function getBuilderDraft(scenarioId) {
  try {
    const key = scenarioId ? `${DRAFT_KEY}-${scenarioId}` : DRAFT_KEY;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveBuilderDraft(data, scenarioId) {
  try {
    const key = scenarioId ? `${DRAFT_KEY}-${scenarioId}` : DRAFT_KEY;
    localStorage.setItem(key, JSON.stringify({ ...data, _draftSavedAt: new Date().toISOString() }));
  } catch {}
}

export function clearBuilderDraft(scenarioId) {
  try {
    const key = scenarioId ? `${DRAFT_KEY}-${scenarioId}` : DRAFT_KEY;
    localStorage.removeItem(key);
  } catch {}
}

// ─── Empty scenario template ───

export function createEmptyScenario(instructorId, institution) {
  return {
    id: generateId(),
    title: '',
    subtitle: '',
    protagonist: '',
    role: '',
    property: '',
    intro: '',
    scoreLabels: ['Guest experience', 'Team morale', 'Operational integrity'],
    accentColor: '#378ADD',
    difficulty: 'intermediate',
    estimatedMinutes: 20,
    competencyTags: [],
    decisions: [
      createEmptyDecision(1),
      createEmptyDecision(2),
      createEmptyDecision(3),
    ],
    debrief: { title: 'Instructor debrief', body: '' },
    is_published: false,
    is_system: false,
    createdBy: instructorId,
    institution_id: institution,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyDecision(num) {
  return {
    id: num,
    situation: '',
    question: `Decision ${num}: `,
    options: [
      createEmptyOption(),
      createEmptyOption(),
      createEmptyOption(),
      createEmptyOption(),
    ],
  };
}

export function createEmptyOption() {
  return {
    text: '',
    scores: [5, 5, 5],
    outcome: 'neutral',
    title: '',
    detail: '',
  };
}
