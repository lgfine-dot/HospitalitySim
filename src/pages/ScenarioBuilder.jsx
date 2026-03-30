import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { requireInstructor } from '../data/authStore';
import {
  getCustomScenarioById,
  saveCustomScenario,
  getBuilderDraft,
  saveBuilderDraft,
  clearBuilderDraft,
  createEmptyScenario,
} from '../data/scenarioStore';

// ─── Constants ───

const STEP_LABELS = ['Setup', 'Decision 1', 'Decision 2', 'Decision 3', 'Debrief', 'Preview & Publish'];

const PROPERTY_SUGGESTIONS = [
  'Luxury resort', 'Convention hotel', 'Boutique property', 'Airport hotel',
  'Destination resort', 'Independent property', 'Full-service urban hotel',
  'Limited-service property', 'Casino resort', 'Bed & breakfast',
];

const COMPETENCY_OPTIONS = [
  'Crisis management', 'Revenue management', 'Team leadership', 'Guest recovery',
  'Cross-departmental collaboration', 'Upward communication', 'Time management',
  'Conflict resolution', 'Financial acumen', 'Brand management',
  'Food & beverage operations', 'Front office operations', 'Housekeeping management',
  'Event management', 'Sales & marketing', 'Human resources', 'Ethics & compliance',
  'Technology & innovation', 'Sustainability',
];

const PRESET_COLORS = ['#378ADD', '#BA7517', '#993556', '#2D8A6E', '#7C3AED', '#DC2626'];

const OUTCOME_OPTIONS = [
  { value: 'good', label: 'Good', color: 'bg-green-100 text-green-700 border-green-200' },
  { value: 'neutral', label: 'Neutral', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'bad', label: 'Challenging', color: 'bg-red-100 text-red-700 border-red-200' },
];

// ─── Utility ───

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

// ─── Sub-components ───

function StepIndicator({ currentStep, completedSteps, onStepClick }) {
  return (
    <div className="flex items-center gap-1 mb-8 overflow-x-auto pb-2">
      {STEP_LABELS.map((label, i) => {
        const isComplete = completedSteps.has(i);
        const isCurrent = currentStep === i;
        return (
          <button
            key={i}
            onClick={() => onStepClick(i)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              isCurrent
                ? 'bg-amber/10 text-amber border border-amber/30'
                : isComplete
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-charcoal/[0.03] text-charcoal/40 border border-transparent'
            }`}
          >
            {isComplete ? (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[9px] font-bold">
                {i + 1}
              </span>
            )}
            {label}
          </button>
        );
      })}
    </div>
  );
}

function FieldLabel({ children, required, hint }) {
  return (
    <label className="block text-sm font-medium text-charcoal/70 mb-1">
      {children}
      {required && <span className="text-red-400 ml-0.5">*</span>}
      {hint && <span className="text-xs text-charcoal/30 ml-2 font-normal">{hint}</span>}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, className = '' }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30 ${className}`}
    />
  );
}

function TextArea({ value, onChange, placeholder, rows = 4, showWordCount, minWords }) {
  const wc = wordCount(value);
  const isShort = minWords && wc < minWords && value.trim().length > 0;
  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={`w-full px-4 py-2.5 rounded-lg border bg-white text-sm focus:outline-none focus:ring-1 resize-y ${
          isShort ? 'border-red-300 focus:border-red-400 focus:ring-red-200' : 'border-charcoal/15 focus:border-amber focus:ring-amber/30'
        }`}
      />
      {showWordCount && (
        <div className="flex justify-end mt-1">
          <span className={`text-xs ${isShort ? 'text-red-500' : 'text-charcoal/30'}`}>
            {wc} words{minWords ? ` (min ${minWords})` : ''}
          </span>
        </div>
      )}
    </div>
  );
}

function PropertyInput({ value, onChange }) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const filtered = PROPERTY_SUGGESTIONS.filter(
    (s) => s.toLowerCase().includes(value.toLowerCase()) && value.length > 0
  );
  return (
    <div className="relative">
      <TextInput
        value={value}
        onChange={(v) => { onChange(v); setShowSuggestions(true); }}
        placeholder="e.g., Crestview Resort — a 340-room five-star property in the Smoky Mountains"
      />
      {showSuggestions && filtered.length > 0 && (
        <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-charcoal/10 rounded-lg shadow-lg max-h-40 overflow-y-auto">
          {filtered.map((s) => (
            <button
              key={s}
              onClick={() => { onChange(s); setShowSuggestions(false); }}
              className="w-full text-left px-4 py-2 text-sm hover:bg-amber/5 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CompetencyTagPicker({ selected, onChange }) {
  const [customInput, setCustomInput] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const available = COMPETENCY_OPTIONS.filter((t) => !selected.includes(t));

  function addTag(tag) {
    if (!selected.includes(tag)) onChange([...selected, tag]);
  }
  function removeTag(tag) {
    onChange(selected.filter((t) => t !== tag));
  }
  function addCustom() {
    const trimmed = customInput.trim();
    if (trimmed && !selected.includes(trimmed)) {
      onChange([...selected, trimmed]);
      setCustomInput('');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {selected.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber/10 text-amber text-xs font-medium">
            {tag}
            <button onClick={() => removeTag(tag)} className="hover:text-red-500">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onFocus={() => setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustom())}
            placeholder="Add competency tag..."
            className="w-full px-4 py-2 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
          />
          {showDropdown && available.length > 0 && (
            <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-charcoal/10 rounded-lg shadow-lg max-h-40 overflow-y-auto">
              {available
                .filter((t) => t.toLowerCase().includes(customInput.toLowerCase()))
                .map((tag) => (
                  <button
                    key={tag}
                    onMouseDown={() => addTag(tag)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-amber/5 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
            </div>
          )}
        </div>
        {customInput.trim() && !COMPETENCY_OPTIONS.includes(customInput.trim()) && (
          <button
            onClick={addCustom}
            className="px-3 py-2 text-xs font-semibold bg-amber/10 text-amber rounded-lg hover:bg-amber/20 transition-colors whitespace-nowrap"
          >
            + Add "{customInput.trim()}"
          </button>
        )}
      </div>
    </div>
  );
}

function ColorPicker({ value, onChange }) {
  const [showCustom, setShowCustom] = useState(false);
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {PRESET_COLORS.map((c) => (
        <button
          key={c}
          onClick={() => { onChange(c); setShowCustom(false); }}
          className={`w-8 h-8 rounded-full border-2 transition-all ${
            value === c ? 'border-charcoal scale-110 shadow-md' : 'border-transparent hover:scale-105'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}
      <button
        onClick={() => setShowCustom(!showCustom)}
        className={`w-8 h-8 rounded-full border-2 border-dashed border-charcoal/20 flex items-center justify-center text-xs text-charcoal/40 hover:border-charcoal/40 transition-colors ${
          showCustom || (!PRESET_COLORS.includes(value) && value) ? 'border-charcoal' : ''
        }`}
        style={!PRESET_COLORS.includes(value) && value ? { backgroundColor: value } : {}}
      >
        {PRESET_COLORS.includes(value) || !value ? '#' : ''}
      </button>
      {showCustom && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#hex"
          className="w-24 px-2 py-1 rounded border border-charcoal/15 text-xs focus:outline-none focus:border-amber"
        />
      )}
    </div>
  );
}

function OptionEditor({ option, index, scoreLabels, onChange }) {
  const labels = ['A', 'B', 'C', 'D'];

  function update(field, value) {
    onChange({ ...option, [field]: value });
  }

  function updateScore(dimIdx, val) {
    const scores = [...option.scores];
    scores[dimIdx] = clamp(Number(val), 1, 9);
    onChange({ ...option, scores });
  }

  return (
    <div className="bg-white rounded-xl border border-charcoal/8 p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-7 h-7 rounded-lg bg-charcoal/5 flex items-center justify-center text-sm font-bold text-charcoal/50">
          {labels[index]}
        </span>
        <span className="text-sm font-semibold text-charcoal/60">Option {labels[index]}</span>
      </div>

      <div className="space-y-3">
        <div>
          <FieldLabel required>Option text</FieldLabel>
          <TextArea
            value={option.text}
            onChange={(v) => update('text', v)}
            placeholder="What the student can choose..."
            rows={2}
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <FieldLabel required>Outcome quality</FieldLabel>
            <div className="flex gap-1.5">
              {OUTCOME_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => update('outcome', o.value)}
                  className={`flex-1 px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    option.outcome === o.value ? o.color : 'border-charcoal/10 text-charcoal/40 hover:border-charcoal/20'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Outcome title</FieldLabel>
            <TextInput
              value={option.title}
              onChange={(v) => update('title', v)}
              placeholder="e.g., Proactive but costly"
            />
          </div>
        </div>

        <div>
          <FieldLabel required>Outcome detail</FieldLabel>
          <TextArea
            value={option.detail}
            onChange={(v) => update('detail', v)}
            placeholder="What happens as a result of this choice..."
            rows={3}
          />
        </div>

        <div>
          <FieldLabel>Score sliders (1-9 per dimension)</FieldLabel>
          <div className="grid sm:grid-cols-3 gap-3">
            {scoreLabels.map((label, di) => (
              <div key={di}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-charcoal/50">{label}</span>
                  <span className="text-xs font-semibold text-charcoal">{option.scores[di]}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={9}
                  value={option.scores[di]}
                  onChange={(e) => updateScore(di, e.target.value)}
                  className="w-full h-1.5 bg-charcoal/10 rounded-full appearance-none cursor-pointer accent-amber"
                />
                <div className="flex justify-between text-[9px] text-charcoal/20 mt-0.5">
                  <span>1</span><span>5</span><span>9</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step 6: Preview ───

function ScenarioPreview({ scenario }) {
  const [previewDecision, setPreviewDecision] = useState(0);
  const [previewPhase, setPreviewPhase] = useState('intro');

  if (!scenario.title) {
    return <p className="text-sm text-charcoal/40">Complete the scenario setup to see a preview.</p>;
  }

  const decision = scenario.decisions[previewDecision];
  const optLabels = ['A', 'B', 'C', 'D'];

  if (previewPhase === 'intro') {
    return (
      <div className="max-w-3xl">
        <span
          className="inline-block text-xs font-semibold uppercase tracking-widest mb-4 px-3 py-1 rounded-full"
          style={{ backgroundColor: (scenario.accentColor || '#378ADD') + '18', color: scenario.accentColor || '#378ADD' }}
        >
          Custom Scenario
        </span>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold mb-2 tracking-tight">
          {scenario.title || 'Untitled Scenario'}
        </h2>
        <p className="text-sm text-charcoal/50 mb-6">{scenario.subtitle}</p>

        <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-heading font-bold text-sm"
              style={{ backgroundColor: scenario.accentColor || '#378ADD' }}
            >
              {(scenario.protagonist || 'P').split(' ').map((w) => w[0]).join('')}
            </div>
            <div>
              <p className="font-semibold leading-tight">{scenario.protagonist || 'Protagonist'}</p>
              <p className="text-sm text-charcoal/60">{scenario.role || 'Role'}</p>
            </div>
          </div>
          <p className="text-sm text-charcoal/60">{scenario.property || 'Property setting'}</p>
        </div>

        <div className="bg-cream border-l-4 border-amber/40 pl-5 py-4 mb-8">
          <p className="text-charcoal/70 leading-relaxed text-sm">{scenario.intro || 'Intro narrative will appear here.'}</p>
        </div>

        {scenario.difficulty && (
          <div className="flex items-center gap-3 mb-6 text-xs text-charcoal/40">
            <span className="px-2 py-1 rounded bg-charcoal/5 font-medium capitalize">{scenario.difficulty}</span>
            {scenario.estimatedMinutes && <span>{scenario.estimatedMinutes} min estimated</span>}
          </div>
        )}

        <button
          onClick={() => setPreviewPhase('decision')}
          className="px-8 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Begin (preview)
        </button>
      </div>
    );
  }

  if (previewPhase === 'decision' && decision) {
    return (
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 mb-6">
          {scenario.decisions.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i <= previewDecision ? 'bg-amber' : 'bg-charcoal/10'}`}
            />
          ))}
        </div>

        <div className="border-l-4 border-amber/40 pl-5 py-3 mb-6">
          <p className="text-sm text-charcoal/70 leading-relaxed">{decision.situation || 'Situation text...'}</p>
        </div>

        <h3 className="font-heading text-lg sm:text-xl font-semibold mb-5">
          {decision.question || 'Decision question...'}
        </h3>

        <div className="space-y-3 mb-6">
          {decision.options.map((opt, oi) => (
            <div
              key={oi}
              className="bg-white rounded-xl border border-charcoal/8 p-4 hover:border-amber/30 cursor-pointer transition-colors"
            >
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-lg bg-amber/10 text-amber text-sm font-bold flex items-center justify-center">
                  {optLabels[oi]}
                </span>
                <p className="text-sm text-charcoal/80 leading-relaxed">{opt.text || `Option ${optLabels[oi]} text...`}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {previewDecision > 0 && (
            <button
              onClick={() => setPreviewDecision((d) => d - 1)}
              className="px-4 py-2 text-sm border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors"
            >
              Previous
            </button>
          )}
          {previewDecision < scenario.decisions.length - 1 ? (
            <button
              onClick={() => setPreviewDecision((d) => d + 1)}
              className="px-4 py-2 text-sm bg-amber text-white rounded-lg hover:bg-amber/90 transition-colors"
            >
              Next decision
            </button>
          ) : (
            <button
              onClick={() => setPreviewPhase('debrief')}
              className="px-4 py-2 text-sm bg-amber text-white rounded-lg hover:bg-amber/90 transition-colors"
            >
              View debrief
            </button>
          )}
          <button
            onClick={() => { setPreviewPhase('intro'); setPreviewDecision(0); }}
            className="px-4 py-2 text-xs text-charcoal/40 hover:text-charcoal/60 transition-colors"
          >
            Back to intro
          </button>
        </div>
      </div>
    );
  }

  if (previewPhase === 'debrief') {
    return (
      <div className="max-w-3xl">
        <div className="rounded-xl border-l-4 border-amber/50 bg-charcoal/[0.03] p-6 mb-6">
          <h3 className="font-heading text-xl font-semibold mb-3">{scenario.debrief?.title || 'Instructor debrief'}</h3>
          <p className="text-sm text-charcoal/70 leading-relaxed">{scenario.debrief?.body || 'Debrief content...'}</p>
        </div>
        <button
          onClick={() => { setPreviewPhase('intro'); setPreviewDecision(0); }}
          className="px-4 py-2 text-sm border border-charcoal/15 rounded-lg hover:bg-charcoal/5 transition-colors"
        >
          Back to start
        </button>
      </div>
    );
  }

  return null;
}

// ─── Main ScenarioBuilder Component ───

export default function ScenarioBuilder() {
  const { id: editId } = useParams();
  const navigate = useNavigate();
  const user = requireInstructor();

  const [step, setStep] = useState(0);
  const [scenario, setScenario] = useState(null);
  const [previewMode, setPreviewMode] = useState('student');
  const [lastSaved, setLastSaved] = useState(null);
  const [errors, setErrors] = useState({});
  const autoSaveRef = useRef(null);

  // Initialize scenario
  useEffect(() => {
    if (!user) return;
    if (editId) {
      const existing = getCustomScenarioById(editId);
      if (existing) {
        setScenario(existing);
        return;
      }
      // Check for draft
      const draft = getBuilderDraft(editId);
      if (draft) { setScenario(draft); return; }
    }
    // Check for unsaved new draft
    const newDraft = getBuilderDraft(null);
    if (newDraft && !editId) {
      setScenario(newDraft);
      return;
    }
    setScenario(createEmptyScenario(user.id, user.institution));
  }, [editId, user]);

  // Auto-save every 30 seconds
  useEffect(() => {
    if (!scenario) return;
    autoSaveRef.current = setInterval(() => {
      saveBuilderDraft(scenario, editId || scenario.id);
      setLastSaved(new Date());
    }, 30000);
    return () => clearInterval(autoSaveRef.current);
  }, [scenario, editId]);

  useEffect(() => {
    document.title = 'HospitalitySim — Scenario Builder';
  }, []);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  // Compute completed steps
  const completedSteps = useMemo(() => {
    if (!scenario) return new Set();
    const done = new Set();

    // Step 0: Setup
    if (scenario.title && scenario.protagonist && scenario.role && scenario.property && wordCount(scenario.intro) >= 100) {
      done.add(0);
    }

    // Steps 1-3: Decisions
    scenario.decisions.forEach((dec, i) => {
      const valid = dec.situation && dec.question &&
        dec.options.every((o) => o.text && o.title && o.detail);
      if (valid) done.add(i + 1);
    });

    // Step 4: Debrief
    if (scenario.debrief?.title && scenario.debrief?.body) {
      done.add(4);
    }

    return done;
  }, [scenario]);

  const allStepsComplete = completedSteps.size >= 5;

  // Update helpers
  function updateField(field, value) {
    setScenario((prev) => ({ ...prev, [field]: value }));
  }

  function updateDecision(decIdx, field, value) {
    setScenario((prev) => {
      const decisions = [...prev.decisions];
      decisions[decIdx] = { ...decisions[decIdx], [field]: value };
      return { ...prev, decisions };
    });
  }

  function updateOption(decIdx, optIdx, option) {
    setScenario((prev) => {
      const decisions = [...prev.decisions];
      const options = [...decisions[decIdx].options];
      options[optIdx] = option;
      decisions[decIdx] = { ...decisions[decIdx], options };
      return { ...prev, decisions };
    });
  }

  function updateDebrief(field, value) {
    setScenario((prev) => ({
      ...prev,
      debrief: { ...prev.debrief, [field]: value },
    }));
  }

  // Validation
  function validateStep(stepIdx) {
    const errs = {};
    if (stepIdx === 0) {
      if (!scenario.title) errs.title = 'Title is required';
      if (!scenario.protagonist) errs.protagonist = 'Protagonist name is required';
      if (!scenario.role) errs.role = 'Role is required';
      if (!scenario.property) errs.property = 'Property setting is required';
      if (wordCount(scenario.intro) < 100) errs.intro = 'Intro must be at least 100 words';
    } else if (stepIdx >= 1 && stepIdx <= 3) {
      const dec = scenario.decisions[stepIdx - 1];
      if (!dec.situation) errs.situation = 'Situation text is required';
      if (!dec.question) errs.question = 'Decision question is required';
      dec.options.forEach((o, oi) => {
        if (!o.text) errs[`opt${oi}_text`] = `Option ${['A','B','C','D'][oi]} text is required`;
        if (!o.title) errs[`opt${oi}_title`] = `Option ${['A','B','C','D'][oi]} title is required`;
        if (!o.detail) errs[`opt${oi}_detail`] = `Option ${['A','B','C','D'][oi]} detail is required`;
      });
    } else if (stepIdx === 4) {
      if (!scenario.debrief?.title) errs.debriefTitle = 'Debrief title is required';
      if (!scenario.debrief?.body) errs.debriefBody = 'Debrief body is required';
    }
    return errs;
  }

  function handleNext() {
    const errs = validateStep(step);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setStep((s) => Math.min(s + 1, 5));
  }

  function handleBack() {
    setStep((s) => Math.max(s - 1, 0));
  }

  function handleStepClick(idx) {
    // Allow free navigation but validate current step first
    if (idx > step) {
      const errs = validateStep(step);
      setErrors(errs);
      if (Object.keys(errs).length > 0) return;
    }
    setErrors({});
    setStep(idx);
  }

  function handleSaveDraft() {
    const saved = saveCustomScenario({ ...scenario, is_published: false });
    setScenario(saved);
    clearBuilderDraft(editId || scenario.id);
    setLastSaved(new Date());
    navigate('/instructor/scenarios');
  }

  function handlePublish() {
    if (!allStepsComplete) return;
    const saved = saveCustomScenario({
      ...scenario,
      is_published: true,
      badge: `Custom Scenario`,
    });
    clearBuilderDraft(editId || scenario.id);
    navigate('/instructor/scenarios');
  }

  if (!user || !scenario) return null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-xs text-charcoal/40">
          <Link to="/instructor" className="hover:text-amber transition-colors">Dashboard</Link>
          <span>/</span>
          <Link to="/instructor/scenarios" className="hover:text-amber transition-colors">Scenarios</Link>
          <span>/</span>
          <span className="text-charcoal/60">{editId ? 'Edit' : 'New'} Scenario</span>
        </div>
        {lastSaved && (
          <span className="text-xs text-charcoal/30">
            Draft saved {lastSaved.toLocaleTimeString()}
          </span>
        )}
      </div>

      <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-6">
        {editId ? 'Edit Scenario' : 'Build a Scenario'}
      </h1>

      {/* Step indicator */}
      <StepIndicator currentStep={step} completedSteps={completedSteps} onStepClick={handleStepClick} />

      {/* Validation errors */}
      {Object.keys(errors).length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-6">
          <p className="text-sm font-semibold text-red-700 mb-1">Please fix the following:</p>
          <ul className="text-xs text-red-600 space-y-0.5">
            {Object.values(errors).map((e, i) => <li key={i}>- {e}</li>)}
          </ul>
        </div>
      )}

      {/* ─── Step 0: Setup ─── */}
      {step === 0 && (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <FieldLabel required>Scenario title</FieldLabel>
              <TextInput value={scenario.title} onChange={(v) => updateField('title', v)} placeholder="e.g., The Staffing Crisis at Crestview Resort" />
            </div>
            <div>
              <FieldLabel>Subtitle</FieldLabel>
              <TextInput value={scenario.subtitle} onChange={(v) => updateField('subtitle', v)} placeholder="e.g., Front Office Leadership · Luxury Resort" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <FieldLabel required>Protagonist name</FieldLabel>
              <TextInput value={scenario.protagonist} onChange={(v) => updateField('protagonist', v)} placeholder="e.g., Jordan Reeves" />
            </div>
            <div>
              <FieldLabel required>Protagonist role</FieldLabel>
              <TextInput value={scenario.role} onChange={(v) => updateField('role', v)} placeholder="e.g., Front Office Manager" />
            </div>
          </div>

          <div>
            <FieldLabel required>Property setting</FieldLabel>
            <PropertyInput value={scenario.property} onChange={(v) => updateField('property', v)} />
          </div>

          <div>
            <FieldLabel required hint="Minimum 100 words">Intro narrative</FieldLabel>
            <TextArea
              value={scenario.intro}
              onChange={(v) => updateField('intro', v)}
              placeholder="Set the scene. Put the student into the role, describe the property, the situation, and what's at stake..."
              rows={6}
              showWordCount
              minWords={100}
            />
          </div>

          <div>
            <FieldLabel>Score dimension labels</FieldLabel>
            <div className="grid sm:grid-cols-3 gap-3">
              {scenario.scoreLabels.map((label, i) => (
                <TextInput
                  key={i}
                  value={label}
                  onChange={(v) => {
                    const labels = [...scenario.scoreLabels];
                    labels[i] = v;
                    updateField('scoreLabels', labels);
                  }}
                  placeholder={`Dimension ${i + 1}`}
                />
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <FieldLabel>Difficulty</FieldLabel>
              <div className="flex gap-2">
                {['beginner', 'intermediate', 'advanced'].map((d) => (
                  <button
                    key={d}
                    onClick={() => updateField('difficulty', d)}
                    className={`flex-1 px-3 py-2 rounded-lg border text-sm font-medium capitalize transition-colors ${
                      scenario.difficulty === d
                        ? 'border-amber bg-amber/10 text-amber'
                        : 'border-charcoal/10 text-charcoal/40 hover:border-charcoal/20'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <FieldLabel>Estimated completion time</FieldLabel>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={10}
                  max={40}
                  value={scenario.estimatedMinutes || 20}
                  onChange={(e) => updateField('estimatedMinutes', Number(e.target.value))}
                  className="flex-1 h-1.5 bg-charcoal/10 rounded-full appearance-none cursor-pointer accent-amber"
                />
                <span className="text-sm font-semibold text-charcoal w-16 text-right">
                  {scenario.estimatedMinutes || 20} min
                </span>
              </div>
            </div>
          </div>

          <div>
            <FieldLabel>Competency tags</FieldLabel>
            <CompetencyTagPicker
              selected={scenario.competencyTags || []}
              onChange={(tags) => updateField('competencyTags', tags)}
            />
          </div>

          <div>
            <FieldLabel>Accent color</FieldLabel>
            <ColorPicker value={scenario.accentColor} onChange={(c) => updateField('accentColor', c)} />
          </div>
        </div>
      )}

      {/* ─── Steps 1-3: Decisions ─── */}
      {step >= 1 && step <= 3 && (() => {
        const decIdx = step - 1;
        const dec = scenario.decisions[decIdx];
        return (
          <div className="space-y-5">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="font-heading text-xl font-semibold">Decision {decIdx + 1}</h2>
              <span className="text-xs text-charcoal/30">of 3</span>
            </div>

            <div>
              <FieldLabel required>Situation</FieldLabel>
              <TextArea
                value={dec.situation}
                onChange={(v) => updateDecision(decIdx, 'situation', v)}
                placeholder="Describe the evolving situation the student now faces..."
                rows={4}
              />
            </div>

            <div>
              <FieldLabel required>Decision question</FieldLabel>
              <TextInput
                value={dec.question}
                onChange={(v) => updateDecision(decIdx, 'question', v)}
                placeholder={`Decision ${decIdx + 1}: How do you...`}
              />
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider">Options (4 required)</h3>
              {dec.options.map((opt, oi) => (
                <OptionEditor
                  key={oi}
                  option={opt}
                  index={oi}
                  scoreLabels={scenario.scoreLabels}
                  onChange={(o) => updateOption(decIdx, oi, o)}
                />
              ))}
            </div>
          </div>
        );
      })()}

      {/* ─── Step 4: Debrief ─── */}
      {step === 4 && (
        <div className="space-y-5">
          <h2 className="font-heading text-xl font-semibold mb-2">Debrief</h2>
          <div>
            <FieldLabel required>Debrief title</FieldLabel>
            <TextInput
              value={scenario.debrief?.title || ''}
              onChange={(v) => updateDebrief('title', v)}
              placeholder="e.g., Instructor debrief"
            />
          </div>
          <div>
            <FieldLabel required>Debrief body</FieldLabel>
            <TextArea
              value={scenario.debrief?.body || ''}
              onChange={(v) => updateDebrief('body', v)}
              placeholder="Write the instructor debrief that explains the key leadership lessons, common mistakes, and the ideal path through this scenario..."
              rows={10}
              showWordCount
            />
          </div>
        </div>
      )}

      {/* ─── Step 5: Preview & Publish ─── */}
      {step === 5 && (
        <div>
          {/* View toggle */}
          <div className="flex items-center gap-2 mb-6">
            <button
              onClick={() => setPreviewMode('student')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                previewMode === 'student' ? 'bg-amber/10 text-amber border border-amber/30' : 'text-charcoal/40 hover:text-charcoal/60'
              }`}
            >
              Student view
            </button>
            <button
              onClick={() => setPreviewMode('edit')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                previewMode === 'edit' ? 'bg-amber/10 text-amber border border-amber/30' : 'text-charcoal/40 hover:text-charcoal/60'
              }`}
            >
              Edit view
            </button>
          </div>

          {previewMode === 'student' ? (
            <div className="bg-cream rounded-xl border border-charcoal/8 p-6 sm:p-8">
              <ScenarioPreview scenario={scenario} />
            </div>
          ) : (
            /* Edit view — summary of all fields */
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-charcoal/8 p-5">
                <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-3">Scenario Setup</h3>
                <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <div><dt className="text-charcoal/40">Title</dt><dd className="font-medium">{scenario.title || '—'}</dd></div>
                  <div><dt className="text-charcoal/40">Subtitle</dt><dd className="font-medium">{scenario.subtitle || '—'}</dd></div>
                  <div><dt className="text-charcoal/40">Protagonist</dt><dd className="font-medium">{scenario.protagonist || '—'} ({scenario.role || '—'})</dd></div>
                  <div><dt className="text-charcoal/40">Property</dt><dd className="font-medium">{scenario.property || '—'}</dd></div>
                  <div><dt className="text-charcoal/40">Difficulty</dt><dd className="font-medium capitalize">{scenario.difficulty || '—'}</dd></div>
                  <div><dt className="text-charcoal/40">Est. time</dt><dd className="font-medium">{scenario.estimatedMinutes || '—'} min</dd></div>
                  <div><dt className="text-charcoal/40">Dimensions</dt><dd className="font-medium">{scenario.scoreLabels.join(', ')}</dd></div>
                  <div><dt className="text-charcoal/40">Intro word count</dt><dd className="font-medium">{wordCount(scenario.intro)} words</dd></div>
                </dl>
                {scenario.competencyTags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {scenario.competencyTags.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-full bg-amber/10 text-amber text-xs font-medium">{t}</span>
                    ))}
                  </div>
                )}
              </div>

              {scenario.decisions.map((dec, i) => (
                <div key={i} className="bg-white rounded-xl border border-charcoal/8 p-5">
                  <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Decision {i + 1}</h3>
                  <p className="text-sm text-charcoal/70 mb-2">{dec.question || '—'}</p>
                  <div className="space-y-1.5">
                    {dec.options.map((opt, oi) => {
                      const outStyle = opt.outcome === 'good' ? 'text-green-700' : opt.outcome === 'bad' ? 'text-red-600' : 'text-amber-700';
                      return (
                        <div key={oi} className="flex items-start gap-2 text-xs">
                          <span className="font-bold text-charcoal/40 w-4">{['A','B','C','D'][oi]}</span>
                          <span className="flex-1 text-charcoal/60 truncate">{opt.text || '—'}</span>
                          <span className={`font-semibold ${outStyle} capitalize`}>{opt.outcome === 'bad' ? 'challenging' : opt.outcome}</span>
                          <span className="text-charcoal/30">[{opt.scores.join(', ')}]</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="bg-white rounded-xl border border-charcoal/8 p-5">
                <h3 className="text-sm font-semibold text-charcoal/60 uppercase tracking-wider mb-2">Debrief</h3>
                <p className="text-sm text-charcoal/70">{scenario.debrief?.body?.slice(0, 200) || '—'}{scenario.debrief?.body?.length > 200 ? '...' : ''}</p>
              </div>
            </div>
          )}

          {/* Publish / Save buttons */}
          <div className="flex items-center gap-3 mt-8 pt-6 border-t border-charcoal/8">
            <button
              onClick={handlePublish}
              disabled={!allStepsComplete}
              className="px-6 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Publish scenario
            </button>
            <button
              onClick={handleSaveDraft}
              className="px-6 py-3 border border-charcoal/15 text-charcoal/70 font-semibold rounded-lg hover:bg-charcoal/5 transition-colors"
            >
              Save as draft
            </button>
            {!allStepsComplete && (
              <span className="text-xs text-charcoal/40">
                Complete all steps to publish ({completedSteps.size}/5)
              </span>
            )}
          </div>
        </div>
      )}

      {/* Navigation buttons (steps 0-4) */}
      {step < 5 && (
        <div className="flex items-center gap-3 mt-8 pt-6 border-t border-charcoal/8">
          {step > 0 && (
            <button
              onClick={handleBack}
              className="px-5 py-2.5 border border-charcoal/15 text-charcoal/70 font-semibold rounded-lg hover:bg-charcoal/5 transition-colors text-sm"
            >
              Back
            </button>
          )}
          <button
            onClick={handleNext}
            className="px-5 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm"
          >
            {step === 4 ? 'Review & Preview' : 'Continue'}
          </button>
          <button
            onClick={handleSaveDraft}
            className="px-5 py-2.5 text-charcoal/40 hover:text-charcoal/60 transition-colors text-sm"
          >
            Save draft & exit
          </button>
        </div>
      )}
    </div>
  );
}
