import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Clock, ListTodo,
  RefreshCw, Send, TrendingUp, Zap,
} from 'lucide-react';
import {
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip,
} from 'recharts';
import { employeePortalApi } from '../../api/roleApi';
import aiApi from '../../components/ai/aiApi';
import AiMarkdown from '../../components/ai/AiMarkdown';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { ChartShell, ChartTooltip as AnalyticsTooltip, EmptyChart, LegendList } from '../../components/dashboard/Analytics';

/* ── tokens ─────────────────────────────────────────────── */
const STATUS_COLORS = {
  COMPLETED: '#16a34a', IN_PROGRESS: '#2563EB', PENDING: '#94a3b8',
  ASSIGNED: '#0891b2', DELAYED: '#dc2626', SUBMITTED: '#7c3aed',
  REWORK_REQUIRED: '#d97706', CANCELLED: '#e5e7eb',
};

/* ── KPI card ────────────────────────────────────────────── */
const Kpi = ({ label, value, icon: Icon, tone = 'primary', sub }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    danger:  'bg-danger/10 text-danger',
    warning: 'bg-warning/10 text-warning',
    info:    'bg-info/10 text-info',
    purple:  'bg-violet-50 text-violet-600',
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

/* ── custom tooltip ──────────────────────────────────────── */
const ChartTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card p-2 text-xs shadow-xl">
      <p style={{ color: payload[0].payload.fill }} className="font-bold">{payload[0].name}</p>
      <p className="font-black">{payload[0].value} tasks</p>
    </div>
  );
};

/* ── recent task row ─────────────────────────────────────── */
const RecentRow = ({ task }) => {
  const daysLeft = task.deadline
    ? Math.ceil((new Date(task.deadline) - new Date()) / 86400000)
    : null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3 transition hover:bg-muted/40">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-foreground">{task.title}</p>
        <p className="truncate text-xs text-muted-foreground">{task.project_title || 'No project'}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {daysLeft !== null && (
          <span className={`text-xs font-bold ${daysLeft < 0 ? 'text-danger' : daysLeft <= 3 ? 'text-warning' : 'text-muted-foreground'}`}>
            {daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : daysLeft === 0 ? 'Due today' : `${daysLeft}d left`}
          </span>
        )}
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
      </div>
    </div>
  );
};

/* ── main ────────────────────────────────────────────────── */
const EmployeeDashboard = () => {
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [tasks, setTasks]   = useState([]);
  const [aiInsight, setAiInsight] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const [dashRes, taskRes] = await Promise.all([
        employeePortalApi.dashboard(),
        employeePortalApi.tasks(),
      ]);
      setState({ loading: false, error: '', data: dashRes.data });
      setTasks(taskRes.data || []);
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load dashboard', data: null });
    }
  };

  const fetchInsight = async () => {
    setAiLoading(true);
    try {
      const res = await aiApi.chat({ message: 'Give me a quick insight on my current tasks and what to prioritize today.', page_context: { current_page: '/employee/dashboard' } });
      const data = res?.data || res || {};
      setAiInsight(data.answer || '');
    } catch { setAiInsight(''); }
    finally { setAiLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const d = state.data || {};

  /* pie chart data */
  const pieData = useMemo(() => [
    { name: 'Completed',   value: d.completed   || 0, fill: STATUS_COLORS.COMPLETED },
    { name: 'In Progress', value: d.in_progress  || 0, fill: STATUS_COLORS.IN_PROGRESS },
    { name: 'Pending',     value: d.pending      || 0, fill: STATUS_COLORS.PENDING },
    { name: 'Delayed',     value: d.delayed      || 0, fill: STATUS_COLORS.DELAYED },
    { name: 'Submitted',   value: d.submitted    || 0, fill: STATUS_COLORS.SUBMITTED },
  ].filter(item => item.value > 0), [d]);

  /* due-soon / overdue attention tasks */
  const attentionTasks = useMemo(() =>
    tasks
      .filter(t => !['COMPLETED', 'CANCELLED'].includes(t.status))
      .filter(t => t.deadline && Math.ceil((new Date(t.deadline) - new Date()) / 86400000) <= 3)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 5),
    [tasks]
  );

  const completionRate = d.total_assigned
    ? Math.round((d.completed / d.total_assigned) * 100) : 0;

  const recentTasks = useMemo(() =>
    [...tasks].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)).slice(0, 5),
    [tasks]
  );

  if (state.loading) return <Loading message="Loading your dashboard..." />;
  if (state.error)   return <ErrorState description={state.error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="My Dashboard" description="Your assigned work, delivery focus, and performance at a glance.">
        <div className="flex gap-2">
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={fetchInsight} disabled={aiLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            <Zap size={14} /> {aiLoading ? 'Thinking…' : 'AI Insight'}
          </button>
        </div>
      </PageHeader>

      {/* AI banner */}
      {aiInsight && (
        <Card className="border-primary/30 bg-primary/5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0"><Zap size={16} /></div>
            <div className="flex-1">
              <p className="mb-1 text-sm font-bold">AI Daily Insight</p>
              <div className="text-sm text-muted-foreground leading-relaxed">
                <AiMarkdown content={aiInsight} />
              </div>
            </div>
            <button onClick={() => setAiInsight('')} className="shrink-0 text-xs text-muted-foreground hover:text-foreground">✕</button>
          </div>
        </Card>
      )}

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Assigned"    value={d.total_assigned} icon={ListTodo}     />
        <Kpi label="In Progress" value={d.in_progress}    icon={Clock}        tone="info"    />
        <Kpi label="Submitted"   value={d.submitted}      icon={Send}         tone="purple"  />
        <Kpi label="Completed"   value={d.completed}      icon={CheckCircle2} tone="success" />
        <Kpi label="Delayed"     value={d.delayed}        icon={AlertTriangle} tone="danger"  />
        <Kpi label="Rate"        value={`${completionRate}%`} icon={TrendingUp} tone="success" sub="completion" />
      </div>

      {/* Completion bar */}
      <Card>
        <div className="mb-2 flex justify-between text-sm font-semibold">
          <span>Overall completion</span><span>{completionRate}%</span>
        </div>
        <ProgressBar value={completionRate} />
      </Card>

      {/* Chart + Attention */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pie chart */}
        <ChartShell title="Task Status Breakdown" subtitle="Your assigned work by current state" height={260}>
          {pieData.length > 0 ? (
            <div className="grid h-full grid-cols-[1fr_0.9fr] items-center gap-5">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={52} outerRadius={86} paddingAngle={4}>
                      {pieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                    </Pie>
                    <Tooltip content={<AnalyticsTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              <LegendList data={pieData} />
            </div>
          ) : (
            <EmptyChart message="No tasks assigned yet" />
          )}
        </ChartShell>

        {/* Attention panel */}
        <Card>
          <h3 className="mb-4 text-base font-bold flex items-center gap-2">
            <AlertTriangle size={16} className="text-warning" /> Needs Attention
          </h3>
          {attentionTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No urgent tasks — you're on track! 🎉</p>
          ) : (
            <div className="space-y-2">
              {attentionTasks.map(t => {
                const days = Math.ceil((new Date(t.deadline) - new Date()) / 86400000);
                return (
                  <div key={t.id} className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${days < 0 ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'}`}>
                    <span className="truncate font-semibold">{t.title}</span>
                    <span className="ml-2 shrink-0 font-black">
                      {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Tasks */}
      <Card>
        <h3 className="mb-4 text-base font-bold">Recent Activity</h3>
        {recentTasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tasks yet.</p>
        ) : (
          <div className="space-y-2">
            {recentTasks.map(t => <RecentRow key={t.id} task={t} />)}
          </div>
        )}
      </Card>
    </div>
  );
};

export default EmployeeDashboard;
