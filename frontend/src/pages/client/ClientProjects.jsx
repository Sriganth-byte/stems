import { useEffect, useState } from 'react';
import { clientPortalApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import AiQuickActions from '../../components/ai/AiQuickActions';

const ClientProjects = () => {
  const [state, setState] = useState({ loading: true, error: '', rows: [] });
  const load = async () => {
    setState(prev => ({ ...prev, loading: true, error: '' }));
    try {
      const res = await clientPortalApi.projects();
      setState({ loading: false, error: '', rows: res.data || [] });
    } catch (err) {
      setState({ loading: false, error: err.response?.data?.message || 'Failed to load projects', rows: [] });
    }
  };
  useEffect(() => { load(); }, []);
  if (state.loading) return <Loading message="Loading projects..." />;
  if (state.error) return <ErrorState description={state.error} onRetry={load} />;
  return (
    <div className="space-y-6">
      <PageHeader title="My Projects" description="Progress and delivery status for assigned projects.">
        <AiQuickActions type="search" />
      </PageHeader>
      {state.rows.length === 0 ? <EmptyState title="No assigned projects" /> : (
        <div className="grid gap-5 lg:grid-cols-2">
          {state.rows.map(project => (
            <Card key={project.id}>
              <div className="mb-4 flex items-start justify-between gap-4">
                <div><h3 className="font-bold text-foreground">{project.title}</h3><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{project.description || 'No description'}</p></div>
                <StatusBadge status={project.status} type="project" />
              </div>
              <div className="mb-4 flex gap-2"><PriorityBadge priority={project.priority} /></div>
              <ProgressBar value={project.progress || 0} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClientProjects;
