import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2,
  Clock, Download, RefreshCw, Target, TrendingUp, Zap,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  RadialBar, RadialBarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { employeePortalApi } from '../../api/roleApi';
import aiApi from '../../components/ai/aiApi';
import AiMarkdown from '../../components/ai/AiMarkdown';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import Badge from '../../components/common/Badge';
import { ChartShell, ChartTooltip, EmptyChart, LegendList } from '../../components/dashboard/Analytics';

/* ── tokens ─────────────────────────────────────────────── */
const C = {
  success: '#16a34a', danger: '#dc2626', warning: '#d97706',
  info: '#0891b2', primary: '#2563EB', purple: '#7c3aed', muted: '#94a3b8',
};
const STATUS_COLORS = {
  COMPLETED: C.success, IN_PROGRESS: C.primary, PENDING: C.muted,
  ASSIGNED: C.info, DELAYED: C.danger, SUBMITTED: C.purple,
  REWORK_REQUIRED: C.warning, CANCELLED: '#e5e7eb',
};
const PRIORITY_RANK = { CRITICAL: 0, URGENT: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };

/* ── helpers ────────────────────────────────────────────── */
const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);

/* ── KPI card ────────────────────────────────────────────── */
const Kpi = ({ label, value, icon: Icon, tone = 'primary', sub }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary', success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger', warning: 'bg-warning/10 text-warning',
    info: 'bg-info/10 text-info', purple: 'bg-violet-50 text-violet-600',
  };
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-black text-foreground">{value ?? 0}</p>
          {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={22} /></div>
      </div>
    </Card>
  );
};

/* ── section title ───────────────────────────────────────── */
const STitle = ({ icon: Icon, title, sub }) => (
  <div className="flex items-center gap-2">
    <div className="rounded-lg bg-primary/10 p-2 text-primary"><Icon size={16} /></div>
    <div>
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  </div>
);

/* ── main ────────────────────────────────────────────────── */
const MyPerformance = () => {
  const [perf, setPerf] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');
  const [aiReport, setAiReport]   = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [perfRes, taskRes] = await Promise.all([
        employeePortalApi.performance(),
        employeePortalApi.tasks(),
      ]);
      setPerf(perfRes.data || {});
      setTasks(taskRes.data || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load performance');
    } finally { setLoading(false); }
  };

  const fetchAiReport = async () => {
    setAiLoading(true);
    try {
      const res = await aiApi.chat({
        message: 'Analyze my task performance and suggest specific improvements based on my completion rate, delays, and workload.',
        page_context: { current_page: '/employee/performance' },
      });
      const data = res?.data || res || {};
      setAiReport(data.answer || '');
    } catch { setAiReport(''); }
    finally { setAiLoading(false); }
  };

  useEffect(() => { load(); }, []);

  /* Derived metrics from tasks */
  const metrics = useMemo(() => {
    if (!tasks.length) return {};
    const total = tasks.length;
    const done  = tasks.filter(t => t.status === 'COMPLETED').length;
    const delayed = tasks.filter(t => t.status === 'DELAYED').length;
    const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS').length;
    const submitted  = tasks.filter(t => t.status === 'SUBMITTED').length;
    const pending    = tasks.filter(t => ['PENDING','ASSIGNED'].includes(t.status)).length;
    const rework     = tasks.filter(t => t.status === 'REWORK_REQUIRED').length;
    const overdue    = tasks.filter(t =>
      t.deadline && !['COMPLETED','CANCELLED'].includes(t.status) && new Date(t.deadline) < new Date()
    ).length;
    const avgProgress = Math.round(tasks.reduce((s, t) => s + (t.progress || 0), 0) / total);
    const totalHours  = tasks.reduce((s, t) => s + (t.estimated_hours || 0), 0);
    return { total, done, delayed, inProgress, submitted, pending, rework, overdue, avgProgress, totalHours };
  }, [tasks]);

  /* Chart data */
  const statusPie = useMemo(() =>
    Object.entries(STATUS_COLORS).map(([status, fill]) => ({
      name: status.replace('_', ' '),
      value: tasks.filter(t => t.status === status).length,
      fill,
    })).filter(d => d.value > 0),
    [tasks]
  );

  const priorityBar = useMemo(() =>
    ['CRITICAL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].map(p => ({
      name: p,
      Total: tasks.filter(t => t.priority === p).length,
      Done:  tasks.filter(t => t.priority === p && t.status === 'COMPLETED').length,
      Delayed: tasks.filter(t => t.priority === p && t.status === 'DELAYED').length,
    })).filter(d => d.Total > 0),
    [tasks]
  );

  /* On-time rate: completed tasks with deadline, where completion was not delayed */
  const onTimeCompleted = useMemo(() =>
    tasks.filter(t => t.status === 'COMPLETED' && t.deadline).length,
    [tasks]
  );

  const completionRate = pct(metrics.done, metrics.total);
  const delayRate      = pct(metrics.delayed, metrics.total);

  const gauge = [{ name: 'Rate', value: completionRate, fill: C.success }];

  /* CSV export */
  const downloadCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Tasks', metrics.total],
      ['Completed', metrics.done],
      ['Delayed', metrics.delayed],
      ['In Progress', metrics.inProgress],
      ['Submitted', metrics.submitted],
      ['Pending', metrics.pending],
      ['Rework Required', metrics.rework],
      ['Overdue', metrics.overdue],
      ['Completion Rate (%)', completionRate],
      ['Delay Rate (%)', delayRate],
      ['Avg Progress (%)', metrics.avgProgress],
      ['Total Est. Hours', metrics.totalHours],
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'my-performance.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <Loading message="Loading your performance…" />;
  if (error)   return <ErrorState description={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <PageHeader title="My Performance" description="Delivery metrics, task analytics, and personal productivity insights.">
        <div className="flex gap-2">
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={downloadCsv} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
            <Download size={14} /> Export
          </button>
          <Button leftIcon={<Zap size={14} />} onClick={fetchAiReport} disabled={aiLoading} isLoading={aiLoading}>
            AI Analysis
          </Button>
        </div>
      </PageHeader>

      {/* AI Report */}
      {aiReport && (
        <Card className="border-primary/30 bg-primary/5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0"><Zap size={16} /></div>
            <div className="flex-1">
              <p className="mb-1 font-bold text-sm">AI Performance Analysis</p>
              <div className="text-sm text-muted-foreground leading-relaxed">
                <AiMarkdown content={aiReport} />
              </div>
            </div>
            <button onClick={() => setAiReport('')} className="text-xs text-muted-foreground hover:text-foreground">✕</button>
          </div>
        </Card>
      )}

      {/* KPIs */}
      <div>
        <STitle icon={BarChart3} title="Personal Overview" sub="Your task delivery summary" />
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Assigned"    value={metrics.total}       icon={Target}        />
          <Kpi label="Completed"   value={metrics.done}        icon={CheckCircle2}  tone="success" sub={`${completionRate}% rate`} />
          <Kpi label="Delayed"     value={metrics.delayed}     icon={AlertTriangle} tone="danger"  sub={`${delayRate}% rate`} />
          <Kpi label="In Progress" value={metrics.inProgress}  icon={Activity}      tone="info"    />
          <Kpi label="Overdue"     value={metrics.overdue}     icon={Clock}         tone="danger"  />
          <Kpi label="Est. Hours"  value={`${metrics.totalHours}h`} icon={TrendingUp} tone="primary" />
        </div>
      </div>

      {/* Gauge + Delay Rate */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <STitle icon={TrendingUp} title="Completion Rate" sub="% of tasks you've completed" />
          <div className="mt-4 flex items-center gap-6">
            <div className="h-36 w-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%"
                  data={gauge} startAngle={90} endAngle={-270}>
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: '#f1f5f9' }} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1">
              <p className="text-4xl font-black text-success">{completionRate}%</p>
              <p className="text-sm text-muted-foreground">{metrics.done} of {metrics.total} tasks done</p>
              <ProgressBar value={completionRate} className="mt-3" />
            </div>
          </div>
        </Card>

        <Card>
          <STitle icon={Activity} title="Task Health" sub="Overall quality indicators" />
          <div className="mt-5 space-y-3">
            {[
              { label: 'Completion Rate', value: completionRate, color: 'success' },
              { label: 'Avg Task Progress', value: metrics.avgProgress || 0, color: 'primary' },
              { label: 'Delay Rate', value: delayRate, color: 'danger' },
            ].map(item => (
              <div key={item.label}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-semibold text-muted-foreground">{item.label}</span>
                  <span className="font-black">{item.value}%</span>
                </div>
                <ProgressBar value={item.value} color={item.color} />
              </div>
            ))}
          </div>

          {/* Pill badges */}
          <div className="mt-4 flex flex-wrap gap-2">
            {metrics.rework > 0 && (
              <Badge variant="warning">{metrics.rework} Rework Required</Badge>
            )}
            {metrics.overdue > 0 && (
              <Badge variant="danger">{metrics.overdue} Overdue</Badge>
            )}
            {metrics.submitted > 0 && (
              <Badge variant="info">{metrics.submitted} Awaiting Review</Badge>
            )}
            {completionRate >= 80 && (
              <Badge variant="success">🏆 High Performer</Badge>
            )}
          </div>
        </Card>
      </div>

      {/* Status Pie + Priority Bar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartShell title="Status Breakdown" subtitle="Distribution of tasks by current status" height={300}>
            {statusPie.length > 0 ? (
            <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusPie} cx="50%" cy="50%" innerRadius={55} outerRadius={95}
                    dataKey="value" paddingAngle={2} labelLine={false}>
                    {statusPie.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <LegendList data={statusPie} />
            </div>
            ) : (
              <EmptyChart message="No task data yet" />
            )}
        </ChartShell>

        <ChartShell title="Priority Breakdown" subtitle="Task count by priority level" height={300}>
            {priorityBar.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityBar} margin={{ top: 8, right: 14, left: -14, bottom: 8 }} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={34} />
                  <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                  <Bar dataKey="Total" name="Total" fill={C.primary} radius={[5,5,0,0]} maxBarSize={34} />
                  <Bar dataKey="Done" name="Done" fill={C.success} radius={[5,5,0,0]} maxBarSize={34} />
                  <Bar dataKey="Delayed" name="Delayed" fill={C.danger} radius={[5,5,0,0]} maxBarSize={34} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="No priority data yet" />
            )}
        </ChartShell>
      </div>

      {/* Task list table */}
      {tasks.length > 0 && (
        <Card className="overflow-x-auto p-0">
          <div className="px-4 py-4">
            <STitle icon={CheckCircle2} title="All My Tasks" sub="Complete view of your assigned work" />
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...tasks]
                .sort((a, b) => (PRIORITY_RANK[a.priority] ?? 5) - (PRIORITY_RANK[b.priority] ?? 5))
                .map(task => {
                  const dl = task.deadline
                    ? Math.ceil((new Date(task.deadline) - new Date()) / 86400000)
                    : null;
                  return (
                    <tr key={task.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="max-w-xs truncate font-semibold">{task.title}</p>
                        <p className="text-xs text-muted-foreground">{task.project_title || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={
                          task.status === 'COMPLETED' ? 'success' :
                          task.status === 'DELAYED'   ? 'danger'  :
                          task.status === 'IN_PROGRESS' ? 'info'  : 'neutral'
                        }>
                          {task.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={
                          task.priority === 'CRITICAL' || task.priority === 'URGENT' ? 'danger' :
                          task.priority === 'HIGH' ? 'warning' : 'neutral'
                        }>
                          {task.priority}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-28">
                          <ProgressBar value={task.progress || 0} className="flex-1" />
                          <span className="text-xs font-bold">{task.progress || 0}%</span>
                        </div>
                      </td>
                      <td className={`px-4 py-3 text-xs font-semibold ${dl !== null && dl < 0 ? 'text-danger' : dl !== null && dl <= 3 ? 'text-warning' : 'text-muted-foreground'}`}>
                        {task.deadline ? new Date(task.deadline).toLocaleDateString() : '—'}
                        {dl !== null && <span className="ml-1 text-[10px]">
                          {dl < 0 ? `(${Math.abs(dl)}d late)` : dl === 0 ? '(today)' : `(${dl}d)`}
                        </span>}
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

export default MyPerformance;
