/** "12/40 수집" 진행 막대 (채운 부분만 주황) */
export function ProgressBar({ value, max, label = "수집" }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-heading font-extrabold text-basalt">
          {value}
          <span className="text-text-soft">/{max}</span> {label}
        </p>
        <p className="text-label font-bold text-text-soft">{pct}%</p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={`${max}개 중 ${value}개 ${label}`}
        className="h-3 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-persimmon transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
