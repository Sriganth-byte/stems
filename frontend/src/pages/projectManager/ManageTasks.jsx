import { useEffect, useMemo, useState } from 'react';
import { Edit3, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { managerApi } from '../../api/roleApi';
import DataTable from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { toast } from '../../components/common/Toast';
import Modal from '../../components/common/Modal';

const emptyForm = { title: '', description: '', project_id: '', assigned_to: '', priority: 'MEDIUM', status: 'PENDING', progress: 0, estimated_hours: '', start_date: '', deadline: '' };
const TASK_STATUSES = ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REWORK_REQUIRED', 'DELAYED', 'COMPLETED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL'];

const ManageTasks = () => {
  const [state, setState] = useState({ loading: true, error: '', rows: [] });
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState({ open: false, task: null, form: emptyForm, saving: false });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', project_id: '', assigned_to: '' });

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await managerApi.tasks();
      const projectRes = await managerApi.projects({ per_page: 100 });
      const workloadRes = await managerApi.workload();
      setProjects(projectRes.data?.items || []);
      setEmployees(workloadRes.data || []);
      setState({ loading: false, error: '', rows: res.data?.items || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load tasks', rows: [] });
    }
  };

  const openModal = (task = null) => setModal({
    open: true,
    task,
    saving: false,
    form: task ? {
      title: task.title || '',
      description: task.description || '',
      project_id: task.project_id || '',
      assigned_to: task.assigned_to || '',
      priority: task.priority || 'MEDIUM',
      status: task.status || 'PENDING',
      progress: task.progress ?? 0,
      estimated_hours: task.estimated_hours || '',
      start_date: task.start_date || '',
      deadline: task.deadline || '',
    } : emptyForm,
  });

  const saveTask = async () => {
    setModal(prev => ({ ...prev, saving: true }));
    try {
      const payload = Object.fromEntries(Object.entries(modal.form).filter(([, value]) => value !== '' && value !== null && value !== undefined));
      if (payload.project_id) payload.project_id = Number(payload.project_id);
      if (payload.assigned_to) payload.assigned_to = Number(payload.assigned_to);
      if (payload.progress !== undefined) payload.progress = Number(payload.progress);
      if (payload.estimated_hours) payload.estimated_hours = Number(payload.estimated_hours);
      if (modal.task) {
        // project_id is immutable — do not send on update
        const { project_id: _ignored, ...updatePayload } = payload;
        await managerApi.updateTask(modal.task.id, updatePayload);
      } else {
        delete payload.status;
        delete payload.progress;
        await managerApi.createTask(payload);
      }
      toast.success(modal.task ? 'Task updated' : 'Task created');
      setModal({ open: false, task: null, form: emptyForm, saving: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
      setModal(prev => ({ ...prev, saving: false }));
    }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete ${task.title}?`)) return;
    try {
      await managerApi.deleteTask(task.id);
      toast.success('Task deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const approve = async (task) => {
    try {
      await managerApi.approveTask(task.id);
      toast.success('Task approved');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve task');
    }
  };

  useEffect(() => { load(); }, []);

  const filteredTasks = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();
    return state.rows.filter(task => {
      const project = projects.find(p => Number(p.id) === Number(task.project_id));
      const assignee = employees.find(e => Number(e.user_id) === Number(task.assigned_to));
      const haystack = [task.title, task.description, project?.title, assignee?.name].filter(Boolean).join(' ').toLowerCase();
      return (
        (!needle || haystack.includes(needle)) &&
        (!filters.status || task.status === filters.status) &&
        (!filters.priority || task.priority === filters.priority) &&
        (!filters.project_id || Number(task.project_id) === Number(filters.project_id)) &&
        (!filters.assigned_to || Number(task.assigned_to) === Number(filters.assigned_to))
      );
    });
  }, [state.rows, projects, employees, filters]);

  const resetFilters = () => setFilters({ search: '', status: '', priority: '', project_id: '', assigned_to: '' });

  if (state.loading) return <Loading message="Loading tasks..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Manage Tasks" description="Create, assign, review, and rebalance project tasks.">
        <Button leftIcon={<Plus size={16} />} onClick={() => openModal()}>New Task</Button>
      </PageHeader>
      <DataTable
        searchValue={filters.search}
        onSearchInputChange={(value) => setFilters(prev => ({ ...prev, search: value }))}
        searchPlaceholder="Search tasks..."
        onSearch={(value) => setFilters(prev => ({ ...prev, search: value }))}
        actions={(
          <div className="flex flex-wrap items-center justify-end gap-2">
            <select
              value={filters.status}
              onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="h-10 min-w-32 rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Task status filter"
            >
              <option value="">Status</option>
              {TASK_STATUSES.map(status => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
            </select>
            <select
              value={filters.priority}
              onChange={e => setFilters(prev => ({ ...prev, priority: e.target.value }))}
              className="h-10 min-w-32 rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Task priority filter"
            >
              <option value="">Priority</option>
              {PRIORITIES.map(priority => <option key={priority} value={priority}>{priority}</option>)}
            </select>
            <select
              value={filters.project_id}
              onChange={e => setFilters(prev => ({ ...prev, project_id: e.target.value }))}
              className="h-10 min-w-40 rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Task project filter"
            >
              <option value="">Project</option>
              {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select>
            <select
              value={filters.assigned_to}
              onChange={e => setFilters(prev => ({ ...prev, assigned_to: e.target.value }))}
              className="h-10 min-w-40 rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Task assignee filter"
            >
              <option value="">Assignee</option>
              {employees.map(employee => <option key={employee.user_id} value={employee.user_id}>{employee.name}</option>)}
            </select>
            <Button variant="outline" leftIcon={<RotateCcw size={15} />} onClick={resetFilters}>Reset</Button>
          </div>
        )}
        columns={[
          { title: 'Task', key: 'title', render: (v, row) => <div><p className="font-bold">{v}</p><p className="text-xs text-muted-foreground">Project #{row.project_id}</p></div> },
          { title: 'Status', key: 'status', render: v => <StatusBadge status={v} /> },
          { title: 'Priority', key: 'priority', render: v => <PriorityBadge priority={v} /> },
          { title: 'Progress', key: 'progress', render: v => <div className="min-w-32"><ProgressBar value={v} /></div> },
          { title: 'Deadline', key: 'deadline', render: v => v ? new Date(v).toLocaleDateString() : '-' },
        ]}
        data={filteredTasks.map(task => ({
          ...task,
          actions: (
            <div className="flex justify-end gap-1">
              {task.status === 'SUBMITTED' && <Button size="sm" onClick={() => approve(task)}>Approve</Button>}
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openModal(task)}><Edit3 size={15} /></Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-danger" onClick={() => deleteTask(task)}><Trash2 size={15} /></Button>
            </div>
          ),
        }))}
        emptyMessage="No tasks match these filters"
      />
      <Modal
        isOpen={modal.open}
        onClose={() => setModal({ open: false, task: null, form: emptyForm, saving: false })}
        title={modal.task ? 'Edit Task' : 'New Task'}
        footer={<><Button variant="outline" onClick={() => setModal({ open: false, task: null, form: emptyForm, saving: false })}>Cancel</Button><Button isLoading={modal.saving} onClick={saveTask}>Save</Button></>}
      >
        <div className="grid gap-4">
          <input className="h-10 rounded-lg border border-input bg-background px-3 text-sm" placeholder="Task title" value={modal.form.title} onChange={e => setModal(m => ({ ...m, form: { ...m.form, title: e.target.value } }))} />
          <textarea className="min-h-24 rounded-lg border border-input bg-background px-3 py-2 text-sm" placeholder="Description" value={modal.form.description} onChange={e => setModal(m => ({ ...m, form: { ...m.form, description: e.target.value } }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.project_id} onChange={e => setModal(m => ({ ...m, form: { ...m.form, project_id: e.target.value } }))}>
              <option value="">Select project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.assigned_to} onChange={e => setModal(m => ({ ...m, form: { ...m.form, assigned_to: e.target.value } }))}>
              <option value="">Unassigned</option>
              {employees.map(e => <option key={e.user_id} value={e.user_id}>{e.name}</option>)}
            </select>
            <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.status} onChange={e => setModal(m => ({ ...m, form: { ...m.form, status: e.target.value } }))}>
              {['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'REWORK_REQUIRED', 'DELAYED', 'COMPLETED'].map(v => <option key={v}>{v}</option>)}
            </select>
            <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.priority} onChange={e => setModal(m => ({ ...m, form: { ...m.form, priority: e.target.value } }))}>
              {['LOW', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL'].map(v => <option key={v}>{v}</option>)}
            </select>
            <input type="number" min="0" max="100" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" placeholder="Progress" value={modal.form.progress} onChange={e => setModal(m => ({ ...m, form: { ...m.form, progress: e.target.value } }))} />
            <input type="number" min="0" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" placeholder="Estimated hours" value={modal.form.estimated_hours} onChange={e => setModal(m => ({ ...m, form: { ...m.form, estimated_hours: e.target.value } }))} />
            <input type="date" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.start_date} onChange={e => setModal(m => ({ ...m, form: { ...m.form, start_date: e.target.value } }))} />
            <input type="date" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.deadline} onChange={e => setModal(m => ({ ...m, form: { ...m.form, deadline: e.target.value } }))} />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ManageTasks;
