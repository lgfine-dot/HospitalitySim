export default function ScoreDisplay({ labels, scores, maxPerDecision = 9, totalDecisions = 3 }) {
  const maxTotal = maxPerDecision * totalDecisions;

  return (
    <div className="space-y-4">
      {labels.map((label, i) => {
        const score = scores[i] || 0;
        const pct = Math.round((score / maxTotal) * 100);

        return (
          <div key={label}>
            <div className="flex justify-between text-sm mb-1.5">
              <span className="font-medium text-charcoal/80">{label}</span>
              <span className="font-semibold text-charcoal">{pct}%</span>
            </div>
            <div className="h-2.5 bg-charcoal/5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: pct >= 80 ? '#16a34a' : pct >= 60 ? '#C17D2A' : '#dc2626',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
