import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, BookOpen, Calendar, CheckCircle2, ChevronDown, ChevronUp,
  Clock, Edit3, Flag, MessageSquare, RefreshCw, RotateCcw, Search, Send, Zap,
} from 'lucide-react';
import { employeePortalApi } from '../../api/roleApi';
import aiApi from '../../components/ai/aiApi';
import AiMarkdown from '../../components/ai/AiMarkdown';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import ProgressBar from '../../components/common/ProgressBar';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';

/* ── constants ──────────────────────────────────────────── */
const EMPLOYEE_STATUSES = ['IN_PROGRESS', 'PENDING'];
const FILTERS = ['', 'PENDING', 'ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REWORK_REQUIRED', 'DELAYED', 'COMPLETED'];
const PRIORITY_FILTERS = ['', 'CRITICAL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'];

/* ── helpers ────────────────────────────────────────────── */
const daysLeft = (deadline, status) => {
  if (!deadline || ['COMPLETED', 'CANCELLED'].includes(status)) return null;
  return Math.ceil((new Date(deadline) - new Date()) / 86400000);
};

/* ── sub-modals ─────────────────────────────────────────── */
const ProgressModal = ({ task, onClose, onDone }) => {
  const [val, setVal] = useState(task.progress || 0);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await employeePortalApi.updateProgress(task.id, val, note);
      toast.success('Progress updated');
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally { setSaving(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title="Update Progress"
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button isLoading={saving} onClick={save}>Save</Button></>}>
      <div className="space-y-4">
        <div>
          <div className="mb-1 flex justify-between text-sm font-semibold">
            <span>Progress</span><span>{val}%</span>
          </div>
          <input type="range" min={0} max={100} value={val} onChange={e => setVal(+e.target.value)}
            className="w-full accent-primary" />
          <ProgressBar value={val} className="mt-1" />
        </div>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
          placeholder="Add a note (optional)…"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
    </Modal>
  );
};

const NoteModal = ({ task, onClose, onDone }) => {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!note.trim()) return;
    setSaving(true);
    try {
      await employeePortalApi.note(task.id, note);
      toast.success('Note added');
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add note');
    } finally { setSaving(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title="Add Private Note"
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button isLoading={saving} onClick={save}>Add Note</Button></>}>
      <textarea value={note} onChange={e => setNote(e.target.value)} rows={4}
        placeholder="Your private note…"
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
    </Modal>
  );
};

const BlockerModal = ({ task, onClose, onDone }) => {
  const [form, setForm] = useState({ title: '', description: '' });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    try {
      await employeePortalApi.blocker(task.id, form);
      toast.success('Blocker reported');
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to report blocker');
    } finally { setSaving(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title="Report Blocker"
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="danger" isLoading={saving} onClick={save}>Report</Button></>}>
      <div className="space-y-3">
        <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          placeholder="Blocker title *"
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3}
          placeholder="Describe the blocker…"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
    </Modal>
  );
};

const ExtensionModal = ({ task, onClose, onDone }) => {
  const [form, setForm] = useState({ requested_deadline: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!form.requested_deadline) return;
    setSaving(true);
    try {
      await employeePortalApi.requestExtension(task.id, form);
      toast.success('Extension requested');
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request extension');
    } finally { setSaving(false); }
  };
  return (
    <Modal isOpen onClose={onClose} title="Request Deadline Extension"
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button isLoading={saving} onClick={save}>Request</Button></>}>
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted-foreground">Current deadline</label>
          <p className="text-sm font-bold">{task.deadline ? new Date(task.deadline).toLocaleDateString() : 'None'}</p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted-foreground">Requested deadline *</label>
          <input type="date" value={form.requested_deadline} onChange={e => setForm(f => ({ ...f, requested_deadline: e.target.value }))}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={2}
          placeholder="Reason for extension…"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
    </Modal>
  );
};

/* ── task card ───────────────────────────────────────────── */
const TaskCard = ({ task, onRefresh }) => {
  const [expanded, setExpanded]   = useState(false);
  const [modal, setModal]         = useState(null); // 'progress' | 'note' | 'blocker' | 'extension' | 'status'
  const [aiLoading, setAiLoading] = useState(false);
  const [aiHint, setAiHint]       = useState('');
  const [statusSaving, setStatusSaving] = useState(false);
  const [submitSaving, setSubmitSaving] = useState(false);

  const dl = daysLeft(task.deadline, task.status);
  const isEditable = !['COMPLETED', 'CANCELLED', 'SUBMITTED'].includes(task.status);
  const canSubmit  = task.status === 'IN_PROGRESS' || task.status === 'REWORK_REQUIRED';

  const submit = async () => {
    setSubmitSaving(true);
    try {
      await employeePortalApi.submit(task.id);
      toast.success('Task submitted for review');
      onRefresh();
    } catch (err) { toast.error(err.response?.data?.message || 'Submit failed'); }
    finally { setSubmitSaving(false); }
  };

  const changeStatus = async (status) => {
    setStatusSaving(true);
    try {
      await employeePortalApi.updateStatus(task.id, status);
      toast.success('Status updated');
      onRefresh();
    } catch (err) { toast.error(err.response?.data?.message || 'Status update failed'); }
    finally { setStatusSaving(false); }
  };

  const getAiHint = async () => {
    setAiLoading(true);
    try {
      const res = await aiApi.chat({
        message: `Give a short actionable tip for this task: "${task.title}" (status: ${task.status}, progress: ${task.progress}%)`,
        page_context: { current_page: '/employee/my-tasks', selected_task_id: task.id },
      });
      const data = res?.data || res || {};
      setAiHint(data.answer || '');
    } catch { setAiHint(''); }
    finally { setAiLoading(false); }
  };

  const done = () => { setModal(null); onRefresh(); };

  return (
    <>
      <Card className={`flex flex-col gap-3 transition-shadow hover:shadow-md ${dl !== null && dl < 0 ? 'ring-1 ring-danger/30' : dl !== null && dl <= 3 ? 'ring-1 ring-warning/30' : ''}`}>
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="truncate font-bold text-foreground">{task.title}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {task.project_title || 'No project'}
              {task.assigned_by_name && <span className="ml-2">· by {task.assigned_by_name}</span>}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
          </div>
        </div>

        {/* Progress */}
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Progress</span><span className="font-bold">{task.progress || 0}%</span>
          </div>
          <ProgressBar value={task.progress || 0} />
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          {task.deadline && (
            <span className={`flex items-center gap-1 font-semibold ${dl !== null && dl < 0 ? 'text-danger' : dl !== null && dl <= 3 ? 'text-warning' : ''}`}>
              <Calendar size={11} />
              {new Date(task.deadline).toLocaleDateString()}
              {dl !== null && (
                <span className="ml-1">
                  {dl < 0 ? `(${Math.abs(dl)}d overdue)` : dl === 0 ? '(due today)' : `(${dl}d left)`}
                </span>
              )}
            </span>
          )}
          {task.estimated_hours && (
            <span className="flex items-center gap-1"><Clock size={11} /> {task.estimated_hours}h est.</span>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {isEditable && (
            <Button size="sm" variant="outline" onClick={() => setModal('progress')}>
              <Edit3 size={13} className="mr-1" /> Progress
            </Button>
          )}
          {isEditable && (
            <select
              disabled={statusSaving}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-semibold outline-none"
              value={task.status}
              onChange={e => changeStatus(e.target.value)}
            >
              {EMPLOYEE_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          )}
          {canSubmit && (
            <Button size="sm" isLoading={submitSaving} onClick={submit}>
              <Send size={13} className="mr-1" /> Submit
            </Button>
          )}
          <button onClick={() => setExpanded(e => !e)}
            className="ml-auto flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            {expanded ? <><ChevronUp size={13} /> Less</> : <><ChevronDown size={13} /> More</>}
          </button>
        </div>

        {/* Expanded section */}
        {expanded && (
          <div className="mt-1 space-y-3 border-t border-border pt-3">
            {task.description && (
              <p className="text-xs text-muted-foreground leading-relaxed">{task.description}</p>
            )}
            {/* Secondary actions */}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setModal('note')}>
                <MessageSquare size={12} className="mr-1" /> Note
              </Button>
              <Button size="sm" variant="outline" onClick={() => setModal('blocker')}>
                <AlertTriangle size={12} className="mr-1 text-danger" /> Blocker
              </Button>
              <Button size="sm" variant="outline" onClick={() => setModal('extension')}>
                <Calendar size={12} className="mr-1" /> Extension
              </Button>
              <Button size="sm" variant="ghost" onClick={getAiHint} disabled={aiLoading}>
                <Zap size={12} className="mr-1 text-primary" /> {aiLoading ? 'AI…' : 'AI Tip'}
              </Button>
            </div>
            {/* AI hint */}
            {aiHint && (
              <div className="rounded-lg bg-primary/5 p-3 text-xs text-muted-foreground leading-relaxed">
                <p className="mb-1 font-bold text-primary">AI Tip</p>
                <AiMarkdown content={aiHint} />
              </div>
            )}
          </div>
        )}
      </Card>

      {modal === 'progress'  && <ProgressModal  task={task} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'note'      && <NoteModal      task={task} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'blocker'   && <BlockerModal   task={task} onClose={() => setModal(null)} onDone={done} />}
      {modal === 'extension' && <ExtensionModal task={task} onClose={() => setModal(null)} onDone={done} />}
    </>
  );
};

/* ── main ────────────────────────────────────────────────── */
const MyTasks = () => {
  const [tasks, setTasks]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [filter, setFilter]     = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [search, setSearch]     = useState('');
  const [sort, setSort]         = useState('priority');

  const load = async () => {
    setLoading(true);
    try {
      const res = await employeePortalApi.tasks();
      setTasks(res.data || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = tasks.filter(t =>
      (!filter || t.status === filter) &&
      (!priorityFilter || t.priority === priorityFilter) &&
      (!projectFilter || String(t.project_id || t.project_title || '') === projectFilter) &&
      (!search || [t.title, t.description, t.project_title].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()))
    );
    return [...list].sort((a, b) => {
      if (sort === 'priority') {
        const rank = { CRITICAL: 0, URGENT: 1, HIGH: 2, MEDIUM: 3, LOW: 4 };
        return (rank[a.priority] ?? 5) - (rank[b.priority] ?? 5);
      }
      if (sort === 'progress') return (b.progress || 0) - (a.progress || 0);
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
  }, [tasks, filter, priorityFilter, projectFilter, search, sort]);

  const projectOptions = useMemo(() => {
    const map = new Map();
    tasks.forEach(task => {
      const value = String(task.project_id || task.project_title || '');
      if (value) map.set(value, task.project_title || `Project #${task.project_id}`);
    });
    return [...map.entries()].map(([value, label]) => ({ value, label }));
  }, [tasks]);

  const resetFilters = () => {
    setFilter('');
    setPriorityFilter('');
    setProjectFilter('');
    setSearch('');
    setSort('priority');
  };

  /* Summary counts */
  const counts = useMemo(() => ({
    active:  tasks.filter(t => ['IN_PROGRESS', 'ASSIGNED', 'PENDING'].includes(t.status)).length,
    overdue: tasks.filter(t => t.deadline && !['COMPLETED','CANCELLED'].includes(t.status) && new Date(t.deadline) < new Date()).length,
    done:    tasks.filter(t => t.status === 'COMPLETED').length,
  }), [tasks]);

  if (loading) return <Loading message="Loading your tasks..." />;
  if (error)   return <ErrorState description={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="My Tasks" description="Update progress, submit work, report blockers, and request extensions.">
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      {/* Mini KPIs */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active', value: counts.active, cls: 'text-primary' },
          { label: 'Overdue', value: counts.overdue, cls: 'text-danger' },
          { label: 'Completed', value: counts.done, cls: 'text-success' },
        ].map(k => (
          <Card key={k.label} className="text-center py-4">
            <p className={`text-2xl font-black ${k.cls}`}>{k.value}</p>
            <p className="text-xs font-semibold text-muted-foreground">{k.label}</p>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_repeat(4,minmax(150px,1fr))_auto]">
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Search</span>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Status</span>
            <select value={filter} onChange={e => setFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20">
              {FILTERS.map(status => <option key={status || 'ALL'} value={status}>{status ? status.replace('_', ' ') : 'All statuses'}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Priority</span>
            <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20">
              {PRIORITY_FILTERS.map(priority => <option key={priority || 'ALL'} value={priority}>{priority || 'All priorities'}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Project</span>
            <select value={projectFilter} onChange={e => setProjectFilter(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20">
              <option value="">All projects</option>
              {projectOptions.map(project => <option key={project.value} value={project.value}>{project.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Sort</span>
            <select value={sort} onChange={e => setSort(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20">
              <option value="priority">Priority</option>
              <option value="progress">Progress</option>
              <option value="updated">Last updated</option>
            </select>
          </label>
          <div className="flex items-end">
            <Button variant="outline" leftIcon={<RotateCcw size={15} />} onClick={resetFilters}>Reset</Button>
          </div>
        </div>
        <p className="mt-3 text-xs font-medium text-muted-foreground">
          Showing {filtered.length} of {tasks.length} tasks
        </p>
      </Card>
      {false && (
      <div>
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search tasks…"
            className="h-9 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map(s => (
            <button key={s || 'ALL'} onClick={() => setFilter(s)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${filter === s ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {s || 'All'}
            </button>
          ))}
        </div>
        <select value={sort} onChange={e => setSort(e.target.value)}
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none">
          <option value="priority">Priority</option>
          <option value="progress">Progress</option>
          <option value="updated">Last updated</option>
        </select>
      </div>
      )}

      {/* Task cards */}
      {filtered.length === 0
        ? <EmptyState icon={Flag} title="No tasks match this filter" />
        : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filtered.map(task => <TaskCard key={task.id} task={task} onRefresh={load} />)}
          </div>
        )
      }
    </div>
  );
};

export default MyTasks;
