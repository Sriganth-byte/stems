export const roleRoutes = {
  ADMIN: {
    home: '/admin/dashboard',
    sidebar: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: 'Dashboard' },
      { label: 'Users', path: '/admin/users', icon: 'Users' },
      { label: 'Departments', path: '/admin/departments', icon: 'Building2' },
      { label: 'Projects', path: '/admin/projects', icon: 'FolderKanban' },
      { label: 'Tasks', path: '/admin/tasks', icon: 'ListTodo' },
      { label: 'Reports', path: '/admin/reports', icon: 'BarChart3' },
      { label: 'Audit Logs', path: '/admin/audit-logs', icon: 'ScrollText' },
      { label: 'Settings', path: '/admin/settings', icon: 'Settings' },
    ],
  },
  DEPARTMENT_HEAD: {
    home: '/department/dashboard',
    sidebar: [
      { label: 'Dashboard', path: '/department/dashboard', icon: 'Dashboard' },
      { label: 'Projects', path: '/department/projects', icon: 'FolderKanban' },
      { label: 'Employees', path: '/department/employees', icon: 'Users' },
      { label: 'Tasks', path: '/department/tasks', icon: 'ListTodo' },
      { label: 'Reports', path: '/department/reports', icon: 'BarChart3' },
    ],
  },
  PROJECT_MANAGER: {
    home: '/manager/dashboard',
    sidebar: [
      { label: 'Dashboard', path: '/manager/dashboard', icon: 'Dashboard' },
      { label: 'Projects', path: '/manager/projects', icon: 'FolderKanban' },
      { label: 'Tasks', path: '/manager/tasks', icon: 'ListTodo' },
      { label: 'Reviews', path: '/manager/reviews', icon: 'ClipboardCheck' },
      { label: 'Team Workload', path: '/manager/workload', icon: 'Users' },
      { label: 'Reports', path: '/manager/reports', icon: 'BarChart3' },
    ],
  },
  EMPLOYEE: {
    home: '/employee/dashboard',
    sidebar: [
      { label: 'Dashboard', path: '/employee/dashboard', icon: 'Dashboard' },
      { label: 'My Tasks', path: '/employee/tasks', icon: 'ListTodo' },
      { label: 'Performance', path: '/employee/performance', icon: 'TrendingUp' },
    ],
  },
  CLIENT: {
    home: '/client/dashboard',
    sidebar: [
      { label: 'Dashboard', path: '/client/dashboard', icon: 'Dashboard' },
      { label: 'Projects', path: '/client/projects', icon: 'FolderKanban' },
      { label: 'Feedback', path: '/client/feedback', icon: 'MessageSquare' },
    ],
  },
  VIEWER: {
    home: '/viewer/dashboard',
    sidebar: [
      { label: 'Dashboard', path: '/viewer/dashboard', icon: 'Dashboard' },
      { label: 'Reports', path: '/viewer/reports', icon: 'BarChart3' },
    ],
  },
};

export const getSidebarItems = (role) => roleRoutes[role]?.sidebar || [];
export const getHomeRoute = (role) => roleRoutes[role]?.home || '/login';

export default roleRoutes;
