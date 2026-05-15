const ROLE_STYLES = {
  ADMIN: { bg: '#ede9fe', color: '#6d28d9', label: 'Admin' },
  DEPARTMENT_HEAD: { bg: '#dbeafe', color: '#1d4ed8', label: 'Dept Head' },
  PROJECT_MANAGER: { bg: '#d1fae5', color: '#047857', label: 'PM' },
  EMPLOYEE: { bg: '#fef3c7', color: '#b45309', label: 'Employee' },
  CLIENT: { bg: '#fce7f3', color: '#be185d', label: 'Client' },
  VIEWER: { bg: '#f1f5f9', color: '#475569', label: 'Viewer' },
};

const RoleBadge = ({ role }) => {
  const s = ROLE_STYLES[role] || { bg: '#f1f5f9', color: '#475569', label: role };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 12,
      backgroundColor: s.bg, color: s.color, fontSize: 12, fontWeight: 600,
      whiteSpace: 'nowrap',
    }}>
      {s.label}
    </span>
  );
};

export default RoleBadge;