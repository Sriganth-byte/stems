import { useEffect, useState } from 'react';
import { clientPortalApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import { Textarea } from '../../components/common/FormElements';
import Loading from '../../components/common/Loading';
import ErrorState from '../../components/common/ErrorState';
import { toast } from '../../components/common/Toast';

const ProjectFeedback = () => {
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    clientPortalApi.projects().then(res => {
      setProjects(res.data || []);
      setSelected(res.data?.[0]?.id || '');
    }).catch(err => setError(err.response?.data?.message || 'Failed to load projects')).finally(() => setLoading(false));
  }, []);
  const submit = async () => {
    await clientPortalApi.feedback(selected, feedback);
    toast.success('Feedback submitted');
    setFeedback('');
  };
  if (loading) return <Loading message="Loading feedback form..." />;
  if (error) return <ErrorState description={error} />;
  return (
    <div className="space-y-6">
      <PageHeader title="Project Feedback" description="Submit project feedback or change requests." />
      <Card>
        <select className="mb-4 h-10 rounded-lg border border-input bg-card px-3 text-sm" value={selected} onChange={e => setSelected(e.target.value)}>
          {projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
        </select>
        <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Write client-visible feedback..." />
        <Button className="mt-4" onClick={submit} isDisabled={!selected || !feedback}>Submit Feedback</Button>
      </Card>
    </div>
  );
};

export default ProjectFeedback;
