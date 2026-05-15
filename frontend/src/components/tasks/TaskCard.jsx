import TaskStatusBadge from './TaskStatusBadge';
import { PRIORITY_COLORS } from '../../utils/constants';
import { formatDate } from '../../utils/formatDate';

const TaskCard = ({ task, onClick }) => {
  return (
    <div
      className="card"
      style={{ cursor: onClick ? 'pointer' : 'default', transition: 'transform 0.2s' }}
      onClick={() => onClick && onClick(task)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
        <h4 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>{task.title}</h4>
        <TaskStatusBadge status={task.status} />
      </div>
      {task.description && (
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px', lineHeight: 1.4 }}>
          {task.description.length > 100 ? `${task.description.substring(0, 100)}...` : task.description}
        </p>
      )}
      <div className="progress-bar" style={{ marginBottom: '10px' }}>
        <div className="progress-bar-fill" style={{ width: `${task.progress || 0}%` }}></div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-secondary)' }}>
        <span>
          Priority: <span className={`badge ${PRIORITY_COLORS[task.priority] || 'badge-secondary'}`}>{task.priority}</span>
        </span>
        <span>Due: {formatDate(task.deadline)}</span>
      </div>
    </div>
  );
};

export default TaskCard;