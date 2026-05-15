import React, { useState, useEffect } from 'react';
import adminApi from '../../api/adminApi';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Download, FileText, Filter, TrendingUp, Users, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { StatusBadge } from '../../components/common/Badge';
import AiQuickActions from '../../components/ai/AiQuickActions';
import { ChartShell, ChartTooltip, EmptyChart, getChartColor } from '../../components/dashboard/Analytics';

const Reports = () => {
  const [productivity, setProductivity] = useState(null);
  const [workload, setWorkload] = useState([]);
  const [delayedTasks, setDelayedTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [p, w, d] = await Promise.all([
          adminApi.getProductivityReport(),
          adminApi.getWorkloadReport(),
          adminApi.getDelayedTasksReport()
        ]);
        setProductivity(p.data);
        setWorkload(w.data);
        setDelayedTasks(d.data);
      } catch (error) {
        console.error("Error fetching reports:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading analytical reports...</div>;
  }

  const departmentChart = (productivity?.department_productivity || []).map((item, index) => ({
    ...item,
    fill: getChartColor(item.department_name, index),
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader 
        title="System Reports" 
        subtitle="Comprehensive analysis of productivity, workload distribution, and task delays"
      >
        <AiQuickActions type="reports" />
        <Button variant="outline" leftIcon={<Download size={18} />}>Export PDF</Button>
        <Button leftIcon={<FileText size={18} />}>Export CSV</Button>
      </PageHeader>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center gap-4">
             <div className="p-3 rounded-xl bg-blue-50 text-blue-600"><TrendingUp size={24} /></div>
             <div>
                <p className="text-2xl font-bold">{productivity?.overall?.completion_rate}%</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Completion Rate</p>
             </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
             <div className="p-3 rounded-xl bg-red-50 text-red-600"><AlertTriangle size={24} /></div>
             <div>
                <p className="text-2xl font-bold">{productivity?.overall?.delay_rate}%</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Delay Rate</p>
             </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
             <div className="p-3 rounded-xl bg-green-50 text-green-600"><CheckCircle2 size={24} /></div>
             <div>
                <p className="text-2xl font-bold">{productivity?.overall?.completed_tasks}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Total Completed</p>
             </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
             <div className="p-3 rounded-xl bg-amber-50 text-amber-600"><Clock size={24} /></div>
             <div>
                <p className="text-2xl font-bold">{delayedTasks.length}</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Tasks Overdue</p>
             </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Department Productivity Chart */}
        <ChartShell title="Department Performance" subtitle="Productivity score by department" height={320}>
           {departmentChart.length ? (
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={departmentChart} layout="vertical" margin={{ left: 40, right: 28 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
                    <XAxis type="number" hide domain={[0, 100]} />
                    <YAxis 
                       dataKey="department_name" 
                       type="category" 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontWeight: 600 }} 
                       width={120}
                    />
                    <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
                    <Bar dataKey="productivity_score" name="Productivity Score" radius={[0, 5, 5, 0]} barSize={20}>
                       {departmentChart.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                       ))}
                    </Bar>
                 </BarChart>
              </ResponsiveContainer>
           ) : <EmptyChart message="No department performance data" />}
        </ChartShell>

        {/* Workload Distribution */}
        <Card>
           <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Users size={20} className="text-primary" />
              Top Workload (Employees)
           </h3>
           <div className="space-y-4 max-h-[320px] overflow-y-auto pr-2 custom-scrollbar">
              {workload.slice(0, 8).map((emp, idx) => (
                 <div key={emp.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-muted/50 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                       {emp.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-sm font-bold truncate">{emp.name}</p>
                       <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{emp.department}</p>
                    </div>
                    <div className="text-right">
                       <p className="text-sm font-bold text-foreground">{emp.active_tasks} Tasks</p>
                       <div className="w-20 h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                          <div 
                             className={`h-full rounded-full ${emp.workload_score > 80 ? 'bg-danger' : emp.workload_score > 50 ? 'bg-warning' : 'bg-success'}`}
                             style={{ width: `${emp.workload_score}%` }}
                          ></div>
                       </div>
                    </div>
                 </div>
              ))}
           </div>
        </Card>
      </div>

      {/* Delayed Tasks Table */}
      <Card>
         <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <AlertTriangle size={20} className="text-danger" />
            Critical Overdue Tasks
         </h3>
         <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm text-left">
               <thead className="text-[10px] text-muted-foreground uppercase font-bold tracking-[0.1em] bg-muted/30 border-b border-border">
                  <tr>
                     <th className="px-6 py-4">Task</th>
                     <th className="px-6 py-4">Assigned To</th>
                     <th className="px-6 py-4">Deadline</th>
                     <th className="px-6 py-4">Delay</th>
                     <th className="px-6 py-4 text-right">Progress</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-border">
                  {delayedTasks.map(task => (
                     <tr key={task.id} className="hover:bg-red-50/30 transition-colors">
                        <td className="px-6 py-4 min-w-[200px]">
                           <p className="font-bold text-foreground">{task.title}</p>
                           <p className="text-[10px] text-muted-foreground truncate">{task.project_title}</p>
                        </td>
                        <td className="px-6 py-4 font-medium">{task.assigned_to_name}</td>
                        <td className="px-6 py-4 font-bold text-danger">{new Date(task.deadline).toLocaleDateString()}</td>
                        <td className="px-6 py-4 font-bold text-danger">+{task.days_overdue} Days</td>
                        <td className="px-6 py-4 text-right">
                           <div className="inline-flex flex-col items-end">
                              <span className="text-xs font-bold mb-1">{task.progress}%</span>
                              <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                                 <div className="h-full bg-danger rounded-full" style={{ width: `${task.progress}%` }}></div>
                              </div>
                           </div>
                        </td>
                     </tr>
                  ))}
                  {delayedTasks.length === 0 && (
                     <tr>
                        <td colSpan="5" className="px-6 py-12 text-center text-muted-foreground font-medium">No delayed tasks found. Good job!</td>
                     </tr>
                  )}
               </tbody>
            </table>
         </div>
      </Card>
    </div>
  );
};

export default Reports;
