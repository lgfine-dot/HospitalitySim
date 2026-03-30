import { memo } from 'react';
import { Link } from 'react-router-dom';
import gmBenchmarks from '../data/gmBenchmarks';

export default memo(function ScenarioCard({ scenario }) {
  const bm = gmBenchmarks[Number(scenario.id)];
  let savedResult = null;
  try {
    const raw = localStorage.getItem(`hospitality-sim-results-${scenario.id}`);
    if (raw) savedResult = JSON.parse(raw);
  } catch { /* ignore */ }

  return (
    <div className="card-hover bg-white rounded-xl border border-charcoal/8 shadow-sm p-6 flex flex-col">
      <span className="text-xs font-semibold uppercase tracking-widest text-charcoal/40 mb-3">
        {scenario.badge || 'Scenario'}
      </span>
      <h3 className="font-heading text-xl font-semibold mb-2 leading-snug tracking-display">
        {scenario.title}
      </h3>
      <div className="flex flex-wrap gap-2 mb-4">
        <span
          className="text-xs font-medium px-2.5 py-1 rounded-full"
          style={{ backgroundColor: scenario.accentColor + '18', color: scenario.accentColor }}
        >
          {scenario.role}
        </span>
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-charcoal/5 text-charcoal/60">
          {(scenario.property || '').split('—')[0].trim()}
        </span>
      </div>
      <p className="text-sm text-charcoal/60 mb-3 flex-1 leading-body">
        {scenario.subtitle}
      </p>
      {bm && (
        <p className="text-xs text-charcoal/35 mb-4 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-amber/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
          </svg>
          GMs average {bm.overall}% on this scenario
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Link
          to={`/scenario/${scenario.id}`}
          className="inline-flex items-center justify-center px-5 py-2.5 bg-amber text-white text-sm font-semibold rounded-lg hover:bg-amber/90 transition-colors"
        >
          Begin scenario
        </Link>
        {savedResult && (
          <Link
            to={`/results/${scenario.id}`}
            className="inline-flex items-center justify-center px-5 py-2 border border-charcoal/12 text-charcoal/60 text-xs font-medium rounded-lg hover:bg-charcoal/5 transition-colors"
          >
            View your last attempt
          </Link>
        )}
      </div>
    </div>
  );
});
