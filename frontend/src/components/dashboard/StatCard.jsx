import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

const StatCard = ({
  title,
  value,
  icon,
  color = 'primary',
  change,
  changeType = 'positive',
  subtitle,
  className = '',
}) => {
  const tones = {
    primary: 'bg-primary/10 text-primary ring-primary/15',
    success: 'bg-success/10 text-success ring-success/15',
    warning: 'bg-warning/10 text-warning ring-warning/15',
    danger: 'bg-danger/10 text-danger ring-danger/15',
    info: 'bg-info/10 text-info ring-info/15',
    neutral: 'bg-muted text-muted-foreground ring-border',
  };
  const TrendIcon = changeType === 'negative' ? ArrowDownRight : ArrowUpRight;

  return (
    <div className={twMerge(
      'rounded-lg border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] transition-colors',
      'hover:border-primary/25 hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)]',
      className
    )}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-black leading-none tracking-normal text-foreground tabular-nums">{value ?? 0}</p>
          {subtitle && <p className="mt-2 truncate text-sm text-muted-foreground">{subtitle}</p>}
          {change !== undefined && (
            <div className={`mt-3 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold ${changeType === 'negative' ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success'}`}>
              <TrendIcon size={14} />
              {change}
            </div>
          )}
        </div>
        <div className={twMerge('flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ring-1', tones[color] || tones.primary)}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
