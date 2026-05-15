import { twMerge } from 'tailwind-merge';

const ProgressBar = ({
  value = 0,
  className = '',
  showLabel = false,
  label = 'Progress',
  size = 'md',
  tone,
  barClassName = '',
}) => {
  const normalized = Math.max(0, Math.min(100, Number(value) || 0));
  const resolvedTone = tone || (normalized >= 80 ? 'success' : normalized >= 50 ? 'primary' : normalized >= 25 ? 'warning' : 'danger');
  const fills = {
    primary: 'bg-gradient-to-r from-primary to-info',
    success: 'bg-gradient-to-r from-success to-emerald-400',
    warning: 'bg-gradient-to-r from-warning to-amber-400',
    danger: 'bg-gradient-to-r from-danger to-rose-400',
    info: 'bg-gradient-to-r from-info to-sky-400',
  };
  const sizes = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  return (
    <div className={twMerge('w-full', className)}>
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs font-bold">
          <span className="truncate text-muted-foreground">{label}</span>
          <span className="tabular-nums text-foreground">{normalized}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={normalized}
        className={twMerge('w-full overflow-hidden rounded-full bg-muted/80 ring-1 ring-border/60', sizes[size])}
      >
        <div
          className={twMerge(
            'h-full rounded-full transition-all duration-700 ease-out',
            'shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_0_1px_rgba(255,255,255,0.08)]',
            fills[resolvedTone],
            barClassName
          )}
          style={{ width: `${normalized}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
