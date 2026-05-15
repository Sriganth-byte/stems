import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Edit2, Eye, FolderKanban, Loader2, Search, Trash2, UserCog, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import adminApi from '../../api/adminApi';
import Button from '../../components/common/Button';
import Drawer from '../../components/common/Drawer';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import { Input, Label, Select } from '../../components/common/FormElements';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { toast } from '../../components/common/Toast';
import AiQuickActions from '../../components/ai/AiQuickActions';
import { ChartShell, ChartTooltip, EmptyChart, getChartColor } from '../../components/dashboard/Analytics';

const STATUS = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
const PRIORITY = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const SORTS = ['title', 'status', 'priority', 'deadline', 'days_left', 'progress_percentage', 'department_name', 'manager_name', 'client_name', 'created_at'];
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== null && v !== undefined));
const dateText = (v) => (v ? new Date(v).toLocaleDateString() : '-');

const HealthBadge = ({ value }) => {
  const colors = { COMPLETED: 'bg-emerald-50 text-emerald-700', PLANNING: 'bg-sky-50 text-sky-700', ON_TRACK: 'bg-teal-50 text-teal-700', NEEDS_ATTENTION: 'bg-amber-50 text-amber-700', AT_RISK: 'bg-orange-50 text-orange-700', CRITICAL: 'bg-rose-50 text-rose-700' };
  return <span className={`rounded-full px-2 py-1 text-xs font-bold ${colors[value] || 'bg-muted text-muted-foreground'}`}>{value}</span>;
};

const TypeBadge = ({ type }) => <span className="rounded-full bg-muted px-2 py-1 text-xs font-bold">{type === 'CLIENT_PROJECT' ? 'Client' : 'Internal'}</span>;

const Stat = ({ label, value }) => <div className="rounded-lg border border-border bg-card p-4 shadow-sm"><p className="text-xs font-bold uppercase text-muted-foreground">{label}</p><p className="mt-3 text-2xl font-bold">{value ?? '-'}</p></div>;

const Chart = ({ title, data }) => (
  <ChartShell title={title} height={190}>
    {data?.length ? (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={(data || []).map((item, index) => ({ ...item, fill: getChartColor(item.name, index) }))} margin={{ top: 8, right: 10, left: -18, bottom: 4 }} barCategoryGap="35%">
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} width={30} allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
          <Bar dataKey="value" name="Projects" radius={[5, 5, 0, 0]} maxBarSize={34}>
            {(data || []).map((item, index) => <Cell key={index} fill={getChartColor(item.name, index)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ) : <EmptyChart />}
  </ChartShell>
);

const ProjectMonitoring = () => {
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', department_id: '', manager_id: '' });
  const [sort, setSort] = useState({ sort_by: 'created_at', order: 'desc' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('Overview');
  const [confirm, setConfirm] = useState(null);
  const [formValue, setFormValue] = useState('');
  const [saving, setSaving] = useState(false);

  const deptOptions = useMemo(() => departments.map(d => ({ label: d.name, value: d.id })), [departments]);
  const managerOptions = useMemo(() => managers.map(u => ({ label: u.name, value: u.id })), [managers]);

  const fetchLookups = async () => {
    const [deptRes, mgrRes] = await Promise.all([
      adminApi.getDepartments({ limit: 100 }),
      adminApi.getUsers({ role: 'PROJECT_MANAGER', status: 'active', limit: 100 })
    ]);
    setDepartments(deptRes.data || []);
    setManagers(mgrRes.data || []);
  };

  const fetchSummary = async () => {
    const res = await adminApi.getProjectSummary();
    setSummary(res.data);
  };

  const fetchProjects = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getAdminProjects({ page: pagination.page, limit: pagination.limit, ...clean(filters), ...sort });
      setProjects(res.data || []);
      setPagination(prev => ({ ...prev, total: res.pagination?.total || 0, pages: res.pagination?.pages || 1 }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLookups(); fetchSummary(); }, []);
  useEffect(() => { fetchProjects(); }, [pagination.page, pagination.limit, filters, sort]);

  const setFilter = (key, value) => { setFilters(prev => ({ ...prev, [key]: value })); setPagination(prev => ({ ...prev, page: 1 })); };
  const clearFilters = () => {
    setFilters({ search: '', status: '', priority: '', department_id: '', manager_id: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };
  const doSort = (key) => SORTS.includes(key) && setSort(prev => ({ sort_by: key, order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc' }));
  const refresh = () => { fetchProjects(); fetchSummary(); };

  const openDetails = async (project, nextTab = 'Overview') => {
    setDrawerOpen(true);
    setSelected(null);
    setTab(nextTab);
    try {
      const res = await adminApi.getProjectDetails(project.id);
      setSelected(res.data);
    } catch {
      toast.error('Failed to load project details');
    }
  };

  const openConfirm = (kind, project) => {
    setSelected(project);
    const defaults = { status: project.status, priority: project.priority, manager: project.manager_id || '', deadline: project.deadline || '' };
    setFormValue(defaults[kind] || '');
    setConfirm(kind);
  };

  const runConfirm = async () => {
    setSaving(true);
    try {
      if (confirm === 'status') await adminApi.updateProjectStatus(selected.id, { status: formValue });
      if (confirm === 'priority') await adminApi.updateProjectPriority(selected.id, { priority: formValue });
      if (confirm === 'manager') await adminApi.updateProjectManager(selected.id, { manager_id: Number(formValue) });
      if (confirm === 'deadline') await adminApi.updateProjectDeadline(selected.id, { deadline: formValue });
      if (confirm === 'delete') await adminApi.deleteProject(selected.id);
      toast.success('Project updated');
      setConfirm(null);
      refresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = async () => {
    const response = await adminApi.exportProjects(clean(filters));
    const url = URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'projects.csv'; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  };

  const SortIcon = ({ column }) => sort.sort_by === column ? (sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />) : <ChevronDown size={14} className="text-muted-foreground/50" />;
  const cards = ['total_projects', 'active_projects', 'planning_projects', 'completed_projects', 'urgent_projects', 'high_priority_projects', 'due_soon_projects', 'overdue_projects', 'client_projects', 'internal_projects'];

  return (
    <div className="space-y-5">
      <PageHeader title="Project Control Center" subtitle="Govern delivery, health, ownership, deadlines, and client/internal project risk">
        <AiQuickActions type="search" />
        <Button leftIcon={<Download size={16} />} onClick={exportCsv}>Export CSV</Button>
      </PageHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">{cards.map(k => <Stat key={k} label={k.replaceAll('_', ' ')} value={summary?.[k]} />)}</div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Chart title="Projects by Status" data={summary?.charts?.projects_by_status} />
        <Chart title="Projects by Priority" data={summary?.charts?.projects_by_priority} />
        <Chart title="Projects by Department" data={summary?.charts?.projects_by_department} />
        <Chart title="Health Distribution" data={summary?.charts?.project_health_distribution} />
        <Chart title="Due Soon" data={summary?.charts?.due_soon_projects} />
      </div>
      <div className="rounded-lg border border-border bg-card shadow-sm">
        <div className="border-b border-border p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
            <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Search title, department, manager, client" value={filters.search} onChange={e => setFilter('search', e.target.value)} /></div>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.status} onChange={e => setFilter('status', e.target.value)}><option value="">Status</option>{STATUS.map(v => <option key={v}>{v}</option>)}</select>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.priority} onChange={e => setFilter('priority', e.target.value)}><option value="">Priority</option>{PRIORITY.map(v => <option key={v}>{v}</option>)}</select>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.department_id} onChange={e => setFilter('department_id', e.target.value)}><option value="">Department</option>{deptOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.manager_id} onChange={e => setFilter('manager_id', e.target.value)}><option value="">Manager</option>{managerOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          </div>
          <Button className="mt-3" variant="ghost" size="sm" leftIcon={<X size={14} />} onClick={clearFilters}>Clear filters</Button>
        </div>
        {error ? <div className="p-6"><ErrorState description={error} onRetry={fetchProjects} /></div> : <div className="overflow-x-auto"><table className="w-full min-w-[1180px] text-left text-sm">
          <thead className="bg-muted/60 text-xs font-bold uppercase text-muted-foreground"><tr>{[['title','Project'],['department_name','Department'],['manager_name','Manager'],['client_name','Client'],['status','Status'],['priority','Priority'],['deadline','Deadline'],['progress_percentage','Progress']].map(([k,l]) => <th key={k} className="px-4 py-3"><button className="inline-flex items-center gap-1 font-bold" onClick={() => doSort(k)}>{l}<SortIcon column={k} /></button></th>)}<th className="px-4 py-3">Type</th><th className="px-4 py-3">Health</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-border">{loading && <tr><td colSpan="11" className="py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />Loading projects</td></tr>}{!loading && !projects.length && <tr><td colSpan="11" className="p-6"><EmptyState title="No projects found" /></td></tr>}{!loading && projects.map(p => <tr key={p.id} className="hover:bg-muted/30">
            <td className="px-4 py-4"><p className="font-bold">{p.title}</p><p className="text-xs text-muted-foreground">{p.description || '-'}</p></td>
            <td className="px-4 py-4">{p.department_name || '-'}</td><td className="px-4 py-4">{p.manager_name || '-'}</td><td className="px-4 py-4">{p.client_name || '-'}</td>
            <td className="px-4 py-4"><StatusBadge status={p.status} type="project" /></td><td className="px-4 py-4"><PriorityBadge priority={p.priority} /></td>
            <td className="px-4 py-4"><Deadline project={p} /></td><td className="px-4 py-4"><Progress value={p.task_stats.progress_percentage} /></td><td className="px-4 py-4"><TypeBadge type={p.project_type} /></td><td className="px-4 py-4"><HealthBadge value={p.health_status} /></td>
            <td className="px-4 py-4"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetails(p)}><Eye size={15}/></Button><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openConfirm('status', p)}><Edit2 size={15}/></Button><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openConfirm('manager', p)}><UserCog size={15}/></Button><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openConfirm('deadline', p)}><Calendar size={15}/></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-danger" onClick={() => openConfirm('delete', p)}><Trash2 size={15}/></Button></div></td>
          </tr>)}</tbody>
        </table></div>}
        <Pager pagination={pagination} setPagination={setPagination} count={projects.length} label="projects" />
      </div>
      <Drawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} title="Project Governance Details" size="xl">{selected ? <Details project={selected} tab={tab} setTab={setTab} /> : <div className="py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />Loading details</div>}</Drawer>
      <Modal isOpen={!!confirm} onClose={() => setConfirm(null)} title="Confirm Project Action" footer={<><Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button><Button variant={confirm === 'delete' ? 'danger' : 'primary'} isLoading={saving} onClick={runConfirm}>Confirm</Button></>}>
        <div className="space-y-4"><p className="text-sm text-muted-foreground">{confirm === 'delete' ? 'Deletion is blocked when active or unresolved delayed/blocked tasks exist. Complete or archive instead when unsafe.' : 'This change will be audit logged.'}</p>{confirm === 'status' && <Select options={STATUS.map(v=>({label:v,value:v}))} value={formValue} onChange={e=>setFormValue(e.target.value)} />}{confirm === 'priority' && <Select options={PRIORITY.map(v=>({label:v,value:v}))} value={formValue} onChange={e=>setFormValue(e.target.value)} />}{confirm === 'manager' && <Select options={managerOptions} value={formValue} onChange={e=>setFormValue(e.target.value)} />}{confirm === 'deadline' && <Input type="date" value={formValue} onChange={e=>setFormValue(e.target.value)} />}</div>
      </Modal>
    </div>
  );
};

const Deadline = ({ project }) => {
  const t = project.timeline || {};
  if (t.completed_late) return <span className="font-bold text-rose-700">Completed late</span>;
  if (t.completed_on_time) return <span className="font-bold text-emerald-700">Completed on time</span>;
  if (t.is_overdue) return <span className="font-bold text-rose-700">Overdue</span>;
  if (t.days_left === 0) return <span className="font-bold text-amber-700">Due today</span>;
  return <span>{t.days_left ?? '-'} days</span>;
};
const Progress = ({ value }) => <div className="w-28"><div className="mb-1 text-xs font-bold">{value}%</div><div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} /></div></div>;
const Pager = ({ pagination, setPagination, count, label }) => <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-muted-foreground">Showing {count} of {pagination.total} {label}</p><div className="flex items-center gap-2"><Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page <= 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}><ChevronLeft size={16}/></Button><span className="text-sm font-semibold">Page {pagination.page} of {pagination.pages}</span><Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page >= pagination.pages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}><ChevronRight size={16}/></Button></div></div>;
const Details = ({ project, tab, setTab }) => {
  const tabs = ['Overview', 'Tasks', 'Team', 'Client', 'Timeline', 'Risk', 'Report'];
  return <div className="space-y-5"><div className="rounded-lg border border-border bg-muted/30 p-4"><h3 className="text-lg font-bold">{project.title}</h3><p className="text-sm text-muted-foreground">{project.description}</p><div className="mt-3 flex gap-2"><StatusBadge status={project.status} type="project" /><PriorityBadge priority={project.priority} /><HealthBadge value={project.health_status} /></div></div><div className="flex flex-wrap gap-2 border-b border-border pb-2">{tabs.map(t => <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-2 text-sm font-bold ${tab === t ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>{t}</button>)}</div>{tab === 'Overview' && <InfoGrid items={{ Department: project.department_name, Manager: project.manager_name, Client: project.client_name, Type: project.project_type, Progress: `${project.task_stats.progress_percentage}%`, Health: project.health_status }} />}{tab === 'Tasks' && <SimpleList items={project.tasks || []} columns={['title','status','priority','assigned_to_name','risk_level']} />}{tab === 'Team' && <SimpleList items={project.team || []} columns={['name','email','role','is_active']} />}{tab === 'Client' && <InfoGrid items={{ Name: project.client_name, Email: project.client?.email, Type: project.project_type }} />}{tab === 'Timeline' && <InfoGrid items={{ Start: dateText(project.start_date), Deadline: dateText(project.deadline), DaysLeft: project.timeline.days_left, Overdue: String(project.timeline.is_overdue), Completed: dateText(project.completed_at) }} />}{tab === 'Risk' && <InfoGrid items={{ Health: project.health_status, DelayedTasks: project.task_stats.delayed_tasks, BlockedTasks: project.task_stats.blocked_tasks, Overdue: String(project.timeline.is_overdue) }} />}{tab === 'Report' && <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">{JSON.stringify(project, null, 2)}</pre>}</div>;
};
const InfoGrid = ({ items }) => <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{Object.entries(items).map(([k,v]) => <div key={k} className="rounded-lg border border-border p-4"><p className="text-xs font-bold uppercase text-muted-foreground">{k}</p><p className="mt-2 font-semibold">{v ?? '-'}</p></div>)}</div>;
const SimpleList = ({ items, columns }) => !items?.length ? <EmptyState title="No records found" /> : <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-muted/60 text-xs font-bold uppercase text-muted-foreground"><tr>{columns.map(c => <th key={c} className="px-3 py-2">{c.replaceAll('_',' ')}</th>)}</tr></thead><tbody className="divide-y divide-border">{items.map((item, i) => <tr key={item.id || i}>{columns.map(c => <td key={c} className="px-3 py-2">{String(item[c] ?? '-')}</td>)}</tr>)}</tbody></table></div>;

export default ProjectMonitoring;
