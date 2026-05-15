import { useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { managerApi } from '../../api/roleApi';
import DataTable from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { StatusBadge } from '../../components/common/Badge';
import { toast } from '../../components/common/Toast';

const TaskReviews = () => {
  const [state, setState] = useState({ loading: true, error: '', rows: [] });
  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await managerApi.reviews();
      setState({ loading: false, error: '', rows: res.data || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load review queue', rows: [] });
    }
  };
  const act = async (task, action) => {
    try {
      if (action === 'approve') await managerApi.approveTask(task.id);
      if (action === 'rework') await managerApi.requestRework(task.id, 'Needs additional work');
      toast.success(action === 'approve' ? 'Task approved' : 'Rework requested');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review action failed');
    }
  };
  useEffect(() => { load(); }, []);
  if (state.loading) return <Loading message="Loading review queue..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;
  return (
    <div className="space-y-6">
      <PageHeader title="Task Reviews" description="Submitted tasks awaiting manager action." />
      {state.rows.length === 0 ? <EmptyState icon={ClipboardCheck} title="No submitted tasks" /> : (
        <DataTable
          columns={[
            { title: 'Task', key: 'title' },
            { title: 'Status', key: 'status', render: v => <StatusBadge status={v} /> },
            { title: 'Progress', key: 'progress', render: v => `${v}%` },
            { title: 'Submitted', key: 'updated_at', render: v => v ? new Date(v).toLocaleString() : '-' },
          ]}
          data={state.rows.map(task => ({
            ...task,
            actions: <div className="flex justify-end gap-2"><Button size="sm" onClick={() => act(task, 'approve')}>Approve</Button><Button size="sm" variant="outline" onClick={() => act(task, 'rework')}>Rework</Button></div>,
          }))}
        />
      )}
    </div>
  );
};

export default TaskReviews;
