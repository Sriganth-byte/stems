import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Calendar, CheckCircle2, Clock, FolderKanban,
  RefreshCw, TrendingUp, Trash2,
} from 'lucide-react';
import { departmentHeadApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import Badge, { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { toast } from '../../components/common/Toast';

/* ── helpers ────────────────────────────────────────────── */
const healthColor = (h) => ({
  ON_TRACK: 'success', NEEDS_ATTENTION: 'warning',
  AT_RISK: 'danger', CRITICAL: 'danger',
  COMPLETED: 'info', PLANNING: 'neutral',
}[h] || 'neutral');

const daysLeftLabel = (deadline, status) => {
  if (!deadline || ['COMPLETED', 'CANCELLED'].includes(status)) return null;
  const diff = Math.ceil((new Date(deadline) - new Date()) / 86400000);
  if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, cls: 'text-danger font-bold' };
  if (diff === 0) return { label: 'Due today', cls: 'text-danger font-bold' };
  if (diff <= 7) return { label: `${diff}d left`, cls: 'text-warning font-semibold' };
  return { label: `${diff}d left`, cls: 'text-muted-foreground' };
};

const STATUSES = ['', 'PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
const PRIORITIES = ['', 'CRITICAL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'];

/* ── KPI strip ──────────────────────────────────────────── */
const Kpi = ({ label, value, icon: Icon, tone = 'primary' }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary', success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger', warning: 'bg-warning/10 text-warning',
    info: 'bg-info/10 text-info',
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

/* ── main component ─────────────────────────────────────── */
const DepartmentProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await departmentHeadApi.projects();
      setProjects(res.data || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const updateProject = async (project, patch) => {
    try {
      await departmentHeadApi.updateProject(project.id, patch);
      toast.success('Project updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update project');
    }
  };

  const deleteProject = async (project) => {
    if (!window.confirm(`Delete ${project.title}?`)) return;
    try {
      await departmentHeadApi.deleteProject(project.id);
      toast.success('Project deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project');
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => projects.filter(p =>
    (!statusFilter || p.status === statusFilter) &&
    (!priorityFilter || p.priority === priorityFilter) &&
    (!search || [p.title, p.manager_name, p.description].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()))
  ), [projects, statusFilter, priorityFilter, search]);

  /* summary counts */
  const counts = useMemo(() => ({
    total: projects.length,
    active: projects.filter(p => p.status === 'ACTIVE').length,
    completed: projects.filter(p => p.status === 'COMPLETED').length,
    overdue: projects.filter(p => p.timeline?.is_overdue).length,
    atRisk: projects.filter(p => ['AT_RISK', 'CRITICAL'].includes(p.health_status)).length,
  }), [projects]);

  if (loading) return <Loading message="Loading department projects..." />;
  if (error) return <ErrorState description={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Department Projects" description="Delivery overview, health monitoring, and timeline tracking.">
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Kpi label="Total" value={counts.total} icon={FolderKanban} />
        <Kpi label="Active" value={counts.active} icon={TrendingUp} tone="info" />
        <Kpi label="Completed" value={counts.completed} icon={CheckCircle2} tone="success" />
        <Kpi label="Overdue" value={counts.overdue} icon={Clock} tone="danger" />
        <Kpi label="At Risk" value={counts.atRisk} icon={AlertTriangle} tone="warning" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search projects or managers…"
          className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        />
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map(s => (
            <button key={s || 'ALL'} onClick={() => setStatusFilter(s)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${statusFilter === s ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {s || 'All Status'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRIORITIES.map(p => (
            <button key={p || 'ALL'} onClick={() => setPriorityFilter(p)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${priorityFilter === p ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {p || 'All Priority'}
            </button>
          ))}
        </div>
      </div>

      {/* Project cards grid */}
      {filtered.length === 0
        ? <EmptyState icon={FolderKanban} title="No projects match the filter" />
        : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map(p => {
              const dl = daysLeftLabel(p.deadline, p.status);
              const progress = p.task_stats?.progress_percentage ?? p.progress ?? 0;
              return (
                <Card key={p.id} className="flex flex-col gap-3">
                  {/* header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-bold text-foreground">{p.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{p.description || 'No description'}</p>
                    </div>
                    <Badge variant={healthColor(p.health_status)} className="shrink-0 text-[10px]">
                      {(p.health_status || 'UNKNOWN').replace('_', ' ')}
                    </Badge>
                  </div>

                  {/* badges */}
                  <div className="flex flex-wrap gap-1.5">
                    <select value={p.status} onChange={e => updateProject(p, { status: e.target.value })} className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-semibold">
                      {STATUSES.filter(Boolean).map(s => <option key={s}>{s}</option>)}
                    </select>
                    <select value={p.priority} onChange={e => updateProject(p, { priority: e.target.value })} className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-semibold">
                      {PRIORITIES.filter(Boolean).map(priority => <option key={priority}>{priority}</option>)}
                    </select>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-danger" onClick={() => deleteProject(p)}><Trash2 size={14} /></Button>
                  </div>

                  {/* progress */}
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground">Task Progress</span>
                      <span className="font-bold text-foreground">{progress}%</span>
                    </div>
                    <ProgressBar value={progress} />
                  </div>

                  {/* stats row */}
                  <div className="grid grid-cols-3 divide-x divide-border rounded-lg bg-muted/40 text-center text-xs">
                    <div className="py-2">
                      <p className="font-black text-foreground">{p.task_stats?.total_tasks ?? 0}</p>
                      <p className="text-muted-foreground">Tasks</p>
                    </div>
                    <div className="py-2">
                      <p className={`font-black ${p.task_stats?.delayed_tasks > 0 ? 'text-danger' : 'text-foreground'}`}>{p.task_stats?.delayed_tasks ?? 0}</p>
                      <p className="text-muted-foreground">Delayed</p>
                    </div>
                    <div className="py-2">
                      <p className="font-black text-success">{p.task_stats?.completed_tasks ?? 0}</p>
                      <p className="text-muted-foreground">Done</p>
                    </div>
                  </div>

                  {/* footer */}
                  <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      {p.deadline ? new Date(p.deadline).toLocaleDateString() : 'No deadline'}
                    </span>
                    {dl && <span className={dl.cls}>{dl.label}</span>}
                    {p.manager_name && <span className="truncate max-w-[100px]">👤 {p.manager_name}</span>}
                  </div>
                </Card>
              );
            })}
          </div>
        )
      }
    </div>
  );
};

export default DepartmentProjects;
