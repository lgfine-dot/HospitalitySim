export function SkeletonLine({ width = '100%', height = '1rem', className = '' }) {
  return <div className={`skeleton ${className}`} style={{ width, height }} />;
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={`bg-white rounded-xl border border-charcoal/8 p-5 ${className}`}>
      <SkeletonLine width="60%" height="0.75rem" className="mb-3" />
      <SkeletonLine width="80%" height="1.5rem" className="mb-4" />
      <SkeletonLine width="100%" height="0.625rem" className="mb-2" />
      <SkeletonLine width="70%" height="0.625rem" />
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  return (
    <div className="bg-white rounded-xl border border-charcoal/8 overflow-hidden">
      <div className="px-4 py-3 border-b border-charcoal/8 bg-charcoal/[0.02] flex gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonLine key={i} width={i === 0 ? '30%' : '15%'} height="0.75rem" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="px-4 py-3 border-b border-charcoal/5 flex gap-4">
          {Array.from({ length: cols }).map((_, c) => (
            <SkeletonLine key={c} width={c === 0 ? '40%' : '12%'} height="0.625rem" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonMetricCards({ count = 4 }) {
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-${count} gap-4`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-xl border border-charcoal/8 p-5">
          <SkeletonLine width="3rem" height="2rem" className="mb-2" />
          <SkeletonLine width="70%" height="0.625rem" />
        </div>
      ))}
    </div>
  );
}
