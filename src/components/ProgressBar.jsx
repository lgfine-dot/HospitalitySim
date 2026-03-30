export default function ProgressBar({ current, total }) {
  const pct = ((current + 1) / total) * 100;

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-charcoal/40 mb-1.5">
        <span>Decision {current + 1} of {total}</span>
        <span>{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 bg-charcoal/5 rounded-full overflow-hidden">
        <div
          className="h-full bg-amber rounded-full transition-all duration-700 ease-in-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
