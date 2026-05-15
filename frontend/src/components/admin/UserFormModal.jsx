import { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { toast } from '../common/Toast';

const UserFormModal = ({ isOpen, onClose, onSubmit, user = null, departments = [] }) => {
  const isEdit = !!user;
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'EMPLOYEE',
    department_id: '', designation: '', phone: '', manager_id: '',
    skills: '', is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '', email: user.email || '', password: '',
        role: user.role || 'EMPLOYEE', department_id: user.department_id || '',
        designation: user.designation || '', phone: user.phone || '',
        manager_id: user.manager_id || '', skills: user.skills || '',
        is_active: user.is_active !== false,
      });
    } else {
      setForm({ name: '', email: '', password: '', role: 'EMPLOYEE', department_id: '', designation: '', phone: '', manager_id: '', skills: '', is_active: true });
    }
    setErrors({});
  }, [user, isOpen]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email';
    if (!isEdit && !form.password) e.password = 'Password is required';
    else if (!isEdit && form.password.length < 8) e.password = 'Min 8 characters';
    if (!isEdit && !form.role) e.role = 'Role is required';
    if (['EMPLOYEE', 'PROJECT_MANAGER', 'DEPARTMENT_HEAD'].includes(form.role) && !form.department_id) {
      e.department_id = 'Department required for this role';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const payload = { ...form };
    if (isEdit) {
      delete payload.password;
      if (!payload.password) delete payload.password;
    }
    if (!payload.department_id) payload.department_id = null;
    if (!payload.manager_id) payload.manager_id = null;
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Operation failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const inputStyle = (field) => ({
    width: '100%', padding: '9px 12px', border: `1px solid ${errors[field] ? '#ef4444' : 'var(--border-color)'}`,
    borderRadius: 6, fontSize: 14, outline: 'none', transition: 'border-color 0.2s',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit User' : 'Create User'} size="lg"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Update User' : 'Create User'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Name <span style={{ color: '#ef4444' }}>*</span></label>
            <input style={inputStyle('name')} value={form.name} onChange={handleChange('name')} placeholder="Full name" />
            {errors.name && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.name}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Email <span style={{ color: '#ef4444' }}>*</span></label>
            <input style={inputStyle('email')} value={form.email} onChange={handleChange('email')} placeholder="email@example.com" type="email" />
            {errors.email && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.email}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Password {!isEdit && <span style={{ color: '#ef4444' }}>*</span>}</label>
            <input style={inputStyle('password')} value={form.password} onChange={handleChange('password')} placeholder={isEdit ? 'Leave blank to keep' : 'Min 8 chars'} type="password" />
            {errors.password && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.password}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Role <span style={{ color: '#ef4444' }}>*</span></label>
            <select style={inputStyle('role')} value={form.role} onChange={handleChange('role')}>
              <option value="ADMIN">Admin</option>
              <option value="DEPARTMENT_HEAD">Department Head</option>
              <option value="PROJECT_MANAGER">Project Manager</option>
              <option value="EMPLOYEE">Employee</option>
              <option value="CLIENT">Client</option>
              <option value="VIEWER">Viewer</option>
            </select>
            {errors.role && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.role}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select style={inputStyle('department_id')} value={form.department_id} onChange={handleChange('department_id')}>
              <option value="">Select Department</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            {errors.department_id && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.department_id}</span>}
          </div>
          <div className="form-group">
            <label className="form-label">Designation</label>
            <input style={inputStyle('designation')} value={form.designation} onChange={handleChange('designation')} placeholder="e.g. Software Engineer" />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input style={inputStyle('phone')} value={form.phone} onChange={handleChange('phone')} placeholder="Phone number" />
          </div>
          <div className="form-group">
            <label className="form-label">Skills</label>
            <input style={inputStyle('skills')} value={form.skills} onChange={handleChange('skills')} placeholder="Python, React, SQL" />
          </div>
        </div>
        {isEdit && (
          <div className="form-group" style={{ marginTop: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_active} onChange={handleChange('is_active')} />
              <span style={{ fontSize: 14 }}>Active Account</span>
            </label>
          </div>
        )}
      </form>
    </Modal>
  );
};

export default UserFormModal;