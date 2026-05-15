import { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, BarChart3, CheckCircle2,
  Clock, Download, FolderKanban, RefreshCw, Target, TrendingUp, Users,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell,
  Pie, PieChart, RadialBar, RadialBarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { departmentHeadApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import Badge from '../../components/common/Badge';
import { ChartShell, ChartTooltip, EmptyChart, LegendList } from '../../components/dashboard/Analytics';

/* ── design tokens ──────────────────────────────────────── */
const COLORS = {
  primary: '#2563EB', success: '#16a34a', danger: '#dc2626',
  warning: '#d97706', info: '#0891b2', purple: '#7c3aed',
  muted: '#94a3b8',
};
const STATUS_COLORS = {
  COMPLETED: COLORS.success, IN_PROGRESS: COLORS.primary,
  PENDING: COLORS.muted, ASSIGNED: COLORS.info,
  DELAYED: COLORS.danger, SUBMITTED: COLORS.purple,
  REWORK_REQUIRED: COLORS.warning, CANCELLED: '#e5e7eb',
};
const PROJECT_STATUS_COLORS = {
  ACTIVE: COLORS.primary, PLANNING: COLORS.info,
  COMPLETED: COLORS.success, ON_HOLD: COLORS.warning, CANCELLED: COLORS.muted,
};
const PRIORITY_COLORS = {
  CRITICAL: COLORS.danger, URGENT: '#f97316', HIGH: COLORS.warning,
  MEDIUM: COLORS.info, LOW: COLORS.muted,
};

const WORKLOAD_COLORS = { HIGH: COLORS.danger, MEDIUM: COLORS.warning, LOW: COLORS.success };

/* ── helpers ────────────────────────────────────────────── */
const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);

/* ── KPI card ───────────────────────────────────────────── */
const Kpi = ({ label, value, sub, icon: Icon, tone = 'primary' }) => {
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
          <p className="mt-1 text-3xl font-black text-foreground">{value ?? 0}</p>
          {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={22} /></div>
      </div>
    </Card>
  );
};

/* ── section header ─────────────────────────────────────── */
const SectionTitle = ({ icon: Icon, title, subtitle }) => (
  <div className="flex items-center gap-2">
    <div className="rounded-lg bg-primary/10 p-2 text-primary"><Icon size={16} /></div>
    <div>
      <h3 className="text-base font-bold text-foreground">{title}</h3>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  </div>
);

/* ── main ────────────────────────────────────────────────── */
const DepartmentReports = () => {
  const [state, setState] = useState({ loading: true, error: '', report: null, workload: [], managers: [] });

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const [reportRes, workloadRes, managersRes] = await Promise.all([
        departmentHeadApi.reports(),
        departmentHeadApi.workload(),
        departmentHeadApi.managersPerformance(),
      ]);
      setState({
        loading: false, error: '',
        report: reportRes.data,
        workload: workloadRes.data || [],
        managers: managersRes.data || [],
      });
    } catch (err) {
      setState(prev => ({ ...prev, loading: false, error: err.response?.data?.message || 'Failed to load reports' }));
    }
  };

  useEffect(() => { load(); }, []);

  /* export CSV */
  const downloadCsv = () => {
    const { report, workload } = state;
    const s = report?.summary || {};
    const rows = [
      ['Metric', 'Value'],
      ['Total Tasks', s.total_tasks],
      ['Completed Tasks', s.completed_tasks],
      ['Delayed Tasks', s.delayed_tasks],
      ['In Progress', s.in_progress_tasks],
      ['Pending Tasks', s.pending_tasks],
      ['Completion Rate (%)', s.completion_rate],
      ['Delay Rate (%)', s.delay_rate],
      ['Total Projects', s.total_projects],
      ['Active Projects', s.active_projects],
      ['Overdue Projects', s.overdue_projects],
      [''],
      ['Employee', 'Active Tasks', 'Workload Level'],
      ...workload.map(w => [w.name, w.active_tasks, w.workload_level]),
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'department-report.csv'; link.click();
    URL.revokeObjectURL(url);
  };

  if (state.loading) return <Loading message="Loading department reports..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;

  const s = state.report?.summary || {};
  const { workload, managers } = state;

  /* chart data */
  const taskStatusData = [
    { name: 'Completed', value: s.completed_tasks || 0, fill: STATUS_COLORS.COMPLETED },
    { name: 'In Progress', value: s.in_progress_tasks || 0, fill: STATUS_COLORS.IN_PROGRESS },
    { name: 'Delayed', value: s.delayed_tasks || 0, fill: STATUS_COLORS.DELAYED },
    { name: 'Pending', value: s.pending_tasks || 0, fill: STATUS_COLORS.PENDING },
    { name: 'Submitted', value: s.submitted_tasks || 0, fill: STATUS_COLORS.SUBMITTED },
  ].filter(d => d.value > 0);

  const projectStatusData = s.charts?.projects_by_status?.map(d => ({
    name: d.name, value: d.value, fill: PROJECT_STATUS_COLORS[d.name] || COLORS.muted,
  })) || [];

  const workloadData = workload.map(w => ({
    name: w.name.split(' ')[0],
    active: w.active_tasks,
    completed: w.completed_tasks,
    level: w.workload_level,
  }));

  const managerData = managers.map(m => ({
    name: m.manager_name?.split(' ')[0] || `Mgr ${m.manager_id}`,
    total: m.total_tasks,
    completed: m.completed_tasks,
    delayed: m.delayed_tasks,
    rate: m.completion_rate,
  }));

  const completionGauge = [{ name: 'Rate', value: s.completion_rate || 0, fill: COLORS.success }];
  const delayGauge = [{ name: 'Rate', value: s.delay_rate || 0, fill: COLORS.danger }];

  /* workload distribution for pie */
  const wlDist = ['HIGH', 'MEDIUM', 'LOW'].map(l => ({
    name: l,
    value: workload.filter(w => w.workload_level === l).length,
    fill: WORKLOAD_COLORS[l],
  })).filter(d => d.value > 0);

  return (
    <div className="space-y-8">
      <PageHeader title="Department Reports" description="Productivity, workload distribution, manager performance, and trend analysis.">
        <div className="flex gap-2">
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
            <RefreshCw size={14} /> Refresh
          </button>
          <Button leftIcon={<Download size={16} />} onClick={downloadCsv}>Export CSV</Button>
        </div>
      </PageHeader>

      {/* ── Section 1: KPIs ─────────────────────────────────── */}
      <div>
        <SectionTitle icon={BarChart3} title="Department Overview" subtitle="Key performance indicators" />
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          <Kpi label="Total Tasks" value={s.total_tasks} icon={Target} />
          <Kpi label="Completed" value={s.completed_tasks} sub={`${s.completion_rate || 0}% rate`} icon={CheckCircle2} tone="success" />
          <Kpi label="Delayed" value={s.delayed_tasks} sub={`${s.delay_rate || 0}% rate`} icon={AlertTriangle} tone="danger" />
          <Kpi label="In Progress" value={s.in_progress_tasks} icon={Activity} tone="info" />
          <Kpi label="Active Projects" value={s.active_projects} sub={`${s.total_projects} total`} icon={FolderKanban} tone="primary" />
          <Kpi label="Total Employees" value={s.total_employees} icon={Users} tone="purple" />
        </div>
      </div>

      {/* ── Section 2: Completion vs Delay Gauges ───────────── */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle icon={TrendingUp} title="Task Completion Rate" subtitle="% of tasks completed" />
          <div className="mt-4 flex items-center gap-6">
            <div className="h-32 w-32 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" data={completionGauge} startAngle={90} endAngle={-270}>
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: '#f1f5f9' }} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1">
              <p className="text-4xl font-black text-success">{s.completion_rate || 0}%</p>
              <p className="text-sm text-muted-foreground">{s.completed_tasks || 0} of {s.total_tasks || 0} tasks done</p>
              <ProgressBar value={s.completion_rate || 0} className="mt-3" />
            </div>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={Clock} title="Delay Rate" subtitle="% of tasks delayed" />
          <div className="mt-4 flex items-center gap-6">
            <div className="h-32 w-32 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" data={delayGauge} startAngle={90} endAngle={-270}>
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: '#f1f5f9' }} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1">
              <p className="text-4xl font-black text-danger">{s.delay_rate || 0}%</p>
              <p className="text-sm text-muted-foreground">{s.delayed_tasks || 0} tasks delayed</p>
              <ProgressBar value={s.delay_rate || 0} color="danger" className="mt-3" />
            </div>
          </div>
        </Card>
      </div>

      {/* ── Section 3: Task Distribution Charts ─────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle icon={BarChart3} title="Task Status Distribution" subtitle="Breakdown by current status" />
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={taskStatusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {taskStatusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />

              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={FolderKanban} title="Project Status Distribution" subtitle="Active vs completed vs planning" />
          <div className="mt-5 h-64">
            {projectStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={projectStatusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {projectStatusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />

                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No project data</div>
            )}
          </div>
        </Card>
      </div>

      {/* ── Section 4: Employee Workload ─────────────────────── */}
      <Card>
        <SectionTitle icon={Users} title="Employee Workload" subtitle="Active vs completed tasks per team member" />
        {workloadData.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No workload data available.</p>
        ) : (
          <>
            <div className="mt-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadData} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} />

                  <Bar dataKey="active" name="Active Tasks" fill={COLORS.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill={COLORS.success} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* workload table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-4">Employee</th>
                    <th className="py-2 pr-4">Active</th>
                    <th className="py-2 pr-4">Completed</th>
                    <th className="py-2 pr-4">Level</th>
                    <th className="py-2">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {workload.map(w => {
                    const rate = pct(w.completed_tasks, (w.active_tasks + w.completed_tasks));
                    return (
                      <tr key={w.user_id} className="hover:bg-muted/30">
                        <td className="py-2 pr-4 font-semibold">{w.name}</td>
                        <td className="py-2 pr-4 font-bold">{w.active_tasks}</td>
                        <td className="py-2 pr-4 font-bold text-success">{w.completed_tasks}</td>
                        <td className="py-2 pr-4">
                          <Badge variant={{ HIGH: 'danger', MEDIUM: 'warning', LOW: 'success' }[w.workload_level] || 'neutral'}>
                            {w.workload_level}
                          </Badge>
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-2 min-w-24">
                            <ProgressBar value={rate} className="flex-1" />
                            <span className="text-xs font-bold">{rate}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {/* ── Section 5: Workload Distribution Pie ────────────── */}
      {wlDist.length > 0 && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <SectionTitle icon={Activity} title="Workload Distribution" subtitle="Team capacity segmentation" />
            <div className="mt-5 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={wlDist} cx="50%" cy="50%" innerRadius={50} outerRadius={85} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {wlDist.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />

                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* workload legend stats */}
          <Card className="flex flex-col justify-center gap-4">
            <SectionTitle icon={Target} title="Capacity Summary" subtitle="Based on active task count" />
            <div className="space-y-3">
              {['HIGH', 'MEDIUM', 'LOW'].map(l => {
                const count = workload.filter(w => w.workload_level === l).length;
                const pct = workload.length ? Math.round((count / workload.length) * 100) : 0;
                return (
                  <div key={l}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold" style={{ color: WORKLOAD_COLORS[l] }}>{l} Load</span>
                      <span className="font-bold">{count} employees ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: WORKLOAD_COLORS[l] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ── Section 6: Manager Performance ──────────────────── */}
      {managerData.length > 0 && (
        <Card>
          <SectionTitle icon={FolderKanban} title="Manager Performance" subtitle="Completion rate and delayed tasks per project manager" />
          <div className="mt-5 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={managerData} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />

                <Bar dataKey="total" name="Total Tasks" fill={COLORS.info} radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill={COLORS.success} radius={[4, 4, 0, 0]} />
                <Bar dataKey="delayed" name="Delayed" fill={COLORS.danger} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {managers.map(m => (
              <div key={m.manager_id} className="rounded-xl border border-border bg-muted/20 p-4">
                <p className="font-bold text-foreground">{m.manager_name}</p>
                <div className="mt-2 grid grid-cols-3 gap-1 text-center text-xs">
                  <div><p className="font-black text-foreground">{m.total_tasks}</p><p className="text-muted-foreground">Total</p></div>
                  <div><p className="font-black text-success">{m.completed_tasks}</p><p className="text-muted-foreground">Done</p></div>
                  <div><p className="font-black text-danger">{m.delayed_tasks}</p><p className="text-muted-foreground">Delayed</p></div>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs"><span>Completion</span><span className="font-bold">{m.completion_rate}%</span></div>
                  <ProgressBar value={m.completion_rate} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Section 7: Attention Items ───────────────────────── */}
      {(state.report?.summary?.high_priority_work > 0 || state.report?.summary?.overdue_projects > 0) && (
        <Card className="border-warning/40 bg-warning/5">
          <SectionTitle icon={AlertTriangle} title="Attention Required" subtitle="High-priority and overdue items" />
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {state.report?.summary?.high_priority_work > 0 && (
              <div className="flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3">
                <AlertTriangle size={18} className="text-warning shrink-0" />
                <div>
                  <p className="text-sm font-bold text-foreground">{state.report.summary.high_priority_work} high-priority tasks active</p>
                  <p className="text-xs text-muted-foreground">Requires immediate team attention</p>
                </div>
              </div>
            )}
            {state.report?.summary?.overdue_projects > 0 && (
              <div className="flex items-center gap-3 rounded-lg border border-danger/30 bg-danger/10 p-3">
                <Clock size={18} className="text-danger shrink-0" />
                <div>
                  <p className="text-sm font-bold text-foreground">{state.report.summary.overdue_projects} projects past deadline</p>
                  <p className="text-xs text-muted-foreground">Review project timelines urgently</p>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default DepartmentReports;
