import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, BarChart3, Clock, RefreshCw,
  Search, TrendingUp, Users, Zap,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { managerApi } from '../../api/roleApi';
import aiApi from '../../components/ai/aiApi';
import AiMarkdown from '../../components/ai/AiMarkdown';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import ProgressBar from '../../components/common/ProgressBar';
import { ChartShell, ChartTooltip as AnalyticsTooltip, EmptyChart } from '../../components/dashboard/Analytics';

/* ── Design tokens ──────────────────────────────────────── */
const LOAD_COLORS = { HIGH: '#dc2626', MEDIUM: '#d97706', LOW: '#16a34a' };
const LOAD_BG    = { HIGH: 'bg-danger/10 text-danger', MEDIUM: 'bg-warning/10 text-warning', LOW: 'bg-success/10 text-success' };
const LOAD_RING  = { HIGH: 'ring-danger/40', MEDIUM: 'ring-warning/40', LOW: 'ring-success/40' };

/* ── Helpers ────────────────────────────────────────────── */
const loadLevel = (active, critical) =>
  active > 8 || critical > 3 ? 'HIGH' : active >= 4 ? 'MEDIUM' : 'LOW';

const SORT_OPTIONS = [
  { value: 'active_tasks',    label: 'Active Tasks' },
  { value: 'critical_tasks',  label: 'Critical Tasks' },
  { value: 'overdue_tasks',   label: 'Overdue Tasks' },
  { value: 'estimated_hours', label: 'Estimated Hours' },
  { value: 'name',            label: 'Name A–Z' },
];

/* ── Custom tooltip ─────────────────────────────────────── */
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-3 text-xs shadow-xl">
      <p className="mb-1 font-bold text-foreground">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.fill || p.color }}>
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

/* ── KPI Card ───────────────────────────────────────────── */
const Kpi = ({ label, value, icon: Icon, tone = 'primary' }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    danger:  'bg-danger/10 text-danger',
    warning: 'bg-warning/10 text-warning',
    success: 'bg-success/10 text-success',
    info:    'bg-info/10 text-info',
  };
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-black text-foreground">{value ?? 0}</p>
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={22} /></div>
      </div>
    </Card>
  );
};

/* ── Member Card ────────────────────────────────────────── */
const MemberCard = ({ row }) => {
  const level = loadLevel(row.active_tasks, row.critical_tasks);
  const totalTasks = row.active_tasks + (row.completed_tasks || 0);
  const completionRate = totalTasks > 0 ? Math.round(((row.completed_tasks || 0) / totalTasks) * 100) : 0;
  const hoursLeft = Math.round(row.estimated_hours || 0);

  return (
    <Card className={`flex flex-col gap-4 ring-1 ${LOAD_RING[level]} transition-shadow hover:shadow-lg`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-black text-lg ring-2 ${LOAD_RING[level]} bg-muted`}>
            {(row.name || '?')[0].toUpperCase()}
            <span className={`absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-black text-white ${level === 'HIGH' ? 'bg-danger' : level === 'MEDIUM' ? 'bg-warning' : 'bg-success'}`}>
              {level[0]}
            </span>
          </div>
          <div>
            <p className="font-bold text-foreground">{row.name}</p>
            <p className="text-xs text-muted-foreground">Employee #{row.user_id}</p>
          </div>
        </div>
        <Badge variant={level === 'HIGH' ? 'danger' : level === 'MEDIUM' ? 'warning' : 'success'}>
          {level}
        </Badge>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 divide-x divide-border rounded-xl bg-muted/30 text-center text-xs">
        <div className="py-3">
          <p className={`text-xl font-black ${row.active_tasks > 8 ? 'text-danger' : 'text-foreground'}`}>
            {row.active_tasks}
          </p>
          <p className="text-muted-foreground">Active</p>
        </div>
        <div className="py-3">
          <p className={`text-xl font-black ${row.critical_tasks > 3 ? 'text-danger' : row.critical_tasks > 0 ? 'text-warning' : 'text-foreground'}`}>
            {row.critical_tasks}
          </p>
          <p className="text-muted-foreground">Critical</p>
        </div>
        <div className="py-3">
          <p className={`text-xl font-black ${row.overdue_tasks > 0 ? 'text-danger' : 'text-foreground'}`}>
            {row.overdue_tasks}
          </p>
          <p className="text-muted-foreground">Overdue</p>
        </div>
        <div className="py-3">
          <p className="text-xl font-black text-info">{hoursLeft}h</p>
          <p className="text-muted-foreground">Est. Hrs</p>
        </div>
      </div>

      {/* Completion bar */}
      <div>
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="font-semibold text-muted-foreground">Task Completion Rate</span>
          <span className="font-bold text-foreground">{completionRate}%</span>
        </div>
        <ProgressBar value={completionRate} />
      </div>

      {/* Alerts */}
      {row.overdue_tasks > 0 && (
        <div className="flex items-center gap-2 rounded-lg bg-danger/5 px-3 py-2 text-xs text-danger">
          <AlertTriangle size={12} className="shrink-0" />
          {row.overdue_tasks} overdue task{row.overdue_tasks > 1 ? 's' : ''} — urgent review needed
        </div>
      )}
      {level === 'HIGH' && (
        <div className="flex items-center gap-2 rounded-lg bg-warning/5 px-3 py-2 text-xs text-warning">
          <Zap size={12} className="shrink-0" />
          Overloaded — consider redistributing tasks
        </div>
      )}
    </Card>
  );
};

/* ── Main ───────────────────────────────────────────────── */
const TeamWorkload = () => {
  const [state, setState] = useState({ loading: true, error: '', rows: [] });
  const [search, setSearch]   = useState('');
  const [sortBy, setSortBy]   = useState('active_tasks');
  const [levelFilter, setLevelFilter] = useState('');
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading]         = useState(false);

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await managerApi.workload();
      setState({ loading: false, error: '', rows: res.data || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load workload', rows: [] });
    }
  };

  const fetchAiSuggestions = async () => {
    setAiLoading(true);
    try {
      const res = await aiApi.chat({
        message: 'Analyze my team workload and suggest task redistribution or workload balancing actions.',
        page_context: { current_page: '/manager/team-workload' },
      });
      setAiSuggestions(res?.data?.answer || res?.answer || null);
    } catch {
      setAiSuggestions('AI suggestions are currently unavailable. Please try again later.');
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  /* Derived stats */
  const summary = useMemo(() => ({
    total:      state.rows.length,
    highLoad:   state.rows.filter(r => loadLevel(r.active_tasks, r.critical_tasks) === 'HIGH').length,
    medLoad:    state.rows.filter(r => loadLevel(r.active_tasks, r.critical_tasks) === 'MEDIUM').length,
    totalOverdue: state.rows.reduce((s, r) => s + (r.overdue_tasks || 0), 0),
    totalActive:  state.rows.reduce((s, r) => s + (r.active_tasks || 0), 0),
    totalHours:   Math.round(state.rows.reduce((s, r) => s + (r.estimated_hours || 0), 0)),
  }), [state.rows]);

  /* Filter + sort */
  const filtered = useMemo(() => {
    let list = state.rows.filter(r => {
      const level = loadLevel(r.active_tasks, r.critical_tasks);
      return (
        (!levelFilter || level === levelFilter) &&
        (!search || r.name.toLowerCase().includes(search.toLowerCase()))
      );
    });
    list = [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return (b[sortBy] || 0) - (a[sortBy] || 0);
    });
    return list;
  }, [state.rows, search, levelFilter, sortBy]);

  /* Chart data */
  const chartData = useMemo(() =>
    [...state.rows]
      .sort((a, b) => b.active_tasks - a.active_tasks)
      .slice(0, 12)
      .map(r => ({
        name: r.name.split(' ')[0],
        Active:   r.active_tasks,
        Critical: r.critical_tasks,
        Overdue:  r.overdue_tasks,
      })),
    [state.rows]
  );

  if (state.loading) return <Loading message="Loading team workload..." />;
  if (state.error)   return <ErrorState description={state.error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Team Workload" description="Real-time capacity, critical task distribution, and overdue tracking.">
        <div className="flex gap-2">
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            onClick={fetchAiSuggestions}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            <Zap size={14} /> {aiLoading ? 'Analyzing…' : 'AI Suggestions'}
          </button>
        </div>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Team Members"  value={summary.total}        icon={Users}          />
        <Kpi label="High Load"     value={summary.highLoad}     icon={AlertTriangle}  tone="danger"  />
        <Kpi label="Medium Load"   value={summary.medLoad}      icon={Activity}       tone="warning" />
        <Kpi label="Active Tasks"  value={summary.totalActive}  icon={BarChart3}      tone="info"    />
        <Kpi label="Total Overdue" value={summary.totalOverdue} icon={Clock}          tone="danger"  />
        <Kpi label="Est. Hours"    value={`${summary.totalHours}h`} icon={TrendingUp} tone="success" />
      </div>

      {/* AI Suggestions Banner */}
      {aiSuggestions && (
        <Card className="border-primary/30 bg-primary/5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0"><Zap size={16} /></div>
            <div>
              <p className="mb-1 text-sm font-bold text-foreground">AI Workload Analysis</p>
              <div className="text-sm text-muted-foreground leading-relaxed">
                <AiMarkdown content={aiSuggestions} />
              </div>
            </div>
            <button onClick={() => setAiSuggestions(null)} className="ml-auto shrink-0 text-xs text-muted-foreground hover:text-foreground">✕</button>
          </div>
        </Card>
      )}

      <ChartShell title="Workload Distribution" subtitle="Active, critical, and overdue task breakdown per team member" height={290}>
        {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 14, left: -14, bottom: 8 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={34} />
                <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<AnalyticsTooltip />} />
                <Bar dataKey="Active"   name="Active Tasks"   fill="#2563EB" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, i) => (
                    <Cell key={i} fill={LOAD_COLORS[loadLevel(entry.Active, entry.Critical)]} />
                  ))}
                </Bar>
                <Bar dataKey="Critical" name="Critical Tasks" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Overdue"  name="Overdue Tasks"  fill="#dc2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
        ) : <EmptyChart message="No workload analytics yet" />}
      </ChartShell>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name…"
            className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['', 'HIGH', 'MEDIUM', 'LOW'].map(l => (
            <button key={l || 'ALL'} onClick={() => setLevelFilter(l)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${levelFilter === l ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {l || 'All Levels'}
            </button>
          ))}
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20">
          {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* Cards grid */}
      {filtered.length === 0
        ? <EmptyState icon={Users} title="No team members match this filter" />
        : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(row => <MemberCard key={row.user_id} row={row} />)}
          </div>
        )
      }

      {/* Table fallback view */}
      {filtered.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Critical</th>
                <th className="px-4 py-3">Overdue</th>
                <th className="px-4 py-3">Est. Hours</th>
                <th className="px-4 py-3">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(row => {
                const level = loadLevel(row.active_tasks, row.critical_tasks);
                const total = row.active_tasks + (row.completed_tasks || 0);
                const rate  = total > 0 ? Math.round(((row.completed_tasks || 0) / total) * 100) : 0;
                return (
                  <tr key={row.user_id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black ${LOAD_BG[level]}`}>
                          {(row.name || '?')[0]}
                        </div>
                        <div>
                          <p className="font-semibold">{row.name}</p>
                          <p className="text-xs text-muted-foreground">#{row.user_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={level === 'HIGH' ? 'danger' : level === 'MEDIUM' ? 'warning' : 'success'}>{level}</Badge>
                    </td>
                    <td className="px-4 py-3 font-bold">{row.active_tasks}</td>
                    <td className={`px-4 py-3 font-bold ${row.critical_tasks > 3 ? 'text-danger' : ''}`}>{row.critical_tasks}</td>
                    <td className={`px-4 py-3 font-bold ${row.overdue_tasks > 0 ? 'text-danger' : ''}`}>{row.overdue_tasks}</td>
                    <td className="px-4 py-3 text-info font-semibold">{Math.round(row.estimated_hours || 0)}h</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-28">
                        <ProgressBar value={rate} className="flex-1" />
                        <span className="text-xs font-bold">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

export default TeamWorkload;
