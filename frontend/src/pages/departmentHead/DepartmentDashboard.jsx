import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FolderKanban, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { departmentHeadApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import { ChartShell, ChartTooltip, EmptyChart, getChartColor } from '../../components/dashboard/Analytics';

const Kpi = ({ title, value, icon: Icon, tone = 'primary' }) => (
  <Card>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{title}</p>
        <p className="mt-2 text-3xl font-black text-foreground">{value ?? 0}</p>
      </div>
      <div className={`rounded-lg p-3 ${
        tone === 'success' ? 'bg-success/10 text-success' :
        tone === 'danger' ? 'bg-danger/10 text-danger' :
        tone === 'info' ? 'bg-info/10 text-info' :
        'bg-primary/10 text-primary'
      }`}>
        <Icon size={22} />
      </div>
    </div>
  </Card>
);

const DepartmentDashboard = () => {
  const [state, setState] = useState({ loading: true, error: '', data: null, workload: [], managers: [] });

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const [dashboard, workload, managers] = await Promise.all([
        departmentHeadApi.dashboard(),
        departmentHeadApi.workload(),
        departmentHeadApi.managersPerformance(),
      ]);
      setState({
        loading: false,
        error: '',
        data: dashboard.data,
        workload: workload.data || [],
        managers: managers.data || [],
      });
    } catch (error) {
      setState(prev => ({ ...prev, loading: false, error: error.response?.data?.message || 'Failed to load dashboard' }));
    }
  };

  useEffect(() => { load(); }, []);

  if (state.loading) return <Loading message="Loading department dashboard..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;

  const d = state.data || {};
  const chartData = [
    { name: 'Completed', value: d.completed_tasks || 0 },
    { name: 'In Progress', value: d.in_progress_tasks || 0 },
    { name: 'Delayed', value: d.delayed_tasks || 0 },
    { name: 'Pending', value: d.pending_tasks || 0 },
  ];
  const coloredChartData = chartData.map((item, index) => ({ ...item, fill: getChartColor(item.name, index) }));

  return (
    <div className="space-y-8">
      <PageHeader
        title={`${d.department?.name || 'Department'} Dashboard`}
        description="Department productivity, workload, and delivery risk overview."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Kpi title="Employees" value={d.total_employees} icon={Users} />
        <Kpi title="Active Projects" value={d.active_projects} icon={FolderKanban} tone="info" />
        <Kpi title="Completed Tasks" value={d.completed_tasks} icon={CheckCircle2} tone="success" />
        <Kpi title="Delayed Tasks" value={d.delayed_tasks} icon={AlertTriangle} tone="danger" />
      </div>

      <div className="grid grid-cols-1 gap-6">
        <ChartShell title="Task Distribution" subtitle="Department tasks by current delivery state" height={300}>
          <div className="h-72">
            {coloredChartData.some(item => item.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coloredChartData} margin={{ top: 8, right: 18, left: -14, bottom: 8 }} barCategoryGap="35%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                  <Bar dataKey="value" name="Tasks" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {coloredChartData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </div>
        </ChartShell>
      </div>
    </div>
  );
};

export default DepartmentDashboard;
