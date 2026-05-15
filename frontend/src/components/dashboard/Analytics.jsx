import { BarChart3 } from 'lucide-react';

export const ANALYTICS_COLORS = [
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#dc2626',
  '#0891b2',
  '#7c3aed',
  '#64748b',
  '#db2777',
];

export const STATUS_COLORS = {
  COMPLETED: '#16a34a',
  ACTIVE: '#2563eb',
  IN_PROGRESS: '#2563eb',
  ASSIGNED: '#0891b2',
  SUBMITTED: '#7c3aed',
  PENDING: '#94a3b8',
  PLANNING: '#0891b2',
  ON_HOLD: '#d97706',
  REWORK_REQUIRED: '#d97706',
  DELAYED: '#dc2626',
  CANCELLED: '#64748b',
  BLOCKED: '#1f2937',
};

export const PRIORITY_COLORS = {
  LOW: '#16a34a',
  MEDIUM: '#2563eb',
  HIGH: '#d97706',
  URGENT: '#dc2626',
  CRITICAL: '#991b1b',
};

export const formatChartLabel = (value = '') =>
  String(value)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());

export const getChartColor = (name, index = 0) => {
  const key = String(name || '').toUpperCase().replace(/\s+/g, '_');
  return STATUS_COLORS[key] || PRIORITY_COLORS[key] || ANALYTICS_COLORS[index % ANALYTICS_COLORS.length];
};

export const EmptyChart = ({ message = 'No chart data available' }) => (
  <div className="flex h-full min-h-44 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 text-center">
    <BarChart3 className="mb-2 h-7 w-7 text-muted-foreground/50" />
    <p className="text-sm font-semibold text-muted-foreground">{message}</p>
  </div>
);

export const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const title = label || payload[0]?.payload?.name || payload[0]?.name;

  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-xl">
      {title && <p className="mb-1 font-black text-foreground">{formatChartLabel(title)}</p>}
      <div className="space-y-1">
        {payload.map((item, index) => (
          <div key={`${item.dataKey}-${index}`} className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="h-2 w-2 rounded-full" style={{ background: item.color || item.fill }} />
              {formatChartLabel(item.name || item.dataKey)}
            </span>
            <span className="font-black text-foreground">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ChartShell = ({ title, subtitle, children, height = 280, className = '' }) => (
  <div className={`rounded-lg border border-border bg-card p-5 shadow-sm ${className}`}>
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-base font-black text-foreground">{title}</h3>
        {subtitle && <p className="mt-1 text-xs font-medium text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="rounded-lg bg-primary/10 p-2 text-primary">
        <BarChart3 size={16} />
      </div>
    </div>
    <div style={{ height }} className="w-full">
      {children}
    </div>
  </div>
);

export const LegendList = ({ data = [], nameKey = 'name', valueKey = 'value', limit = 8 }) => (
  <div className="grid gap-2">
    {data.slice(0, limit).map((item, index) => {
      const name = item[nameKey];
      return (
        <div key={`${name}-${index}`} className="flex items-center justify-between gap-3 text-sm">
          <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.fill || getChartColor(name, index) }} />
            <span className="truncate">{formatChartLabel(name)}</span>
          </span>
          <span className="font-black tabular-nums text-foreground">{item[valueKey] ?? 0}</span>
        </div>
      );
    })}
  </div>
);
