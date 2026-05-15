import { useState, useEffect } from 'react';
import departmentApi from '../../api/departmentApi';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';

const ManageDepartments = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const res = await departmentApi.getDepartments();
      if (res.success) setDepartments(res.data || []);
    } catch (err) {
      console.error('Failed to load departments', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading message="Loading departments..." />;

  return (
    <div>
      <h2 style={{ marginBottom: '20px', fontSize: '22px' }}>Manage Departments</h2>

      {departments.length === 0 ? (
        <EmptyState icon="🏢" title="No departments found" description="Create your first department to get started." />
      ) : (
        <div className="grid grid-3">
          {departments.map(dept => (
            <div key={dept.id} className="card">
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>{dept.name}</h3>
              {dept.description && (
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '10px' }}>{dept.description}</p>
              )}
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Department Head ID: {dept.department_head_id || 'Not assigned'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageDepartments;