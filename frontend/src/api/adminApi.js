import api from './axiosConfig';

const BASE = '/admin';

export const adminApi = {
  // ── Dashboard ──
  getDashboardSummary: () => api.get(`${BASE}/dashboard/summary`).then(r => r.data),
  getRoleDistribution: () => api.get(`${BASE}/dashboard/role-distribution`).then(r => r.data),
  getTaskStatusDistribution: () => api.get(`${BASE}/dashboard/task-status-distribution`).then(r => r.data),
  getDepartmentPerformance: () => api.get(`${BASE}/dashboard/department-performance`).then(r => r.data),
  getRecentActivity: (limit = 10) => api.get(`${BASE}/dashboard/recent-activity?limit=${limit}`).then(r => r.data),

  // ── Users ──
  getUsers: (params = {}) => api.get(`${BASE}/users`, { params }).then(r => r.data),
  getUserSummary: () => api.get(`${BASE}/users/summary`).then(r => r.data),
  getUserEmailDomains: () => api.get(`${BASE}/users/email-domains`).then(r => r.data),
  getUserById: (id) => api.get(`${BASE}/users/${id}`).then(r => r.data),
  createUser: (data) => api.post(`${BASE}/users`, data).then(r => r.data),
  updateUser: (id, data) => api.put(`${BASE}/users/${id}`, data).then(r => r.data),
  updateUserStatus: (id, data) => api.patch(`${BASE}/users/${id}/status`, data).then(r => r.data),
  changeUserRole: (id, data) => api.patch(`${BASE}/users/${id}/role`, data).then(r => r.data),
  resetUserPassword: (id, data) => api.post(`${BASE}/users/${id}/reset-password`, data).then(r => r.data),
  bulkUpdateUserStatus: (data) => api.patch(`${BASE}/users/bulk/status`, data).then(r => r.data),
  bulkUpdateUserRole: (data) => api.patch(`${BASE}/users/bulk/role`, data).then(r => r.data),
  exportUsers: (params = {}) => api.get(`${BASE}/users/export`, { params, responseType: 'blob' }),
  deleteUser: (id) => api.delete(`${BASE}/users/${id}`).then(r => r.data),

  // ── Departments ──
  getDepartments: (params = {}) => api.get(`${BASE}/departments`, { params }).then(r => r.data),
  getDepartmentSummary: () => api.get(`${BASE}/departments/summary`).then(r => r.data),
  getDepartmentById: (id) => api.get(`${BASE}/departments/${id}`).then(r => r.data),
  getDepartmentDetails: (id) => api.get(`${BASE}/departments/${id}/details`).then(r => r.data),
  getDepartmentUsers: (id) => api.get(`${BASE}/departments/${id}/users`).then(r => r.data),
  getDepartmentProjects: (id) => api.get(`${BASE}/departments/${id}/projects`).then(r => r.data),
  getDepartmentTasks: (id) => api.get(`${BASE}/departments/${id}/tasks`).then(r => r.data),
  createDepartment: (data) => api.post(`${BASE}/departments`, data).then(r => r.data),
  updateDepartment: (id, data) => api.put(`${BASE}/departments/${id}`, data).then(r => r.data),
  deleteDepartment: (id) => api.delete(`${BASE}/departments/${id}`).then(r => r.data),
  assignDepartmentHead: (id, data) => api.patch(`${BASE}/departments/${id}/assign-head`, data).then(r => r.data),
  changeDepartmentHead: (id, data) => api.patch(`${BASE}/departments/${id}/head`, data).then(r => r.data),
  exportDepartments: (params = {}) => api.get(`${BASE}/departments/export`, { params, responseType: 'blob' }),

  // ── Projects ──
  getAdminProjects: (params = {}) => api.get(`${BASE}/projects`, { params }).then(r => r.data),
  getProjectSummary: () => api.get(`${BASE}/projects/summary`).then(r => r.data),
  getAdminProjectById: (id) => api.get(`${BASE}/projects/${id}`).then(r => r.data),
  getProjectDetails: (id) => api.get(`${BASE}/projects/${id}/details`).then(r => r.data),
  getProjectTasks: (id) => api.get(`${BASE}/projects/${id}/tasks`).then(r => r.data),
  getProjectTeam: (id) => api.get(`${BASE}/projects/${id}/team`).then(r => r.data),
  getProjectReport: (id) => api.get(`${BASE}/projects/${id}/report`).then(r => r.data),
  updateAdminProject: (id, data) => api.put(`${BASE}/projects/${id}`, data).then(r => r.data),
  updateProjectStatus: (id, data) => api.patch(`${BASE}/projects/${id}/status`, data).then(r => r.data),
  updateProjectPriority: (id, data) => api.patch(`${BASE}/projects/${id}/priority`, data).then(r => r.data),
  updateProjectManager: (id, data) => api.patch(`${BASE}/projects/${id}/manager`, data).then(r => r.data),
  updateProjectDeadline: (id, data) => api.patch(`${BASE}/projects/${id}/deadline`, data).then(r => r.data),
  deleteProject: (id) => api.delete(`${BASE}/projects/${id}`).then(r => r.data),
  exportProjects: (params = {}) => api.get(`${BASE}/projects/export`, { params, responseType: 'blob' }),

  // ── Tasks ──
  getAdminTasks: (params = {}) => api.get(`${BASE}/tasks`, { params }).then(r => r.data),
  getTaskSummary: () => api.get(`${BASE}/tasks/summary`).then(r => r.data),
  getAdminTaskById: (id) => api.get(`${BASE}/tasks/${id}`).then(r => r.data),
  getTaskDetails: (id) => api.get(`${BASE}/tasks/${id}/details`).then(r => r.data),
  getTaskProject: (id) => api.get(`${BASE}/tasks/${id}/project`).then(r => r.data),
  getTaskAssignee: (id) => api.get(`${BASE}/tasks/${id}/assignee`).then(r => r.data),
  getTaskReport: (id) => api.get(`${BASE}/tasks/${id}/report`).then(r => r.data),
  updateAdminTaskStatus: (id, data) => api.patch(`${BASE}/tasks/${id}/status`, data).then(r => r.data),
  updateTaskPriority: (id, data) => api.patch(`${BASE}/tasks/${id}/priority`, data).then(r => r.data),
  updateTaskAssignee: (id, data) => api.patch(`${BASE}/tasks/${id}/assignee`, data).then(r => r.data),
  updateTaskProgress: (id, data) => api.patch(`${BASE}/tasks/${id}/progress`, data).then(r => r.data),
  updateTaskDeadline: (id, data) => api.patch(`${BASE}/tasks/${id}/deadline`, data).then(r => r.data),
  deleteTask: (id, params = {}) => api.delete(`${BASE}/tasks/${id}`, { params }).then(r => r.data),
  exportTasks: (params = {}) => api.get(`${BASE}/tasks/export`, { params, responseType: 'blob' }),

  // ── Reports ──
  getProductivityReport: () => api.get(`${BASE}/reports/productivity`).then(r => r.data),
  getWorkloadReport: () => api.get(`${BASE}/reports/workload`).then(r => r.data),
  getDelayedTasksReport: () => api.get(`${BASE}/reports/delayed-tasks`).then(r => r.data),

  // ── Audit Logs ──
  getAuditLogs: (params = {}) => api.get(`${BASE}/audit-logs`, { params }).then(r => r.data),

};

export default adminApi;
