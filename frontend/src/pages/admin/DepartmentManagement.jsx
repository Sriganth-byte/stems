import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Edit2,
  Eye,
  FolderKanban,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import adminApi from '../../api/adminApi';
import Button from '../../components/common/Button';
import Drawer from '../../components/common/Drawer';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import { Input, Label, Select, Textarea } from '../../components/common/FormElements';
import { toast } from '../../components/common/Toast';
import { ChartShell, ChartTooltip, EmptyChart, getChartColor } from '../../components/dashboard/Analytics';

const HEALTH = ['GOOD', 'WARNING', 'CRITICAL', 'INACTIVE'];
const SORTABLE = ['name', 'created_at', 'updated_at', 'department_head_name', 'employee_count', 'project_count', 'task_completion_rate'];

const blankForm = { name: '', description: '', department_head_id: '' };
const compact = (value) => (value === null || value === undefined || value === '' ? '-' : value);
const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '-');
const normalizeFilters = (filters) => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined));

const HealthBadge = ({ status }) => {
  const classes = {
    GOOD: 'bg-emerald-50 text-emerald-700',
    WARNING: 'bg-amber-50 text-amber-700',
    CRITICAL: 'bg-rose-50 text-rose-700',
    INACTIVE: 'bg-slate-100 text-slate-600'
  };
  return <span className={`rounded-full px-2 py-1 text-xs font-bold ${classes[status] || classes.INACTIVE}`}>{status}</span>;
};

const Stat = ({ label, value, icon: Icon }) => (
  <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
      <Icon size={16} className="text-primary" />
    </div>
    <p className="mt-3 text-2xl font-bold">{value ?? '-'}</p>
  </div>
);

const MiniChart = ({ title, data, color = '#2563eb' }) => (
  <ChartShell title={title} height={210}>
    {data?.length ? (
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={(data || []).map((item, index) => ({ ...item, fill: color || getChartColor(item.name, index) }))} margin={{ top: 8, right: 10, left: -16, bottom: 18 }} barCategoryGap="35%">
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} interval={0} height={42} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} width={32} allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: 'hsl(var(--muted) / 0.35)' }} content={<ChartTooltip />} />
          <Bar dataKey="value" name="Total" radius={[5, 5, 0, 0]} maxBarSize={34}>
            {(data || []).map((_, index) => <Cell key={index} fill={color || getChartColor(data[index]?.name, index)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    ) : <EmptyChart />}
  </ChartShell>
);

const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [heads, setHeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ search: '', department_head_id: '', health_status: '' });
  const [sort, setSort] = useState({ sort_by: 'created_at', order: 'desc' });
  const [formOpen, setFormOpen] = useState(false);
  const [headOpen, setHeadOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [selectedDept, setSelectedDept] = useState(null);
  const [details, setDetails] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const [form, setForm] = useState(blankForm);
  const [headForm, setHeadForm] = useState('');
  const [saving, setSaving] = useState(false);

  const headOptions = useMemo(() => heads.map(user => ({ label: `${user.name} (${user.email})`, value: user.id })), [heads]);
  const charts = summary?.charts || {};

  const fetchSummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await adminApi.getDepartmentSummary();
      setSummary(res.data);
    } catch {
      toast.error('Failed to load department summary');
    } finally {
      setSummaryLoading(false);
    }
  };

  const fetchHeads = async () => {
    try {
      const res = await adminApi.getUsers({ role: 'DEPARTMENT_HEAD', status: 'active', limit: 100 });
      setHeads(res.data || []);
    } catch {
      toast.error('Failed to load department heads');
    }
  };

  const fetchDepartments = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getDepartments({ page: pagination.page, limit: pagination.limit, ...normalizeFilters(filters), ...sort });
      setDepartments(res.data || []);
      setPagination(prev => ({ ...prev, total: res.pagination?.total || 0, pages: res.pagination?.pages || 1 }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchHeads();
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [pagination.page, pagination.limit, filters, sort]);

  const refreshAll = () => {
    fetchDepartments();
    fetchSummary();
  };

  const setFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ search: '', department_head_id: '', health_status: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (key) => {
    if (!SORTABLE.includes(key)) return;
    setSort(prev => ({ sort_by: key, order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc' }));
  };

  const openCreate = () => {
    setSelectedDept(null);
    setForm(blankForm);
    setFormOpen(true);
  };

  const openEdit = (dept) => {
    setSelectedDept(dept);
    setForm({ name: dept.name, description: dept.description || '', department_head_id: dept.department_head_id || '' });
    setFormOpen(true);
  };

  const saveDepartment = async () => {
    setSaving(true);
    try {
      const payload = { ...form, department_head_id: form.department_head_id || null };
      if (selectedDept) {
        await adminApi.updateDepartment(selectedDept.id, payload);
        toast.success('Department updated');
      } else {
        await adminApi.createDepartment(payload);
        toast.success('Department created');
      }
      setFormOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save department');
    } finally {
      setSaving(false);
    }
  };

  const openHeadChange = (dept) => {
    setSelectedDept(dept);
    setHeadForm(dept.department_head_id || '');
    setHeadOpen(true);
  };

  const changeHead = async () => {
    setSaving(true);
    try {
      await adminApi.changeDepartmentHead(selectedDept.id, { department_head_id: Number(headForm) });
      toast.success('Department head changed');
      setHeadOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change department head');
    } finally {
      setSaving(false);
    }
  };

  const openDetails = async (dept, tab = 'Overview') => {
    setActiveTab(tab);
    setSelectedDept(dept);
    setDetails(null);
    setDrawerOpen(true);
    try {
      const res = await adminApi.getDepartmentDetails(dept.id);
      setDetails(res.data);
    } catch {
      toast.error('Failed to load department details');
    }
  };

  const deleteDepartment = async () => {
    setSaving(true);
    try {
      await adminApi.deleteDepartment(confirmDelete.id);
      toast.success('Department deleted');
      setConfirmDelete(null);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete blocked by dependencies');
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = async (dept) => {
    try {
      const params = dept ? { search: dept.name } : normalizeFilters(filters);
      const response = await adminApi.exportDepartments(params);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', dept ? `${dept.name}-department.csv` : 'departments.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV export started');
    } catch {
      toast.error('Failed to export departments');
    }
  };

  const SortIcon = ({ column }) => {
    if (sort.sort_by !== column) return <ChevronDown size={14} className="text-muted-foreground/50" />;
    return sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  const tabs = ['Overview', 'Users', 'Projects', 'Tasks', 'Performance'];

  return (
    <div className="space-y-5">
      <PageHeader title="Department Management" subtitle="Monitor department ownership, staffing, delivery health, and operational dependencies">
        <div className="flex gap-2">
          <Button variant="outline" leftIcon={<Download size={16} />} onClick={() => exportCsv()}>Export CSV</Button>
          <Button leftIcon={<Plus size={16} />} onClick={openCreate}>New Department</Button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <Stat label="Total Departments" value={summaryLoading ? '-' : summary?.total_departments} icon={FolderKanban} />
        <Stat label="With Heads" value={summaryLoading ? '-' : summary?.departments_with_heads} icon={UserCheck} />
        <Stat label="Without Heads" value={summaryLoading ? '-' : summary?.departments_without_heads} icon={AlertTriangle} />
        <Stat label="Total Employees" value={summaryLoading ? '-' : summary?.total_employees} icon={Users} />
        <Stat label="Active Projects" value={summaryLoading ? '-' : summary?.active_projects} icon={FolderKanban} />
        <Stat label="Delayed Projects" value={summaryLoading ? '-' : summary?.delayed_projects} icon={AlertTriangle} />
        <Stat label="Best Performing" value={summaryLoading ? '-' : summary?.best_performing_department?.name || '-'} icon={BarChart3} />
        <Stat label="Needs Attention" value={summaryLoading ? '-' : summary?.department_needing_attention?.name || '-'} icon={AlertTriangle} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        <MiniChart title="Employees by Department" data={charts.employees_by_department} color="#2563eb" />
        <MiniChart title="Projects by Department" data={charts.projects_by_department} color="#059669" />
        <MiniChart title="Task Completion Rate" data={charts.task_completion_by_department} color="#7c3aed" />
        <MiniChart title="Delayed Tasks" data={charts.delayed_tasks_by_department} color="#dc2626" />
      </div>

      <div className="rounded-lg border border-border bg-card shadow-sm">
        <div className="border-b border-border p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(260px,1.5fr)_repeat(2,minmax(160px,1fr))]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input className="pl-9" placeholder="Search department, description, head name, email" value={filters.search} onChange={e => setFilter('search', e.target.value)} />
            </div>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.department_head_id} onChange={e => setFilter('department_head_id', e.target.value)}>
              <option value="">All heads</option>
              {heads.map(head => <option key={head.id} value={head.id}>{head.name}</option>)}
            </select>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.health_status} onChange={e => setFilter('health_status', e.target.value)}>
              <option value="">All health</option>
              {HEALTH.map(status => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          <div className="mt-3 flex justify-between">
            <Button variant="ghost" size="sm" leftIcon={<X size={14} />} onClick={clearFilters}>Clear filters</Button>
          </div>
        </div>

        {error ? (
          <div className="p-6"><ErrorState description={error} onRetry={fetchDepartments} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-left text-sm">
              <thead className="bg-muted/60 text-xs font-bold uppercase text-muted-foreground">
                <tr>
                  {[
                    ['name', 'Department'],
                    ['department_head_name', 'Department Head'],
                    ['employee_count', 'Employees'],
                    ['project_count', 'Projects'],
                    ['task_completion_rate', 'Completion'],
                    ['created_at', 'Created'],
                    ['updated_at', 'Updated']
                  ].map(([key, label]) => (
                    <th key={key} className="px-4 py-3">
                      <button className="inline-flex items-center gap-1 font-bold" onClick={() => handleSort(key)}>
                        {label}<SortIcon column={key} />
                      </button>
                    </th>
                  ))}
                  <th className="px-4 py-3">Health</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && (
                  <tr><td colSpan="9" className="px-4 py-12 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />Loading departments</td></tr>
                )}
                {!loading && departments.length === 0 && (
                  <tr><td colSpan="9" className="p-6"><EmptyState title="No departments found" description="Adjust filters or create a department to begin." /></td></tr>
                )}
                {!loading && departments.map(dept => (
                  <tr key={dept.id} className="hover:bg-muted/30">
                    <td className="px-4 py-4">
                      <p className="font-bold">{dept.name}</p>
                      <p className="max-w-xs truncate text-xs text-muted-foreground">{dept.description || 'No description'}</p>
                    </td>
                    <td className="px-4 py-4">
                      {dept.department_head ? (
                        <div>
                          <p className="font-semibold">{dept.department_head.name}</p>
                          <p className="text-xs text-muted-foreground">{dept.department_head.email}</p>
                        </div>
                      ) : <span className="text-xs font-bold text-amber-700">Unassigned</span>}
                    </td>
                    <td className="px-4 py-4 font-semibold">{dept.stats.employee_count}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold">{dept.stats.project_count}</p>
                      <p className="text-xs text-muted-foreground">{dept.stats.active_project_count} active, {dept.stats.delayed_project_count} delayed</p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="w-28">
                        <div className="mb-1 flex justify-between text-xs font-bold"><span>{dept.stats.completion_rate}%</span><span>{dept.stats.completed_task_count}/{dept.stats.total_task_count}</span></div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${dept.stats.completion_rate}%` }} /></div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{formatDate(dept.created_at)}</td>
                    <td className="px-4 py-4 text-muted-foreground">{formatDate(dept.updated_at)}</td>
                    <td className="px-4 py-4"><HealthBadge status={dept.health_status} /></td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1">
                        <Button title="View details" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetails(dept)}><Eye size={15} /></Button>
                        <Button title="Edit department" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(dept)}><Edit2 size={15} /></Button>
                        <Button title="Change head" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openHeadChange(dept)}><UserCheck size={15} /></Button>
                        <Button title="View users" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetails(dept, 'Users')}><Users size={15} /></Button>
                        <Button title="View projects" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetails(dept, 'Projects')}><FolderKanban size={15} /></Button>
                        <Button title="Export report" variant="ghost" size="icon" className="h-8 w-8" onClick={() => exportCsv(dept)}><Download size={15} /></Button>
                        <Button title="Delete department" variant="ghost" size="icon" className="h-8 w-8 text-danger" onClick={() => setConfirmDelete(dept)}><Trash2 size={15} /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Showing {departments.length} of {pagination.total} departments</p>
          <div className="flex items-center gap-2">
            <select className="h-9 rounded-lg border border-input bg-card px-2 text-sm" value={pagination.limit} onChange={e => setPagination({ ...pagination, page: 1, limit: Number(e.target.value) })}>
              {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size} / page</option>)}
            </select>
            <Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page <= 1} onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}><ChevronLeft size={16} /></Button>
            <span className="text-sm font-semibold">Page {pagination.page} of {pagination.pages}</span>
            <Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page >= pagination.pages} onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}><ChevronRight size={16} /></Button>
          </div>
        </div>
      </div>

      <Drawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} title="Department Details" size="xl">
        {!details ? <div className="py-10 text-center text-muted-foreground"><Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />Loading details</div> : (
          <div className="space-y-5">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold">{details.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{details.description || 'No description'}</p>
                </div>
                <HealthBadge status={details.health_status} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-b border-border pb-2">
              {tabs.map(tab => <button key={tab} className={`rounded-lg px-3 py-2 text-sm font-bold ${activeTab === tab ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`} onClick={() => setActiveTab(tab)}>{tab}</button>)}
            </div>
            {activeTab === 'Overview' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Info label="Department Head" value={details.department_head ? `${details.department_head.name} (${details.department_head.email})` : 'Unassigned'} />
                <Info label="Employees" value={details.stats.employee_count} />
                <Info label="Project Managers" value={details.stats.project_manager_count} />
                <Info label="Projects" value={`${details.stats.project_count} total, ${details.stats.active_project_count} active`} />
                <Info label="Tasks" value={`${details.stats.completed_task_count}/${details.stats.total_task_count} completed`} />
                <Info label="Delayed Tasks" value={details.stats.delayed_task_count} />
              </div>
            )}
            {activeTab === 'Users' && <SimpleList items={details.users} columns={['name', 'email', 'role', 'designation']} />}
            {activeTab === 'Projects' && <SimpleList items={details.projects} columns={['title', 'status', 'priority', 'manager_name', 'task_count']} />}
            {activeTab === 'Tasks' && <SimpleList items={details.tasks} columns={['title', 'status', 'priority', 'project_title', 'assigned_to_name']} />}
            {activeTab === 'Performance' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-border p-4">
                  <p className="text-sm font-bold">Completion Rate</p>
                  <p className="mt-2 text-3xl font-bold text-primary">{details.stats.completion_rate}%</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${details.stats.completion_rate}%` }} /></div>
                </div>
                <SimpleList items={[details.stats]} columns={['active_project_count', 'completed_project_count', 'delayed_project_count', 'total_task_count', 'completed_task_count', 'delayed_task_count']} />
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={selectedDept ? 'Edit Department' : 'Create Department'} footer={<><Button variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button><Button isLoading={saving} onClick={saveDepartment}>{selectedDept ? 'Save Changes' : 'Create Department'}</Button></>}>
        <div className="space-y-4">
          <div><Label required>Department Name</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Engineering" /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Operational focus and scope" /></div>
          <div><Label>Department Head</Label><Select options={headOptions} value={form.department_head_id} onChange={e => setForm({ ...form, department_head_id: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal isOpen={headOpen} onClose={() => setHeadOpen(false)} title="Change Department Head" footer={<><Button variant="outline" onClick={() => setHeadOpen(false)}>Cancel</Button><Button isLoading={saving} onClick={changeHead}>Change Head</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Assign an active user with the DEPARTMENT_HEAD role to {selectedDept?.name}.</p>
          <div><Label required>Department Head</Label><Select options={headOptions} value={headForm} onChange={e => setHeadForm(e.target.value)} /></div>
        </div>
      </Modal>

      <Modal isOpen={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Department" footer={<><Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button><Button variant="danger" isLoading={saving} onClick={deleteDepartment}>Delete</Button></>}>
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">This will delete {confirmDelete?.name}. The API will block deletion if users, active projects, or active tasks still depend on it.</p>
          {confirmDelete && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">
              Current dependencies: {confirmDelete.stats.employee_count} users, {confirmDelete.stats.active_project_count} active projects, {confirmDelete.stats.total_task_count - confirmDelete.stats.completed_task_count} unfinished tasks.
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

const Info = ({ label, value }) => (
  <div className="rounded-lg border border-border p-4">
    <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
    <p className="mt-2 text-sm font-semibold">{compact(value)}</p>
  </div>
);

const SimpleList = ({ items = [], columns = [] }) => {
  if (!items.length) return <EmptyState title="No records found" description="There is no related data for this department." />;
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-muted/60 text-xs font-bold uppercase text-muted-foreground">
          <tr>{columns.map(column => <th key={column} className="px-3 py-2">{column.replaceAll('_', ' ')}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item, index) => (
            <tr key={item.id || index}>
              {columns.map(column => <td key={column} className="px-3 py-2 font-medium">{compact(item[column])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DepartmentManagement;
