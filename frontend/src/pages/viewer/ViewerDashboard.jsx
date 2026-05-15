import { useEffect, useMemo, useState } from 'react';
import { FolderKanban, ListTodo } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { viewerApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import { ChartShell, ChartTooltip, EmptyChart, LegendList, getChartColor, formatChartLabel } from '../../components/dashboard/Analytics';

const ViewerDashboard = () => {
  const [state, setState] = useState({ loading: true, error: '', projects: [], tasks: [] });
  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const [projects, tasks] = await Promise.all([viewerApi.projects(), viewerApi.tasks()]);
      setState({ loading: false, error: '', projects: projects.data || [], tasks: tasks.data || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load viewer dashboard', projects: [], tasks: [] });
    }
  };
  useEffect(() => { load(); }, []);
  const projectStatus = useMemo(() => {
    const counts = state.projects.reduce((acc, item) => {
      const status = item.status || item.project?.status || 'UNKNOWN';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value], index) => ({ name: formatChartLabel(name), value, fill: getChartColor(name, index) }));
  }, [state.projects]);
  const taskStatus = useMemo(() => {
    const counts = state.tasks.reduce((acc, item) => {
      const status = item.status || 'UNKNOWN';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value], index) => ({ name: formatChartLabel(name), value, fill: getChartColor(name, index) }));
  }, [state.tasks]);
  if (state.loading) return <Loading message="Loading viewer dashboard..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;
  return (
    <div className="space-y-6">
      <PageHeader title="Viewer Dashboard" description="Read-only system summaries." />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card><FolderKanban className="mb-3 text-primary" /><p className="text-xs font-bold uppercase text-muted-foreground">Visible Projects</p><p className="mt-2 text-3xl font-black">{state.projects.length}</p></Card>
        <Card><ListTodo className="mb-3 text-primary" /><p className="text-xs font-bold uppercase text-muted-foreground">Visible Tasks</p><p className="mt-2 text-3xl font-black">{state.tasks.length}</p></Card>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartShell title="Project Status" subtitle="Read-only project distribution" height={300}>
          {projectStatus.length ? (
            <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={projectStatus} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={2}>
                    {projectStatus.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <LegendList data={projectStatus} />
            </div>
          ) : <EmptyChart message="No project analytics yet" />}
        </ChartShell>
        <ChartShell title="Task Status" subtitle="Visible task distribution" height={300}>
          {taskStatus.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskStatus} margin={{ top: 8, right: 14, left: -14, bottom: 8 }} barCategoryGap="35%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={34} />
                <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Tasks" radius={[5, 5, 0, 0]} maxBarSize={42}>
                  {taskStatus.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart message="No task analytics yet" />}
        </ChartShell>
      </div>
    </div>
  );
};

export default ViewerDashboard;
