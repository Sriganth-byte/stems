import { useState } from 'react';
import { BrainCircuit, FileText, Search, ShieldAlert, Sparkles } from 'lucide-react';
import Button from '../common/Button';
import aiApi from './aiApi';
import AiResultModal from './AiResultModal';

const AiQuickActions = ({ type = 'dashboard', entityId, role, projectHasClient = false }) => {
  const [modal, setModal] = useState({ open: false, title: '', result: '', error: '', loading: false, run: null });

  const runAction = async (title, action) => {
    const run = async () => {
      setModal((prev) => ({ ...prev, open: true, title, loading: true, error: '', run }));
      try {
        const response = await action();
        setModal((prev) => ({ ...prev, result: response.data, loading: false }));
      } catch (err) {
        setModal((prev) => ({ ...prev, error: err.response?.data?.message || 'AI assistant is currently unavailable. Please try again later.', loading: false }));
      }
    };
    await run();
  };

  const actions = [];
  if (type === 'dashboard') {
    actions.push(['Generate Insights', <BrainCircuit size={16} />, () => aiApi.dashboardInsights({ current_page: 'dashboard' })]);
  }
  if (type === 'project' && entityId) {
    actions.push(['AI Summary', <Sparkles size={16} />, () => aiApi.projectSummary(entityId)]);
    actions.push(['Analyze Risk', <ShieldAlert size={16} />, () => aiApi.projectRisk(entityId)]);
    if (projectHasClient || ['ADMIN', 'PROJECT_MANAGER'].includes(role)) {
      actions.push(['Generate Client Summary', <FileText size={16} />, () => aiApi.projectSummary(entityId)]);
    }
  }
  if (type === 'task' && entityId) {
    actions.push(['AI Summary', <Sparkles size={16} />, () => aiApi.taskSummary(entityId)]);
    actions.push(['Analyze Risk', <ShieldAlert size={16} />, () => aiApi.taskRisk(entityId)]);
    actions.push(['Generate Status Update', <FileText size={16} />, () => aiApi.statusUpdate(entityId, 'Draft a concise status update for this task.')]);
  }
  if (type === 'reports') {
    actions.push(['Explain Report', <FileText size={16} />, () => aiApi.explainReport({ report_type: 'current_page' })]);
  }
  if (type === 'search') {
    actions.push(['AI Search', <Search size={16} />, () => aiApi.search('Show urgent blocked tasks due this week')]);
  }

  if (!actions.length) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.map(([label, icon, action]) => (
          <Button key={label} variant="outline" size="sm" leftIcon={icon} onClick={() => runAction(label, action)}>
            {label}
          </Button>
        ))}
      </div>
      <AiResultModal
        open={modal.open}
        title={modal.title}
        result={modal.result}
        loading={modal.loading}
        error={modal.error}
        onClose={() => setModal((prev) => ({ ...prev, open: false }))}
        onRetry={modal.run}
      />
    </>
  );
};

export default AiQuickActions;
