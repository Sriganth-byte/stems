import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, FolderKanban } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { clientPortalApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import { ChartShell, ChartTooltip, EmptyChart, LegendList, getChartColor, formatChartLabel } from '../../components/dashboard/Analytics';

const ClientDashboard = () => {
  const [state, setState] = useState({ loading: true, error: '', projects: [] });
  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await clientPortalApi.dashboard();
      setState({ loading: false, error: '', projects: res.data?.projects || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load client dashboard', projects: [] });
    }
  };
  useEffect(() => { load(); }, []);
  const statusChart = useMemo(() => {
    const counts = state.projects.reduce((acc, item) => {
      const status = item.project?.status || item.status || 'UNKNOWN';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts).map(([name, value], index) => ({
      name: formatChartLabel(name),
      value,
      fill: getChartColor(name, index),
    }));
  }, [state.projects]);
  if (state.loading) return <Loading message="Loading client dashboard..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;
  const completed = state.projects.filter(p => p.project?.status === 'COMPLETED').length;
  const active = state.projects.filter(p => ['ACTIVE', 'IN_PROGRESS'].includes(p.project?.status || p.status)).length;
  return (
    <div className="space-y-6">
      <PageHeader title="Client Dashboard" description="External project visibility and approvals." />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card><FolderKanban className="mb-3 text-primary" /><p className="text-xs font-bold uppercase text-muted-foreground">Assigned Projects</p><p className="mt-2 text-3xl font-black">{state.projects.length}</p></Card>
        <Card><CheckCircle2 className="mb-3 text-success" /><p className="text-xs font-bold uppercase text-muted-foreground">Completed</p><p className="mt-2 text-3xl font-black">{completed}</p></Card>
        <Card><Clock className="mb-3 text-info" /><p className="text-xs font-bold uppercase text-muted-foreground">Active</p><p className="mt-2 text-3xl font-black">{active}</p></Card>
      </div>
      <ChartShell title="Project Status" subtitle="Current state of projects visible to you" height={300}>
        {statusChart.length ? (
          <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusChart} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={2}>
                  {statusChart.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <LegendList data={statusChart} />
          </div>
        ) : <EmptyChart message="No project analytics yet" />}
      </ChartShell>
    </div>
  );
};

export default ClientDashboard;
