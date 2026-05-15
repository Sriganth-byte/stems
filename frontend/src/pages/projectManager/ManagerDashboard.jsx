import { useEffect, useState } from 'react';
import { AlertTriangle, ClipboardCheck, FolderKanban, ListTodo } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { managerApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import AiQuickActions from '../../components/ai/AiQuickActions';
import { ChartShell, ChartTooltip, EmptyChart, LegendList, getChartColor, formatChartLabel } from '../../components/dashboard/Analytics';

const ManagerDashboard = () => {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const dashboard = await managerApi.dashboard();
      setState({ loading: false, error: '', data: dashboard.data });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load manager dashboard', data: null });
    }
  };

  useEffect(() => { load(); }, []);

  if (state.loading) return <Loading message="Loading manager dashboard..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;

  const d = state.data || {};
  const progress = d.total_tasks ? Math.round((d.completed_tasks / d.total_tasks) * 100) : 0;
  const taskStatus = (d.charts?.tasks_by_status || []).map((item, index) => ({
    ...item,
    name: formatChartLabel(item.name),
    fill: getChartColor(item.name, index),
  }));
  const assigneeSpread = d.charts?.tasks_by_assignee || [];

  return (
    <div className="space-y-8">
      <PageHeader title="Manager Dashboard" description="Assigned projects, review queue, and team risk signals.">
        <AiQuickActions type="dashboard" />
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {[
          ['Projects', d.total_projects, FolderKanban],
          ['Active Tasks', d.total_tasks, ListTodo],
          ['Pending Reviews', d.review_queue_count, ClipboardCheck],
          ['Delayed Tasks', d.delayed_tasks, AlertTriangle],
        ].map(([label, value, Icon]) => (
          <Card key={label} className="shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
                <p className="mt-2 text-3xl font-black text-foreground">{value || 0}</p>
              </div>
              <div className="rounded-lg bg-primary/10 p-3 text-primary">
                <Icon size={22} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="shadow-sm">
          <h3 className="mb-2 text-base font-black text-foreground">Delivery Progress</h3>
          <p className="mb-5 text-xs font-medium text-muted-foreground">Completed work against total assigned tasks</p>
          <div className="mb-2 flex justify-between text-sm font-semibold">
            <span>{d.completed_tasks || 0} of {d.total_tasks || 0} tasks completed</span>
            <span>{progress}%</span>
          </div>
          <ProgressBar value={progress} />
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-success/10 p-3">
              <p className="text-xs font-bold uppercase text-success">Completed</p>
              <p className="mt-1 text-2xl font-black text-success">{d.completed_tasks || 0}</p>
            </div>
            <div className="rounded-lg bg-warning/10 p-3">
              <p className="text-xs font-bold uppercase text-warning">In Flight</p>
              <p className="mt-1 text-2xl font-black text-warning">{Math.max((d.total_tasks || 0) - (d.completed_tasks || 0), 0)}</p>
            </div>
          </div>
        </Card>

        <ChartShell title="Task Status Spread" subtitle="Task volume by workflow state" height={260}>
          {taskStatus.length ? (
            <div className="grid h-full grid-cols-[1.1fr_0.9fr] items-center gap-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={taskStatus} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={4}>
                    {taskStatus.map((item, index) => <Cell key={index} fill={item.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <LegendList data={taskStatus} />
            </div>
          ) : <EmptyChart />}
        </ChartShell>

        <ChartShell title="Assignment Spread" subtitle="Assigned task load by team member" height={260}>
          {assigneeSpread.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={assigneeSpread} margin={{ top: 8, right: 14, left: -16, bottom: 8 }} barCategoryGap="32%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Tasks" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </ChartShell>
      </div>
    </div>
  );
};

export default ManagerDashboard;
