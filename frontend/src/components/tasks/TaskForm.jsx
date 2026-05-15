import { useState } from 'react';

const TaskForm = ({ initialData = {}, projects = [], employees = [], onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    project_id: '',
    assigned_to: '',
    priority: 'MEDIUM',
    estimated_hours: '',
    start_date: '',
    deadline: '',
    ...initialData
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      <div className="card-header">
        <span className="card-title">{initialData.id ? 'Edit Task' : 'Create Task'}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
          <label className="form-label">Title *</label>
          <input className="input" name="title" value={formData.title} onChange={handleChange} required />
        </div>

        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
          <label className="form-label">Description</label>
          <textarea className="input" name="description" value={formData.description} onChange={handleChange}
            style={{ minHeight: '80px', resize: 'vertical' }} />
        </div>

        <div className="form-group">
          <label className="form-label">Project *</label>
          <select className="input" name="project_id" value={formData.project_id} onChange={handleChange} required>
            <option value="">Select Project</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Assigned To</label>
          <select className="input" name="assigned_to" value={formData.assigned_to} onChange={handleChange}>
            <option value="">Select Employee</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Priority</label>
          <select className="input" name="priority" value={formData.priority} onChange={handleChange}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Estimated Hours</label>
          <input className="input" type="number" name="estimated_hours" value={formData.estimated_hours} onChange={handleChange} min="0" step="0.5" />
        </div>

        <div className="form-group">
          <label className="form-label">Start Date</label>
          <input className="input" type="date" name="start_date" value={formData.start_date} onChange={handleChange} />
        </div>

        <div className="form-group">
          <label className="form-label">Deadline</label>
          <input className="input" type="date" name="deadline" value={formData.deadline} onChange={handleChange} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
        <button type="button" className="btn btn-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">
          {initialData.id ? 'Update Task' : 'Create Task'}
        </button>
      </div>
    </form>
  );
};

export default TaskForm;