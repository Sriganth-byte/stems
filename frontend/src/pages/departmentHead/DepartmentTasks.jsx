import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Clock, FolderOpen,
  ListTodo, RefreshCw, Timer, Trash2,
} from 'lucide-react';
import { departmentHeadApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { toast } from '../../components/common/Toast';

/* ── helpers ────────────────────────────────────────────── */
const daysLeftLabel = (deadline, status) => {
  if (!deadline || ['COMPLETED', 'CANCELLED'].includes(status)) return null;
  const diff = Math.ceil((new Date(deadline) - new Date()) / 86400000);
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, cls: 'text-danger font-bold' };
  if (diff === 0) return { label: 'Due today', cls: 'text-danger font-bold' };
  if (diff <= 3) return { label: `${diff}d left`, cls: 'text-warning font-semibold' };
  return { label: `${diff}d left`, cls: 'text-muted-foreground' };
};

const STATUSES = ['', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REWORK_REQUIRED', 'DELAYED', 'COMPLETED'];
const PRIORITIES = ['', 'CRITICAL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'];

const Kpi = ({ label, value, icon: Icon, tone = 'primary' }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary', success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger', warning: 'bg-warning/10 text-warning', info: 'bg-info/10 text-info',
  };
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-black text-foreground">{value ?? 0}</p>
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={22} /></div>
      </div>
    </Card>
  );
};

/* ── main ────────────────────────────────────────────────── */
const DepartmentTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [view, setView] = useState('table'); // 'table' | 'grid'
  const [sortBy, setSortBy] = useState('priority'); // 'priority' | 'progress'

  const load = async () => {
    setLoading(true);
    try {
      const res = await departmentHeadApi.tasks();
      setTasks(res.data || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    } finally { setLoading(false); }
  };

  const updateStatus = async (task, status) => {
    try {
      await departmentHeadApi.updateTaskStatus(task.id, status);
      toast.success('Task status updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete ${task.title}?`)) return;
    try {
      await departmentHeadApi.deleteTask(task.id);
      toast.success('Task deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    }
  };

  useEffect(() => { load(); }, []);

  /* summary */
  const counts = useMemo(() => ({
    total: tasks.length,
    overdue: tasks.filter(t => t.timeline?.is_overdue).length,
    delayed: tasks.filter(t => t.status === 'DELAYED').length,
    submitted: tasks.filter(t => t.status === 'SUBMITTED').length,
    completed: tasks.filter(t => t.status === 'COMPLETED').length,
    inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
  }), [tasks]);

  const PRIORITY_ORDER = { CRITICAL: 0, URGENT: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };

  const filtered = useMemo(() => {
    let list = tasks.filter(t =>
      (!statusFilter || t.status === statusFilter) &&
      (!priorityFilter || t.priority === priorityFilter) &&
      (!search || [t.title, t.project_title, t.assigned_to_name].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()))
    );
    if (sortBy === 'priority') list = [...list].sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9));
    if (sortBy === 'progress') list = [...list].sort((a, b) => (a.progress ?? 0) - (b.progress ?? 0));
    return list;
  }, [tasks, statusFilter, priorityFilter, search, sortBy]);

  if (loading) return <Loading message="Loading department tasks..." />;
  if (error) return <ErrorState description={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Department Tasks" description="Scope-limited task monitoring across all department projects.">
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Total" value={counts.total} icon={ListTodo} />
        <Kpi label="In Progress" value={counts.inProgress} icon={Timer} tone="info" />
        <Kpi label="Submitted" value={counts.submitted} icon={FolderOpen} tone="warning" />
        <Kpi label="Overdue" value={counts.overdue} icon={Clock} tone="danger" />
        <Kpi label="Delayed" value={counts.delayed} icon={AlertTriangle} tone="danger" />
        <Kpi label="Completed" value={counts.completed} icon={CheckCircle2} tone="success" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks, projects, or assignees…"
            className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
          />
          {/* Sort */}
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20">
            <option value="priority">Sort: Priority</option>
            <option value="progress">Sort: Progress</option>
          </select>
          {/* View toggle */}
          <div className="flex gap-1 rounded-lg border border-border bg-muted p-1">
            <button onClick={() => setView('table')} className={`rounded px-3 py-1 text-xs font-bold transition-colors ${view === 'table' ? 'bg-card shadow' : ''}`}>Table</button>
            <button onClick={() => setView('grid')} className={`rounded px-3 py-1 text-xs font-bold transition-colors ${view === 'grid' ? 'bg-card shadow' : ''}`}>Grid</button>
          </div>
        </div>

        {/* Status pills */}
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map(s => (
            <button key={s || 'ALL'} onClick={() => setStatusFilter(s)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${statusFilter === s ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {s || 'All Status'}
            </button>
          ))}
        </div>

        {/* Priority pills */}
        <div className="flex flex-wrap gap-1.5">
          {PRIORITIES.map(p => (
            <button key={p || 'ALL'} onClick={() => setPriorityFilter(p)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${priorityFilter === p ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {p || 'All Priority'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && <EmptyState icon={ListTodo} title="No tasks match this filter" />}

      {/* Table view */}
      {filtered.length > 0 && view === 'table' && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(t => {
                const dl = daysLeftLabel(t.deadline, t.status);
                return (
                  <tr key={t.id} className={`transition-colors hover:bg-muted/30 ${t.timeline?.is_overdue ? 'bg-danger/3' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{t.title}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{t.project_title || `#${t.project_id}`}</td>
                    <td className="px-4 py-3 text-xs">{t.assigned_to_name || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-28">
                        <ProgressBar value={t.progress ?? 0} className="flex-1" />
                        <span className="text-xs font-bold">{t.progress ?? 0}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span>{t.deadline ? new Date(t.deadline).toLocaleDateString() : '—'}</span>
                        {dl && <span className={dl.cls}>{dl.label}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <select value={t.status} onChange={e => updateStatus(t, e.target.value)} className="h-8 rounded-lg border border-input bg-background px-2 text-xs">
                          {STATUSES.filter(Boolean).map(s => <option key={s}>{s}</option>)}
                        </select>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-danger" onClick={() => deleteTask(t)}><Trash2 size={14} /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Grid view */}
      {filtered.length > 0 && view === 'grid' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(t => {
            const dl = daysLeftLabel(t.deadline, t.status);
            return (
              <Card key={t.id} className={`flex flex-col gap-3 ${t.timeline?.is_overdue ? 'border-danger/30' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-foreground line-clamp-2 flex-1">{t.title}</p>
                  <PriorityBadge priority={t.priority} />
                </div>
                <p className="text-xs text-muted-foreground">
                  📁 {t.project_title || `Project #${t.project_id}`}
                </p>
                <div className="flex gap-2">
                  <StatusBadge status={t.status} />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span className="font-bold text-foreground">{t.progress ?? 0}%</span>
                  </div>
                  <ProgressBar value={t.progress ?? 0} />
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground">
                  <span>👤 {t.assigned_to_name || 'Unassigned'}</span>
                  <div className="flex flex-col items-end">
                    <span>{t.deadline ? new Date(t.deadline).toLocaleDateString() : '—'}</span>
                    {dl && <span className={dl.cls}>{dl.label}</span>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DepartmentTasks;
