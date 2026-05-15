import React, { useState, useEffect } from 'react';
import adminApi from '../../api/adminApi';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import { 
  Users, Building, FolderKanban, ListTodo, TrendingUp,
  AlertCircle, CheckCircle2, Clock, Activity
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Cell, PieChart, Pie
} from 'recharts';
import AiQuickActions from '../../components/ai/AiQuickActions';
import { ChartShell, ChartTooltip, EmptyChart, LegendList, getChartColor, formatChartLabel } from '../../components/dashboard/Analytics';

const AdminDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [roleDist, setRoleDist] = useState([]);
  const [taskDist, setTaskDist] = useState([]);
  const [deptPerf, setDeptPerf] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [s, r, t, d, a] = await Promise.all([
          adminApi.getDashboardSummary(),
          adminApi.getRoleDistribution(),
          adminApi.getTaskStatusDistribution(),
          adminApi.getDepartmentPerformance(),
          adminApi.getRecentActivity(10),
        ]);
        setSummary(s.data);
        setRoleDist(r.data || []);
        setTaskDist(t.data || []);
        setDeptPerf(d.data || []);
        setActivity(a.data || []);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 w-1/3 bg-muted animate-pulse rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-xl"></div>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-80 bg-muted animate-pulse rounded-xl"></div>
          <div className="h-80 bg-muted animate-pulse rounded-xl"></div>
        </div>
      </div>
    );
  }

  const kpiCards = [
    { title: 'Total Users', value: summary?.total_users ?? 0, trend: '+12.5%', icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Active Projects', value: summary?.active_projects ?? 0, trend: '-2.1%', icon: FolderKanban, color: 'text-amber-600', bg: 'bg-amber-50' },
    { title: 'Completed Tasks', value: summary?.completed_tasks ?? 0, trend: '+8.9%', icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Total Departments', value: summary?.total_departments ?? 0, trend: '+1', icon: Building, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  const taskChart = taskDist.map((item, index) => ({
    ...item,
    name: formatChartLabel(item.status),
    fill: getChartColor(item.status, index),
  }));
  const roleChart = roleDist.map((item, index) => ({
    ...item,
    name: formatChartLabel(item.role),
    value: item.count,
    fill: getChartColor(item.role, index),
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <PageHeader
        title={`Welcome back, Admin!`}
        description="Here is your system overview for today."
      >
        <AiQuickActions type="dashboard" />
      </PageHeader>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((item) => (
          <Card key={item.title} className="hover:shadow-md transition-shadow cursor-default">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{item.title}</p>
              <div className={`p-2 rounded-xl ${item.bg} ${item.color}`}>
                <item.icon size={20} />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-bold text-foreground">{item.value.toLocaleString()}</h3>
              <div className="flex items-center mt-2">
                <span className="flex items-center text-xs font-bold px-1.5 py-0.5 rounded bg-success/10 text-success mr-2">
                  <TrendingUp size={12} className="mr-1" /> {item.trend}
                </span>
                <span className="text-xs text-muted-foreground font-medium text-nowrap">vs last month</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Task Status Bar Chart */}
        <ChartShell title="Task Status Distribution" subtitle="Workflow spread across the full system" height={320} className="lg:col-span-2">
          <div className="h-80 w-full">
            {taskChart.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskChart} margin={{ top: 10, right: 18, left: -12, bottom: 8 }} barCategoryGap="28%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} allowDecimals={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                  <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                  <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]} maxBarSize={42}>
                    {taskChart.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </div>
        </ChartShell>

        {/* Role Distribution Pie Chart */}
        <ChartShell title="System Roles" subtitle="Accounts by access level" height={320}>
          {roleChart.length ? (
            <div className="grid h-full grid-rows-[1fr_auto] gap-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={roleChart} cx="50%" cy="50%" innerRadius={62} outerRadius={92} paddingAngle={4} dataKey="value" nameKey="name">
                    {roleChart.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <LegendList data={roleChart} />
            </div>
          ) : <EmptyChart />}
        </ChartShell>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Department Performance */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Building size={20} className="text-primary" />
              Department Productivity
            </h3>
          </div>
          <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {deptPerf.map((dept) => (
              <div key={dept.department_id} className="group">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{dept.department_name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{dept.total_employees} members</span>
                  </div>
                  <span className="text-sm font-bold">{dept.productivity_score}%</span>
                </div>
                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${
                      dept.productivity_score >= 80 ? 'bg-green-500' : 
                      dept.productivity_score >= 50 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${dept.productivity_score}%` }}
                  ></div>
                </div>
                <div className="flex gap-4 mt-2">
                   <div className="flex items-center text-[10px] text-muted-foreground font-medium">
                      <Clock size={10} className="mr-1" /> {dept.delayed_tasks} Delayed
                   </div>
                   <div className="flex items-center text-[10px] text-muted-foreground font-medium">
                      <FolderKanban size={10} className="mr-1" /> {dept.total_projects} Projects
                   </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Activity (Audit Logs) */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Activity size={20} className="text-primary" />
              Recent Activity
            </h3>
            <button className="text-xs font-bold text-primary hover:underline">View All Logs</button>
          </div>
          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {activity.map((log, idx) => (
              <div key={log.id} className="flex gap-4 p-3 rounded-xl hover:bg-muted/50 transition-colors border border-transparent hover:border-border">
                <div className={`mt-1 h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                  log.action.includes('CREATE') ? 'bg-green-100 text-green-600' :
                  log.action.includes('UPDATE') ? 'bg-blue-100 text-blue-600' :
                  log.action.includes('DELETE') ? 'bg-red-100 text-red-600' :
                  'bg-slate-100 text-slate-600'
                }`}>
                  <Activity size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {log.action.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    By <span className="font-semibold text-foreground">{log.actor_name}</span> on {log.entity_type} #{log.entity_id}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1 flex items-center">
                    <Clock size={10} className="mr-1" />
                    {new Date(log.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {activity.length === 0 && (
              <div className="text-center py-10 text-muted-foreground">
                <AlertCircle size={40} className="mx-auto mb-2 opacity-20" />
                <p>No recent activity found</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
