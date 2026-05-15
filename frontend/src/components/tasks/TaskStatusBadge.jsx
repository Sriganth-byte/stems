import { STATUS_COLORS } from '../../utils/constants';

const TaskStatusBadge = ({ status }) => {
  const colorClass = STATUS_COLORS[status] || 'badge-secondary';

  return (
    <span className={`badge ${colorClass}`}>
      {status?.replace('_', ' ') || 'UNKNOWN'}
    </span>
  );
};

export default TaskStatusBadge;