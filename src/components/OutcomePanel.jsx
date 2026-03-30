const outcomeStyles = {
  good: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    badge: 'bg-green-100 text-green-800',
    label: 'Strong choice',
  },
  neutral: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    badge: 'bg-amber-100 text-amber-800',
    label: 'Mixed outcome',
  },
  bad: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    badge: 'bg-red-100 text-red-800',
    label: 'Weak choice',
  },
};

export default function OutcomePanel({ option, selectedLabel }) {
  const style = outcomeStyles[option.outcome] || outcomeStyles.neutral;

  return (
    <div className={`rounded-xl border ${style.border} ${style.bg} p-6`}>
      <div className="flex items-center gap-3 mb-3">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${style.badge}`}>
          {style.label}
        </span>
        <span className="text-xs text-charcoal/40">Your choice: {selectedLabel}</span>
      </div>
      <h4 className="font-heading text-lg font-semibold mb-2">{option.title}</h4>
      <p className="text-sm leading-relaxed text-charcoal/70">{option.detail}</p>
    </div>
  );
}
