import { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { requireHiringManager } from '../data/authStore';
import { createInvitation } from '../data/hiringStore';
import { getAllScenarios } from '../data/scenarioStore';

const ROLE_OPTIONS = [
  'Front Office Manager',
  'Banquet Manager',
  'F&B Director',
  'Assistant GM',
  'General Manager',
  'Revenue Manager',
];

export default function CreateInvitation() {
  const navigate = useNavigate();
  const user = requireHiringManager();

  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [selectedScenarios, setSelectedScenarios] = useState([]);
  const [expirationDays, setExpirationDays] = useState(7);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [createdLink, setCreatedLink] = useState(null);
  const [copied, setCopied] = useState(false);

  const scenarios = useMemo(() => getAllScenarios(), []);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'HospitalitySim — New Hiring Invitation';
  }, []);

  function toggleScenario(id) {
    setSelectedScenarios((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!candidateName.trim()) errs.name = 'Candidate name is required';
    if (!candidateEmail.trim()) errs.email = 'Email is required';
    const effectiveRole = roleTitle === '__custom' ? customRole.trim() : roleTitle;
    if (!effectiveRole) errs.role = 'Role is required';
    if (selectedScenarios.length === 0) errs.scenarios = 'Select at least one scenario';
    if (selectedScenarios.length > 3) errs.scenarios = 'Maximum 3 scenarios';

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    const inv = createInvitation({
      candidateName: candidateName.trim(),
      candidateEmail: candidateEmail.trim(),
      roleTitle: effectiveRole,
      company: user.company,
      scenarioIds: selectedScenarios,
      expiresAt: expiresAt.toISOString(),
      message: message.trim(),
      createdBy: user.id,
    });

    setCreatedLink(`${window.location.origin}/assess/${inv.token}`);
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(createdLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!user) return null;

  // Success state — show the link
  if (createdLink) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="font-heading text-2xl font-bold mb-2">Invitation Created</h1>
          <p className="text-sm text-charcoal/50">
            Share this link with {candidateName} to begin their assessment.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-charcoal/8 p-5 mb-6">
          <label className="block text-xs text-charcoal/40 uppercase tracking-wider mb-2">Assessment link</label>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={createdLink}
              className="flex-1 px-4 py-2.5 rounded-lg bg-charcoal/[0.03] border border-charcoal/10 text-sm text-charcoal/70 font-mono"
              onClick={(e) => e.target.select()}
            />
            <button
              onClick={handleCopyLink}
              className="px-4 py-2.5 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors text-sm whitespace-nowrap"
            >
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        </div>

        <p className="text-xs text-charcoal/30 text-center mb-6">
          No account required. The candidate clicks this link and completes the assessment directly.
        </p>

        <div className="flex items-center justify-center gap-4">
          <Link
            to="/hiring"
            className="px-5 py-2.5 border border-charcoal/15 text-charcoal/70 font-semibold rounded-lg hover:bg-charcoal/5 transition-colors text-sm"
          >
            Back to dashboard
          </Link>
          <button
            onClick={() => { setCreatedLink(null); setCandidateName(''); setCandidateEmail(''); setSelectedScenarios([]); setMessage(''); }}
            className="px-5 py-2.5 text-sm text-amber font-medium hover:underline"
          >
            Create another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-charcoal/40 mb-6">
        <Link to="/hiring" className="hover:text-amber transition-colors">Hiring</Link>
        <span>/</span>
        <span className="text-charcoal/60">New Invitation</span>
      </div>

      <h1 className="font-heading text-2xl md:text-3xl font-bold tracking-tight mb-2">
        Create Hiring Invitation
      </h1>
      <p className="text-sm text-charcoal/50 mb-8">
        Send a leadership assessment to a candidate. No account required — they'll access it via a unique link.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Candidate info */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-charcoal/70 mb-1">
              Candidate name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="e.g., Sarah Mitchell"
              className="w-full px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-charcoal/70 mb-1">
              Candidate email <span className="text-red-400">*</span>
            </label>
            <input
              type="email"
              value={candidateEmail}
              onChange={(e) => setCandidateEmail(e.target.value)}
              placeholder="sarah.mitchell@email.com"
              className="w-full px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
        </div>

        {/* Role */}
        <div>
          <label className="block text-sm font-medium text-charcoal/70 mb-1">
            Role being assessed <span className="text-red-400">*</span>
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {ROLE_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleTitle(r)}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                  roleTitle === r
                    ? 'border-amber bg-amber/10 text-amber'
                    : 'border-charcoal/10 text-charcoal/50 hover:border-charcoal/20'
                }`}
              >
                {r}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setRoleTitle('__custom')}
              className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                roleTitle === '__custom'
                  ? 'border-amber bg-amber/10 text-amber'
                  : 'border-charcoal/10 text-charcoal/50 hover:border-charcoal/20'
              }`}
            >
              Other...
            </button>
          </div>
          {roleTitle === '__custom' && (
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="Enter custom role title"
              className="w-full px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30"
            />
          )}
          {errors.role && <p className="text-xs text-red-500 mt-1">{errors.role}</p>}
        </div>

        {/* Scenario selection */}
        <div>
          <label className="block text-sm font-medium text-charcoal/70 mb-1">
            Select scenarios (1-3) <span className="text-red-400">*</span>
          </label>
          <p className="text-xs text-charcoal/30 mb-3">Choose the scenarios most relevant to this role.</p>
          <div className="space-y-2">
            {scenarios.map((sc) => {
              const isSelected = selectedScenarios.includes(sc.id);
              const isDisabled = !isSelected && selectedScenarios.length >= 3;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => !isDisabled && toggleScenario(sc.id)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-amber bg-amber/5'
                      : isDisabled
                      ? 'border-charcoal/5 bg-charcoal/[0.02] opacity-50 cursor-not-allowed'
                      : 'border-charcoal/8 bg-white hover:border-charcoal/15'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'border-amber bg-amber' : 'border-charcoal/20'
                    }`}>
                      {isSelected && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{sc.title}</p>
                      <p className="text-xs text-charcoal/40">{sc.subtitle || sc.role}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {errors.scenarios && <p className="text-xs text-red-500 mt-1">{errors.scenarios}</p>}
        </div>

        {/* Expiration */}
        <div>
          <label className="block text-sm font-medium text-charcoal/70 mb-1">Link expiration</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={30}
              value={expirationDays}
              onChange={(e) => setExpirationDays(Number(e.target.value))}
              className="flex-1 h-1.5 bg-charcoal/10 rounded-full appearance-none cursor-pointer accent-amber"
            />
            <span className="text-sm font-semibold text-charcoal w-16 text-right">
              {expirationDays} day{expirationDays !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Optional message */}
        <div>
          <label className="block text-sm font-medium text-charcoal/70 mb-1">
            Personal message <span className="text-xs text-charcoal/30 font-normal">(optional)</span>
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add a personal note to include in the invitation..."
            rows={3}
            className="w-full px-4 py-2.5 rounded-lg border border-charcoal/15 bg-white text-sm focus:outline-none focus:border-amber focus:ring-1 focus:ring-amber/30 resize-y"
          />
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3 pt-4 border-t border-charcoal/8">
          <button
            type="submit"
            className="px-6 py-3 bg-amber text-white font-semibold rounded-lg hover:bg-amber/90 transition-colors"
          >
            Create invitation
          </button>
          <Link
            to="/hiring"
            className="px-6 py-3 text-sm text-charcoal/50 hover:text-charcoal/70 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
