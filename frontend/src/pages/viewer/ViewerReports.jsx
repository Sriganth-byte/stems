import { useEffect, useState } from 'react';
import reportsApi from '../../api/reportsApi';
import DataTable from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';

const ViewerReports = () => {
  const [state, setState] = useState({ loading: true, error: '', rows: [] });
  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await reportsApi.get('project-progress');
      setState({ loading: false, error: '', rows: res.data || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load reports', rows: [] });
    }
  };
  useEffect(() => { load(); }, []);
  if (state.loading) return <Loading message="Loading reports..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;
  return (
    <div className="space-y-6">
      <PageHeader title="Viewer Reports" description="Read-only project progress summaries.">
        <Button variant="outline" isDisabled>Export controlled by settings</Button>
      </PageHeader>
      <DataTable
        columns={[
          { title: 'Project', key: 'title' },
          { title: 'Status', key: 'status' },
          { title: 'Priority', key: 'priority' },
          { title: 'Tasks', key: 'total_tasks' },
          { title: 'Progress', key: 'progress', render: v => `${v}%` },
        ]}
        data={state.rows}
      />
    </div>
  );
};

export default ViewerReports;
