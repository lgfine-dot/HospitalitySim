import { useRef } from 'react';

export default function DecisionOption({ option, index, onSelect, disabled }) {
  const labels = ['A', 'B', 'C', 'D'];
  const ref = useRef(null);

  function handleClick(e) {
    // Ripple effect
    const rect = ref.current.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    ripple.className = 'ripple';
    ref.current.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);

    onSelect(index);
  }

  return (
    <button
      ref={ref}
      onClick={handleClick}
      disabled={disabled}
      className="ripple-container w-full text-left p-4 rounded-lg border border-charcoal/10 bg-white hover:border-amber/50 hover:shadow-sm transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="flex gap-3">
        <span className="flex-shrink-0 w-7 h-7 rounded-full bg-charcoal/5 group-hover:bg-amber/10 group-hover:text-amber flex items-center justify-center text-xs font-semibold text-charcoal/40 transition-colors">
          {labels[index]}
        </span>
        <span className="text-sm leading-relaxed text-charcoal/80 group-hover:text-charcoal transition-colors">
          {option.text}
        </span>
      </div>
    </button>
  );
}
