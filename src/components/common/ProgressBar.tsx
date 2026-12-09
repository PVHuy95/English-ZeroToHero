interface ProgressBarProps {
  value: number;
  max: number;
  label: string;
  showPercent?: boolean;
  size?: 'sm' | 'md';
}

/**
 * Thanh tiến độ hỗ trợ đầy đủ thuộc tính ARIA cho trình đọc màn hình.
 */
export function ProgressBar({
  value,
  max,
  label,
  showPercent = true,
  size = 'md',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clampedValue = Math.min(Math.max(value, 0), safeMax);
  const percent = max > 0 ? Math.round((clampedValue / safeMax) * 100) : 0;
  const heightClass = size === 'sm' ? 'h-2' : 'h-2.5';

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
        <span>{label}</span>
        {showPercent && (
          <span className="font-semibold text-slate-800">
            {value}/{max} ({percent}%)
          </span>
        )}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full overflow-hidden rounded-full bg-slate-200 ${heightClass}`}
      >
        <div
          className="h-full rounded-full bg-brand-600 transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
