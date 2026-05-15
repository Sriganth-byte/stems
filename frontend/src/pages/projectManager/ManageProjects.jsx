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
import Modal from '../../components/common/Modal';
import { toast } from '../../components/common/Toast';

const emptyForm = { title: '', description: '', status: 'PLANNING', priority: 'MEDIUM', start_date: '', deadline: '' };
const PROJECT_STATUSES = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL'];

const ManageProjects = () => {
  const [state, setState] = useState({ loading: true, error: '', rows: [] });
  const [modal, setModal] = useState({ open: false, project: null, form: emptyForm, saving: false });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });

  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await managerApi.projects();
      setState({ loading: false, error: '', rows: res.data?.items || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load projects', rows: [] });
    }
  };

  useEffect(() => { load(); }, []);

  const filteredProjects = useMemo(() => {
    const needle = filters.search.trim().toLowerCase();
    return state.rows.filter(project => {
      const haystack = [project.title, project.description].filter(Boolean).join(' ').toLowerCase();
      return (
        (!needle || haystack.includes(needle)) &&
        (!filters.status || project.status === filters.status) &&
        (!filters.priority || project.priority === filters.priority)
      );
    });
  }, [state.rows, filters]);

  const resetFilters = () => setFilters({ search: '', status: '', priority: '' });

  const openModal = (project = null) => setModal({
    open: true,
    project,
    saving: false,
    form: project ? {
      title: project.title || '',
      description: project.description || '',
      status: project.status || 'PLANNING',
      priority: project.priority || 'MEDIUM',
      start_date: project.start_date || '',
      deadline: project.deadline || '',
    } : emptyForm,
  });

  const saveProject = async () => {
    setModal(prev => ({ ...prev, saving: true }));
    try {
      const payload = Object.fromEntries(Object.entries(modal.form).filter(([, value]) => value !== ''));
      if (modal.project) await managerApi.updateProject(modal.project.id, payload);
      else await managerApi.createProject(payload);
      toast.success(modal.project ? 'Project updated' : 'Project created');
      setModal({ open: false, project: null, form: emptyForm, saving: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save project');
      setModal(prev => ({ ...prev, saving: false }));
    }
  };

  const deleteProject = async (project) => {
    if (!window.confirm(`Delete ${project.title}?`)) return;
    try {
      await managerApi.deleteProject(project.id);
      toast.success('Project deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete project');
    }
  };

  if (state.loading) return <Loading message="Loading projects..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Manage Projects" description="Projects assigned to you.">
        <Button leftIcon={<Plus size={16} />} onClick={() => openModal()}>New Project</Button>
      </PageHeader>
      <DataTable
        searchValue={filters.search}
        onSearchInputChange={(value) => setFilters(prev => ({ ...prev, search: value }))}
        searchPlaceholder="Search projects..."
        onSearch={(value) => setFilters(prev => ({ ...prev, search: value }))}
        actions={(
          <div className="flex flex-wrap items-center justify-end gap-2">
            <select
              value={filters.status}
              onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}
              className="h-10 min-w-36 rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Project status filter"
            >
              <option value="">Status</option>
              {PROJECT_STATUSES.map(status => <option key={status} value={status}>{status.replace('_', ' ')}</option>)}
            </select>
            <select
              value={filters.priority}
              onChange={e => setFilters(prev => ({ ...prev, priority: e.target.value }))}
              className="h-10 min-w-36 rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Project priority filter"
            >
              <option value="">Priority</option>
              {PRIORITIES.map(priority => <option key={priority} value={priority}>{priority}</option>)}
            </select>
            <Button variant="outline" leftIcon={<RotateCcw size={15} />} onClick={resetFilters}>Reset</Button>
          </div>
        )}
        columns={[
          { title: 'Project', key: 'title', render: (v, row) => <div><p className="font-bold">{v}</p><p className="max-w-md truncate text-xs text-muted-foreground">{row.description || 'No description'}</p></div> },
          { title: 'Status', key: 'status', render: v => <StatusBadge status={v} type="project" /> },
          { title: 'Priority', key: 'priority', render: v => <PriorityBadge priority={v} /> },
          { title: 'Deadline', key: 'deadline', render: v => v ? new Date(v).toLocaleDateString() : '-' },
          { title: 'Progress', key: 'progress', render: v => <div className="min-w-32"><ProgressBar value={v || 0} /></div> },
        ]}
        data={filteredProjects.map(project => ({
          ...project,
          actions: (
            <div className="flex justify-end gap-1">
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openModal(project)}><Edit3 size={15} /></Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-danger" onClick={() => deleteProject(project)}><Trash2 size={15} /></Button>
            </div>
          ),
        }))}
        emptyMessage="No projects match these filters"
      />
      <Modal
        isOpen={modal.open}
        onClose={() => setModal({ open: false, project: null, form: emptyForm, saving: false })}
        title={modal.project ? 'Edit Project' : 'New Project'}
        footer={<><Button variant="outline" onClick={() => setModal({ open: false, project: null, form: emptyForm, saving: false })}>Cancel</Button><Button isLoading={modal.saving} onClick={saveProject}>Save</Button></>}
      >
        <div className="grid gap-4">
          <input className="h-10 rounded-lg border border-input bg-background px-3 text-sm" placeholder="Project title" value={modal.form.title} onChange={e => setModal(m => ({ ...m, form: { ...m.form, title: e.target.value } }))} />
          <textarea className="min-h-24 rounded-lg border border-input bg-background px-3 py-2 text-sm" placeholder="Description" value={modal.form.description} onChange={e => setModal(m => ({ ...m, form: { ...m.form, description: e.target.value } }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.status} onChange={e => setModal(m => ({ ...m, form: { ...m.form, status: e.target.value } }))}>
              {['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'].map(v => <option key={v}>{v}</option>)}
            </select>
            <select className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.priority} onChange={e => setModal(m => ({ ...m, form: { ...m.form, priority: e.target.value } }))}>
              {['LOW', 'MEDIUM', 'HIGH', 'URGENT', 'CRITICAL'].map(v => <option key={v}>{v}</option>)}
            </select>
            <input type="date" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.start_date} onChange={e => setModal(m => ({ ...m, form: { ...m.form, start_date: e.target.value } }))} />
            <input type="date" className="h-10 rounded-lg border border-input bg-background px-3 text-sm" value={modal.form.deadline} onChange={e => setModal(m => ({ ...m, form: { ...m.form, deadline: e.target.value } }))} />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ManageProjects;
