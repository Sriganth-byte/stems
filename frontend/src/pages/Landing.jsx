import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Layers3,
  LineChart,
  LockKeyhole,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import publicApi from '../api/publicApi';
import ProgressBar from '../components/common/ProgressBar';

const chartColors = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2'];

const toSeries = (record = {}) => Object.entries(record).map(([name, value]) => ({ name, value }));

const Metric = ({ icon: Icon, label, value, detail, tone = 'primary' }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary ring-primary/15',
    success: 'bg-success/10 text-success ring-success/15',
    warning: 'bg-warning/10 text-warning ring-warning/15',
    danger: 'bg-danger/10 text-danger ring-danger/15',
    info: 'bg-info/10 text-info ring-info/15',
  };

  return (
    <div className="rounded-lg border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] landing-rise">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-black tabular-nums text-foreground">{value}</p>
          <p className="mt-2 text-sm text-muted-foreground">{detail}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ring-1 ${tones[tone]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
};

const ChartPanel = ({ title, subtitle, children }) => (
  <div className="rounded-lg border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
    <div className="mb-4">
      <h3 className="text-sm font-black uppercase tracking-wide text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
    </div>
    <div className="h-64">{children}</div>
  </div>
);

const Landing = () => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    publicApi.getLandingMetrics()
      .then((response) => {
        if (!mounted) return;
        setMetrics(response.data);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Live system analytics are unavailable. Start the backend to view operational metrics.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const totals = metrics?.totals || {};
  const tasksByStatus = useMemo(() => toSeries(metrics?.tasks_by_status), [metrics]);
  const projectsByStatus = useMemo(() => toSeries(metrics?.projects_by_status), [metrics]);
  const tasksByPriority = useMemo(() => toSeries(metrics?.tasks_by_priority), [metrics]);
  const usersByRole = useMemo(() => toSeries(metrics?.users_by_role), [metrics]);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="relative overflow-hidden border-b border-border/80 bg-[linear-gradient(180deg,hsl(var(--background))_0%,hsl(var(--muted))_100%)]">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-foreground text-background shadow-sm">
              <Layers3 size={21} />
            </div>
            <div>
              <p className="text-sm font-black uppercase tracking-wide">STEMS</p>
              <p className="text-xs text-muted-foreground">Smart Task & Employee Management</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login" className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-bold text-foreground shadow-sm transition hover:border-primary/30 hover:text-primary">
              Sign in
            </Link>
          </div>
        </nav>

        <div className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 pt-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div className="landing-rise">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground shadow-sm">
              <ShieldCheck size={14} className="text-success" />
              Real-time operational control
            </div>
            <h1 className="mt-6 max-w-2xl text-5xl font-black leading-[1.05] tracking-normal text-foreground md:text-6xl">
              Smart Task & Employee Management System
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
              A production-style command center for role-based work, department governance, project delivery, task execution, approvals, reports, and audit visibility.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/login" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90">
                Access workspace <ArrowRight size={17} />
              </Link>
              <a href="#analytics" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-bold text-foreground shadow-sm transition hover:border-primary/30 hover:text-primary">
                View analytics <BarChart3 size={17} />
              </a>
            </div>
          </div>

          <div className="rounded-lg border border-border/80 bg-card p-4 shadow-[0_24px_80px_rgba(15,23,42,0.12)] landing-float">
            <div className="rounded-md border border-border bg-background p-4">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Delivery pulse</p>
                  <p className="mt-1 text-2xl font-black">Live portfolio snapshot</p>
                </div>
                <div className="rounded-lg bg-success/10 px-3 py-2 text-sm font-black text-success">
                  {loading ? 'Loading' : `${totals.completion_rate || 0}% complete`}
                </div>
              </div>
              <div className="grid gap-4 py-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-bold uppercase text-muted-foreground">Projects</p>
                  <p className="mt-2 text-3xl font-black">{loading ? '-' : totals.projects}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-muted-foreground">Tasks</p>
                  <p className="mt-2 text-3xl font-black">{loading ? '-' : totals.tasks}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase text-muted-foreground">Users</p>
                  <p className="mt-2 text-3xl font-black">{loading ? '-' : totals.users}</p>
                </div>
              </div>
              <ProgressBar value={totals.avg_task_progress || 0} showLabel label="Average task progress" size="lg" />
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {['Role-scoped dashboards', 'Audit-ready actions', 'Client-safe delivery views', 'Workload and risk signals'].map((item) => (
                  <div key={item} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold">
                    <CheckCircle2 size={16} className="text-success" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="analytics" className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-black uppercase tracking-wide text-primary">System analytics</p>
            <h2 className="mt-2 text-3xl font-black tracking-normal">Live data from the MySQL workspace</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">These numbers come from the database, including seeded operational variation across statuses, priorities, due dates, and progress.</p>
          </div>
          {metrics?.generated_at && <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Generated {metrics.generated_at}</p>}
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm font-semibold text-warning">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Metric icon={UsersRound} label="Active users" value={loading ? '-' : totals.active_users} detail={`${loading ? '-' : totals.users} total accounts`} tone="primary" />
          <Metric icon={BriefcaseBusiness} label="Projects" value={loading ? '-' : totals.projects} detail={`${loading ? '-' : totals.client_projects} client / ${loading ? '-' : totals.internal_projects} internal`} tone="info" />
          <Metric icon={CheckCircle2} label="Completion rate" value={loading ? '-' : `${totals.completion_rate}%`} detail={`${loading ? '-' : totals.completed_tasks} completed tasks`} tone="success" />
          <Metric icon={Clock3} label="Due soon / overdue" value={loading ? '-' : `${totals.due_soon_tasks}/${totals.overdue_tasks}`} detail="Tasks requiring attention" tone="warning" />
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <ChartPanel title="Tasks by status" subtitle="Operational spread across task workflow states">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tasksByStatus}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {tasksByStatus.map((_, index) => <Cell key={index} fill={chartColors[index % chartColors.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel title="Projects by status" subtitle="Portfolio state across active, planning, and completed work">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={projectsByStatus} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={4}>
                  {projectsByStatus.map((_, index) => <Cell key={index} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel title="Priority pressure" subtitle="Task priority distribution for planning and workload triage">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={tasksByPriority}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="#2563eb" fill="#2563eb" fillOpacity={0.18} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartPanel>

          <ChartPanel title="Role coverage" subtitle="Seeded users across every access level">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usersByRole} layout="vertical" margin={{ left: 28 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={115} />
                <Tooltip />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} fill="#16a34a" />
              </BarChart>
            </ResponsiveContainer>
          </ChartPanel>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ['Governance', 'Admin, department, manager, employee, client, and viewer roles are separated by access policy.', ShieldCheck],
            ['Execution', 'Projects and tasks expose progress, due dates, blockers, submissions, and review state.', LineChart],
            ['Security', 'The interface avoids sensitive values and keeps authentication behind a dedicated workspace login.', LockKeyhole],
          ].map(([title, text, Icon]) => (
            <div key={title} className="rounded-lg border border-border/80 bg-card p-5 shadow-sm">
              <Icon className="text-primary" size={24} />
              <h3 className="mt-4 text-lg font-black">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};

export default Landing;
