import { useState, useEffect } from 'react';
import Modal from '../common/Modal';

const DepartmentFormModal = ({ isOpen, onClose, onSubmit, department = null, departmentHeads = [] }) => {
  const isEdit = !!department;
  const [form, setForm] = useState({ name: '', description: '', department_head_id: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (department) {
      setForm({
        name: department.name || '',
        description: department.description || '',
        department_head_id: department.department_head_id || '',
      });
    } else {
      setForm({ name: '', description: '', department_head_id: '' });
    }
    setErrors({});
  }, [department, isOpen]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit({ ...form, department_head_id: form.department_head_id || null });
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || 'Operation failed';
      alert(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (field) => ({
    width: '100%', padding: '9px 12px',
    border: `1px solid ${errors[field] ? '#ef4444' : 'var(--border-color)'}`,
    borderRadius: 6, fontSize: 14, outline: 'none',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit Department' : 'Create Department'}
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Update' : 'Create'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Name <span style={{ color: '#ef4444' }}>*</span></label>
          <input style={inputStyle('name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Department name" />
          {errors.name && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.name}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea style={{ ...inputStyle('description'), minHeight: 80, resize: 'vertical' }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Department description" />
        </div>
        <div className="form-group">
          <label className="form-label">Department Head</label>
          <select style={inputStyle('department_head_id')} value={form.department_head_id} onChange={(e) => setForm({ ...form, department_head_id: e.target.value })}>
            <option value="">Select Head</option>
            {departmentHeads.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
          </select>
        </div>
      </form>
    </Modal>
  );
};

export default DepartmentFormModal;