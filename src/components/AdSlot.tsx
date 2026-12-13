interface AdSlotProps {
  variant: 'leaderboard' | 'rectangle';
  className?: string;
}

/**
 * AdSense-safe fixed-height reserved container (Zero CLS).
 */
export function AdSlot({ variant, className = '' }: AdSlotProps) {
  if (variant === 'leaderboard') {
    return (
      <aside
        aria-label="Advertisement"
        className={`no-print w-full max-w-full overflow-hidden min-h-[50px] sm:min-h-[90px] flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-100/60 px-4 py-2 text-center ${className}`}
      >
        <p className="text-[11px] font-medium text-slate-400">
          Advertisement
        </p>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`no-print w-full max-w-full overflow-hidden min-h-[250px] flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-100/60 p-4 text-center ${className}`}
    >
      <p className="text-[11px] font-medium text-slate-400">
        Advertisement
      </p>
    </aside>
  );
}
