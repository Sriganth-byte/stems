import { useEffect, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, CheckCircle2, FolderKanban, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { managerApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import Badge from '../../components/common/Badge';
import { ChartShell, ChartTooltip, EmptyChart, LegendList, getChartColor, formatChartLabel } from '../../components/dashboard/Analytics';

const Kpi = ({ label, value, icon: Icon, tone = 'primary' }) => (
  <Card>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="mt-2 text-3xl font-black text-foreground">{value ?? 0}</p>
      </div>
      <div className={`rounded-lg p-3 ${tone === 'danger' ? 'bg-danger/10 text-danger' : tone === 'success' ? 'bg-success/10 text-success' : tone === 'info' ? 'bg-info/10 text-info' : 'bg-primary/10 text-primary'}`}>
        <Icon size={22} />
      </div>
    </div>
  </Card>
);

const ManagerReports = () => {
  const [state, setState] = useState({ loading: true, error: '', report: null });

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await managerApi.reports();
      setState({ loading: false, error: '', report: res.data });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load manager reports', report: null });
    }
  };

  useEffect(() => { load(); }, []);

  if (state.loading) return <Loading message="Loading manager reports..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;

  const summary = state.report?.summary || {};
  const spread = state.report?.spread || {};
  const workload = state.report?.workload || [];
  const completion = summary.total_tasks ? Math.round((summary.completed_tasks / summary.total_tasks) * 100) : 0;
  const statusSpread = (spread.task_status || []).map((item, index) => ({
    ...item,
    name: formatChartLabel(item.name),
    fill: getChartColor(item.name, index),
  }));
  const assigneeSpread = (spread.task_assignee || []).map((item, index) => ({
    ...item,
    fill: getChartColor(item.name, index),
  }));

  return (
    <div className="space-y-8">
      <PageHeader title="Manager Reports" description="Project health, task spread, workload balance, and review throughput." />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-5">
        <Kpi label="Projects" value={summary.total_projects} icon={FolderKanban} />
        <Kpi label="Tasks" value={summary.total_tasks} icon={BarChart3} tone="info" />
        <Kpi label="Completed" value={summary.completed_tasks} icon={CheckCircle2} tone="success" />
        <Kpi label="Overdue" value={summary.overdue_tasks} icon={AlertTriangle} tone="danger" />
        <Kpi label="Team Members" value={summary.team_members_involved} icon={Users} />
      </div>

      <Card>
        <div className="mb-2 flex justify-between text-sm font-semibold">
          <span>Delivery completion</span>
          <span>{completion}%</span>
        </div>
        <ProgressBar value={completion} />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartShell title="Task Status Spread" subtitle="Open, submitted, delayed, and completed work" height={320}>
          {statusSpread.length ? (
            <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusSpread} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={2} labelLine={false}>
                    {statusSpread.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <LegendList data={statusSpread} />
            </div>
          ) : <EmptyChart />}
        </ChartShell>
        <ChartShell title="Work Assigned by Employee" subtitle="Task ownership spread across the team" height={320}>
          {assigneeSpread.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={assigneeSpread} margin={{ top: 8, right: 14, left: -14, bottom: 8 }} barCategoryGap="35%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={34} />
                <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Assigned Tasks" radius={[5, 5, 0, 0]} maxBarSize={42}>
                  {assigneeSpread.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </ChartShell>
      </div>

      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Activity size={18} className="text-primary" />
          <h3 className="text-base font-bold">Team Capacity</h3>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {workload.map(member => (
            <div key={member.user_id} className="rounded-lg border border-border bg-muted/20 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-bold">{member.name}</p>
                <Badge variant={member.active_tasks > 8 ? 'danger' : member.active_tasks >= 4 ? 'warning' : 'success'}>
                  {member.active_tasks > 8 ? 'HIGH' : member.active_tasks >= 4 ? 'MEDIUM' : 'LOW'}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div><p className="text-lg font-black">{member.active_tasks}</p><p className="text-muted-foreground">Active</p></div>
                <div><p className="text-lg font-black text-danger">{member.overdue_tasks}</p><p className="text-muted-foreground">Overdue</p></div>
                <div><p className="text-lg font-black text-info">{member.estimated_hours}</p><p className="text-muted-foreground">Hours</p></div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default ManagerReports;
