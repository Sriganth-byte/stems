import TaskStatusBadge from './TaskStatusBadge';
import { PRIORITY_COLORS } from '../../utils/constants';
import { formatDate } from '../../utils/formatDate';

const TaskTable = ({ tasks = [], onTaskClick, showProject = false }) => {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">✅</div>
        <h3>No tasks found</h3>
        <p>There are no tasks to display at the moment.</p>
      </div>
    );
  }

  return (
    <div className="card" style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead>
          <tr>
            <th>Title</th>
            {showProject && <th>Project</th>}
            <th>Status</th>
            <th>Priority</th>
            <th>Progress</th>
            <th>Deadline</th>
            <th>Assigned To</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr
              key={task.id}
              onClick={() => onTaskClick && onTaskClick(task)}
              style={{ cursor: onTaskClick ? 'pointer' : 'default' }}
            >
              <td style={{ fontWeight: 500 }}>{task.title}</td>
              {showProject && <td>{task.project_title || task.project_id}</td>}
              <td><TaskStatusBadge status={task.status} /></td>
              <td>
                <span className={`badge ${PRIORITY_COLORS[task.priority] || 'badge-secondary'}`}>
                  {task.priority}
                </span>
              </td>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div className="progress-bar" style={{ width: '80px' }}>
                    <div className="progress-bar-fill" style={{ width: `${task.progress || 0}%` }}></div>
                  </div>
                  <span style={{ fontSize: '12px' }}>{task.progress || 0}%</span>
                </div>
              </td>
              <td style={{ fontSize: '13px' }}>{formatDate(task.deadline)}</td>
              <td style={{ fontSize: '13px' }}>{task.assigned_to_name || task.assigned_to || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TaskTable;