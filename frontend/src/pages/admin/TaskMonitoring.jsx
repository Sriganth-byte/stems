import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Eye, KanbanSquare, ListTodo, Loader2, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import adminApi from '../../api/adminApi';
import Button from '../../components/common/Button';
import Drawer from '../../components/common/Drawer';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import { Input, Select } from '../../components/common/FormElements';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { toast } from '../../components/common/Toast';
import AiQuickActions from '../../components/ai/AiQuickActions';
import { ChartShell, ChartTooltip, EmptyChart, getChartColor } from '../../components/dashboard/Analytics';

const STATUS = ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REWORK_REQUIRED', 'COMPLETED', 'DELAYED', 'CANCELLED'];
const PRIORITY = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== null && v !== undefined));
const dateText = (v) => (v ? new Date(v).toLocaleDateString() : '-');

const RiskBadge = ({ value }) => {
  const colors = { COMPLETED: 'bg-emerald-50 text-emerald-700', LOW: 'bg-teal-50 text-teal-700', MEDIUM: 'bg-amber-50 text-amber-700', HIGH: 'bg-orange-50 text-orange-700', CRITICAL: 'bg-rose-50 text-rose-700', BLOCKED: 'bg-slate-900 text-white' };
  return <span className={`rounded-full px-2 py-1 text-xs font-bold ${colors[value] || 'bg-muted'}`}>{value}</span>;
};
const Workload = ({ value }) => <span className={`rounded-full px-2 py-1 text-xs font-bold ${value === 'HIGH' ? 'bg-rose-50 text-rose-700' : value === 'MEDIUM' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{value || '-'}</span>;
const Stat = ({ label, value }) => <div className="rounded-lg border border-border bg-card p-4 shadow-sm"><p className="text-xs font-bold uppercase text-muted-foreground">{label}</p><p className="mt-3 text-2xl font-bold">{value ?? '-'}</p></div>;
const Chart = ({ title, data }) => {
  const rows = (data || []).map((item, index) => ({ ...item, fill: getChartColor(item.name, index) }));
  return (
    <ChartShell title={title} height={190}>
      {rows.length ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 10, left: -18, bottom: 4 }} barCategoryGap="35%">
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} width={30} allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
            <Bar dataKey="value" name="Tasks" radius={[5, 5, 0, 0]} maxBarSize={34}>
              {rows.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : <EmptyChart />}
    </ChartShell>
  );
};

const TaskMonitoring = () => {
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('table');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', project_id: '', department_id: '', assigned_to: '' });
  const [sort, setSort] = useState({ sort_by: 'created_at', order: 'desc' });
  const [selected, setSelected] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState('Overview');
  const [confirm, setConfirm] = useState(null);
  const [formValue, setFormValue] = useState('');
  const [saving, setSaving] = useState(false);

  const projectOptions = useMemo(() => projects.map(p => ({ label: p.title, value: p.id })), [projects]);
  const userOptions = useMemo(() => users.map(u => ({ label: u.name, value: u.id })), [users]);

  const fetchLookups = async () => {
    const [projectRes, userRes, deptRes] = await Promise.all([adminApi.getAdminProjects({ limit: 100 }), adminApi.getUsers({ limit: 100 }), adminApi.getDepartments({ limit: 100 })]);
    setProjects(projectRes.data || []); setUsers(userRes.data || []); setDepartments(deptRes.data || []);
  };
  const fetchSummary = async () => { const res = await adminApi.getTaskSummary(); setSummary(res.data); };
  const fetchTasks = async () => {
    setLoading(true); setError('');
    try {
      const res = await adminApi.getAdminTasks({ page: pagination.page, limit: pagination.limit, ...clean(filters), ...sort });
      setTasks(res.data || []); setPagination(prev => ({ ...prev, total: res.pagination?.total || 0, pages: res.pagination?.pages || 1 }));
    } catch (err) { setError(err.response?.data?.message || 'Failed to load tasks'); } finally { setLoading(false); }
  };
  useEffect(() => { fetchLookups(); fetchSummary(); }, []);
  useEffect(() => { fetchTasks(); }, [pagination.page, pagination.limit, filters, sort]);

  const setFilter = (k, v) => { setFilters(prev => ({ ...prev, [k]: v })); setPagination(prev => ({ ...prev, page: 1 })); };
  const clearFilters = () => {
    setFilters({ search: '', status: '', priority: '', project_id: '', department_id: '', assigned_to: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  const refresh = () => { fetchTasks(); fetchSummary(); };
  const doSort = (key) => setSort(prev => ({ sort_by: key, order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc' }));
  const SortIcon = ({ column }) => sort.sort_by === column ? (sort.order === 'asc' ? <ChevronUp size={14}/> : <ChevronDown size={14}/>) : <ChevronDown size={14} className="text-muted-foreground/50"/>;

  const openDetails = async (task, nextTab = 'Overview') => {
    setDrawerOpen(true); setSelected(null); setTab(nextTab);
    try { const res = await adminApi.getTaskDetails(task.id); setSelected(res.data); } catch { toast.error('Failed to load task'); }
  };
  const openConfirm = (kind, task) => {
    setSelected(task);
    const defaults = { status: task.status, priority: task.priority, assignee: task.assigned_to || '', progress: task.progress || 0, deadline: task.deadline || '', delete: '' };
    setFormValue(defaults[kind] ?? '');
    setConfirm(kind);
  };
  const runConfirm = async () => {
    setSaving(true);
    try {
      if (confirm === 'status') await adminApi.updateAdminTaskStatus(selected.id, { status: formValue, reason: 'Admin control center update' });
      if (confirm === 'priority') await adminApi.updateTaskPriority(selected.id, { priority: formValue });
      if (confirm === 'assignee') await adminApi.updateTaskAssignee(selected.id, { assigned_to: Number(formValue) });
      if (confirm === 'progress') await adminApi.updateTaskProgress(selected.id, { progress: Number(formValue) });
      if (confirm === 'deadline') await adminApi.updateTaskDeadline(selected.id, { deadline: formValue });
      if (confirm === 'delete') await adminApi.deleteTask(selected.id, { force: false });
      toast.success('Task updated'); setConfirm(null); refresh();
    } catch (err) { toast.error(err.response?.data?.message || 'Action failed'); } finally { setSaving(false); }
  };
  const exportCsv = async () => {
    const response = await adminApi.exportTasks(clean(filters));
    const url = URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
    const link = document.createElement('a'); link.href = url; link.download = 'tasks.csv'; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  };

  const cards = ['total_tasks','assigned_tasks','pending_tasks','in_progress_tasks','blocked_tasks','submitted_tasks','completed_tasks','urgent_tasks','high_priority_tasks','due_soon_tasks','overdue_tasks','average_progress','total_estimated_hours'];

  return <div className="space-y-5">
    <PageHeader title="Task Control Center" subtitle="Govern assignments, workload, risk, deadlines, progress, and delivery flow">
      <div className="flex gap-2"><AiQuickActions type="search" /><Button variant="outline" leftIcon={<KanbanSquare size={16}/>} onClick={() => setView(view === 'table' ? 'board' : 'table')}>{view === 'table' ? 'Board' : 'Table'}</Button><Button leftIcon={<Download size={16}/>} onClick={exportCsv}>Export CSV</Button></div>
    </PageHeader>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 xl:grid-cols-7">{cards.map(k => <Stat key={k} label={k.replaceAll('_',' ')} value={summary?.[k]} />)}</div>
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-6"><Chart title="Tasks by Status" data={summary?.charts?.tasks_by_status}/><Chart title="Tasks by Priority" data={summary?.charts?.tasks_by_priority}/><Chart title="Tasks by Project" data={summary?.charts?.tasks_by_project}/><Chart title="Progress Distribution" data={summary?.charts?.task_progress_distribution}/><Chart title="Blocked by Project" data={summary?.charts?.blocked_tasks_by_project}/><Chart title="Hours by Employee" data={summary?.charts?.estimated_hours_by_employee}/></div>
    <div className="rounded-lg border border-border bg-card shadow-sm">
      <div className="border-b border-border p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.5fr_repeat(5,1fr)]">
          <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" placeholder="Search task, project, assignee, status" value={filters.search} onChange={e=>setFilter('search', e.target.value)}/></div>
          <Select placeholder="Status" options={STATUS.map(v=>({label:v,value:v}))} value={filters.status} onChange={e=>setFilter('status', e.target.value)}/>
          <Select placeholder="Priority" options={PRIORITY.map(v=>({label:v,value:v}))} value={filters.priority} onChange={e=>setFilter('priority', e.target.value)}/>
          <Select placeholder="Project" options={projectOptions} value={filters.project_id} onChange={e=>setFilter('project_id', e.target.value)}/>
          <Select placeholder="Assignee" options={userOptions} value={filters.assigned_to} onChange={e=>setFilter('assigned_to', e.target.value)}/>
          <Select placeholder="Department" options={departments.map(d=>({label:d.name,value:d.id}))} value={filters.department_id} onChange={e=>setFilter('department_id', e.target.value)}/>
        </div>
        <Button className="mt-3" variant="ghost" size="sm" leftIcon={<X size={14}/>} onClick={clearFilters}>Clear filters</Button>
      </div>
      {error ? <div className="p-6"><ErrorState description={error} onRetry={fetchTasks}/></div> : view === 'board' ? <Board tasks={tasks} openDetails={openDetails}/> : <Table tasks={tasks} loading={loading} doSort={doSort} SortIcon={SortIcon} openDetails={openDetails} openConfirm={openConfirm}/>}
      <Pager pagination={pagination} setPagination={setPagination} count={tasks.length}/>
    </div>
    <Drawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} title="Task Control Details" size="xl">{selected ? <Details task={selected} tab={tab} setTab={setTab} openConfirm={openConfirm}/> : <div className="py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin"/>Loading details</div>}</Drawer>
    <Modal isOpen={!!confirm} onClose={() => setConfirm(null)} title="Confirm Task Action" footer={<><Button variant="outline" onClick={()=>setConfirm(null)}>Cancel</Button><Button variant={confirm==='delete'?'danger':'primary'} isLoading={saving} onClick={runConfirm}>Confirm</Button></>}>
      <div className="space-y-4"><p className="text-sm text-muted-foreground">{confirm === 'delete' ? 'Submitted tasks and unsafe active workflow tasks are protected from deletion.' : 'This update will be audit logged.'}</p>{confirm==='status'&&<Select options={STATUS.map(v=>({label:v,value:v}))} value={formValue} onChange={e=>setFormValue(e.target.value)}/>} {confirm==='priority'&&<Select options={PRIORITY.map(v=>({label:v,value:v}))} value={formValue} onChange={e=>setFormValue(e.target.value)}/>} {confirm==='assignee'&&<Select options={userOptions} value={formValue} onChange={e=>setFormValue(e.target.value)}/>} {confirm==='progress'&&<Input type="number" value={formValue} onChange={e=>setFormValue(e.target.value)}/>} {confirm==='deadline'&&<Input type="date" value={formValue} onChange={e=>setFormValue(e.target.value)}/>}</div>
    </Modal>
  </div>;
};

const Table = ({ tasks, loading, doSort, SortIcon, openDetails, openConfirm }) => <div className="overflow-x-auto"><table className="w-full min-w-[1180px] text-left text-sm"><thead className="bg-muted/60 text-xs font-bold uppercase text-muted-foreground"><tr>{[['title','Task'],['project_title','Project'],['assigned_to_name','Assigned To'],['status','Status'],['priority','Priority'],['progress','Progress'],['estimated_hours','Hours'],['deadline','Deadline'],['risk_level','Risk']].map(([k,l])=><th key={k} className="px-4 py-3"><button className="inline-flex items-center gap-1 font-bold" onClick={()=>doSort(k)}>{l}<SortIcon column={k}/></button></th>)}<th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-border">{loading&&<tr><td colSpan="10" className="py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin"/>Loading tasks</td></tr>}{!loading&&!tasks.length&&<tr><td colSpan="10" className="p-6"><EmptyState title="No tasks found"/></td></tr>}{!loading&&tasks.map(t=><tr key={t.id} className="hover:bg-muted/30"><td className="px-4 py-4"><p className="font-bold">{t.title}</p><p className="text-xs text-muted-foreground">{t.description||'-'}</p></td><td className="px-4 py-4">{t.project_title||'-'}</td><td className="px-4 py-4">{t.assigned_to_name||'-'}<div className="mt-1"><Workload value={t.workload?.workload_level}/></div></td><td className="px-4 py-4"><StatusBadge status={t.status}/></td><td className="px-4 py-4"><PriorityBadge priority={t.priority}/></td><td className="px-4 py-4"><Progress value={t.progress}/></td><td className="px-4 py-4">{t.estimated_hours||'-'}</td><td className="px-4 py-4"><Deadline task={t}/></td><td className="px-4 py-4"><RiskBadge value={t.risk_level}/></td><td className="px-4 py-4"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>openDetails(t)}><Eye size={15}/></Button><Button variant="ghost" size="icon" className="h-8 w-8" onClick={()=>openConfirm('status',t)}><SlidersHorizontal size={15}/></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-danger" onClick={()=>openConfirm('delete',t)}><Trash2 size={15}/></Button></div></td></tr>)}</tbody></table></div>;
const Board = ({ tasks, openDetails }) => <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-3 xl:grid-cols-6">{['ASSIGNED','PENDING','IN_PROGRESS','DELAYED','SUBMITTED','COMPLETED'].map(status=><div key={status} className="rounded-lg border border-border bg-muted/30 p-3"><h3 className="mb-3 text-xs font-bold uppercase text-muted-foreground">{status}</h3><div className="space-y-2">{tasks.filter(t=>t.status===status).map(t=><button key={t.id} onClick={()=>openDetails(t)} className="w-full rounded-lg border border-border bg-card p-3 text-left shadow-sm"><p className="text-sm font-bold">{t.title}</p><p className="text-xs text-muted-foreground">{t.project_title}</p><div className="mt-2 flex justify-between"><PriorityBadge priority={t.priority}/><RiskBadge value={t.risk_level}/></div></button>)}</div></div>)}</div>;
const Deadline = ({ task }) => task.timeline?.completed_late ? <span className="font-bold text-rose-700">Completed late</span> : task.timeline?.completed_on_time ? <span className="font-bold text-emerald-700">Completed on time</span> : task.timeline?.is_overdue ? <span className="font-bold text-rose-700">Overdue</span> : task.timeline?.days_left === 0 ? <span className="font-bold text-amber-700">Due today</span> : <span>{task.timeline?.days_left ?? '-'} days</span>;
const Progress = ({ value }) => <div className="w-28"><div className="mb-1 text-xs font-bold">{value||0}%</div><div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${value||0}%`}}/></div></div>;
const Pager = ({ pagination, setPagination, count }) => <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Showing {count} of {pagination.total} tasks</p><div className="flex items-center gap-2"><Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page<=1} onClick={()=>setPagination(p=>({...p,page:p.page-1}))}><ChevronLeft size={16}/></Button><span className="text-sm font-semibold">Page {pagination.page} of {pagination.pages}</span><Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page>=pagination.pages} onClick={()=>setPagination(p=>({...p,page:p.page+1}))}><ChevronRight size={16}/></Button></div></div>;
const Details = ({ task, tab, setTab, openConfirm }) => { const tabs=['Overview','Project','Assignee','Timeline','Progress','Risk','Actions']; return <div className="space-y-5"><div className="rounded-lg border border-border bg-muted/30 p-4"><h3 className="text-lg font-bold">{task.title}</h3><p className="text-sm text-muted-foreground">{task.description}</p><div className="mt-3 flex gap-2"><StatusBadge status={task.status}/><PriorityBadge priority={task.priority}/><RiskBadge value={task.risk_level}/></div></div><div className="flex flex-wrap gap-2 border-b border-border pb-2">{tabs.map(t=><button key={t} onClick={()=>setTab(t)} className={`rounded-lg px-3 py-2 text-sm font-bold ${tab===t?'bg-primary text-primary-foreground':'hover:bg-muted'}`}>{t}</button>)}</div>{tab==='Overview'&&<InfoGrid items={{Project:task.project_title,AssignedTo:task.assigned_to_name,AssignedBy:task.assigned_by_name,Status:task.status,Priority:task.priority,Progress:`${task.progress}%`}}/>}{tab==='Project'&&<InfoGrid items={{Title:task.project?.title,Status:task.project?.status,Department:task.project?.department?.name,Client:task.project?.client?.name}}/>}{tab==='Assignee'&&<InfoGrid items={{Name:task.assigned_to_name,Email:task.assigned_to_user?.email,Workload:task.workload?.workload_level,ActiveTasks:task.workload?.active_task_count,Hours:task.workload?.total_estimated_hours}}/>}{tab==='Timeline'&&<InfoGrid items={{Start:dateText(task.start_date),Deadline:dateText(task.deadline),DaysLeft:task.timeline.days_left,Overdue:String(task.timeline.is_overdue),Completed:dateText(task.completed_at)}}/>}{tab==='Progress'&&<Progress value={task.progress}/>} {tab==='Risk'&&<InfoGrid items={{Risk:task.risk_level,Priority:task.priority,Overdue:String(task.timeline.is_overdue),EstimatedHours:task.estimated_hours}}/>}{tab==='Actions'&&<div className="flex flex-wrap gap-2"><Button onClick={()=>openConfirm('status',task)}>Change status</Button><Button onClick={()=>openConfirm('priority',task)}>Change priority</Button><Button onClick={()=>openConfirm('assignee',task)}>Reassign</Button><Button onClick={()=>openConfirm('progress',task)}>Update progress</Button><Button onClick={()=>openConfirm('deadline',task)}>Extend deadline</Button></div>}</div>; };
const InfoGrid = ({ items }) => <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{Object.entries(items).map(([k,v])=><div key={k} className="rounded-lg border border-border p-4"><p className="text-xs font-bold uppercase text-muted-foreground">{k}</p><p className="mt-2 font-semibold">{v??'-'}</p></div>)}</div>;

export default TaskMonitoring;
