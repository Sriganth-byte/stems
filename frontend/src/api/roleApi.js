import api from './axiosConfig';

export const departmentHeadApi = {
  dashboard: () => api.get('/department-head/dashboard').then(r => r.data),
  employees: () => api.get('/department-head/employees').then(r => r.data),
  createEmployee: (data) => api.post('/department-head/employees', data).then(r => r.data),
  updateEmployee: (id, data) => api.put(`/department-head/employees/${id}`, data).then(r => r.data),
  updateEmployeeStatus: (id, is_active) => api.patch(`/department-head/employees/${id}/status`, { is_active }).then(r => r.data),
  projects: () => api.get('/department-head/projects').then(r => r.data),
  createProject: (data) => api.post('/department-head/projects', data).then(r => r.data),
  updateProject: (id, data) => api.put(`/department-head/projects/${id}`, data).then(r => r.data),
  deleteProject: (id) => api.delete(`/department-head/projects/${id}`).then(r => r.data),
  tasks: () => api.get('/department-head/tasks').then(r => r.data),
  createTask: (data) => api.post('/department-head/tasks', data).then(r => r.data),
  updateTask: (id, data) => api.put(`/department-head/tasks/${id}`, data).then(r => r.data),
  updateTaskStatus: (id, status) => api.patch(`/department-head/tasks/${id}/status`, { status }).then(r => r.data),
  deleteTask: (id) => api.delete(`/department-head/tasks/${id}`).then(r => r.data),
  reports: () => api.get('/department-head/reports').then(r => r.data),
  workload: () => api.get('/department-head/workload').then(r => r.data),
  delayedTasks: () => api.get('/department-head/delayed-tasks').then(r => r.data),
  managersPerformance: () => api.get('/department-head/managers-performance').then(r => r.data),
};

export const managerApi = {
  dashboard: () => api.get('/manager/dashboard').then(r => r.data),
  projects: (params = {}) => api.get('/manager/projects', { params }).then(r => r.data),
  createProject: (data) => api.post('/manager/projects', data).then(r => r.data),
  project: (id) => api.get(`/manager/projects/${id}`).then(r => r.data),
  updateProject: (id, data) => api.put(`/manager/projects/${id}`, data).then(r => r.data),
  deleteProject: (id) => api.delete(`/manager/projects/${id}`).then(r => r.data),
  tasks: (params = {}) => api.get('/manager/tasks', { params }).then(r => r.data),
  createTask: (data) => api.post('/manager/tasks', data).then(r => r.data),
  task: (id) => api.get(`/manager/tasks/${id}`).then(r => r.data),
  updateTask: (id, data) => api.put(`/manager/tasks/${id}`, data).then(r => r.data),
  deleteTask: (id) => api.delete(`/manager/tasks/${id}`).then(r => r.data),
  approveTask: (id) => api.post(`/manager/tasks/${id}/approve`).then(r => r.data),
  rejectTask: (id, reason) => api.post(`/manager/tasks/${id}/reject`, { reason }).then(r => r.data),
  requestRework: (id, reason) => api.post(`/manager/tasks/${id}/request-rework`, { reason }).then(r => r.data),
  reassignTask: (id, assigned_to, reason) => api.post(`/manager/tasks/${id}/reassign`, { assigned_to, reason }).then(r => r.data),
  workload: () => api.get('/manager/team-workload').then(r => r.data),
  reviews: () => api.get('/manager/task-reviews').then(r => r.data),
  reports: () => api.get('/manager/reports').then(r => r.data),
};

export const employeePortalApi = {
  dashboard: () => api.get('/employee/dashboard').then(r => r.data),
  tasks: () => api.get('/employee/tasks').then(r => r.data),
  task: (id) => api.get(`/employee/tasks/${id}`).then(r => r.data),
  updateProgress: (id, progress, note) => api.patch(`/employee/tasks/${id}/progress`, { progress, note }).then(r => r.data),
  updateStatus: (id, status) => api.patch(`/employee/tasks/${id}/status`, { status }).then(r => r.data),
  submit: (id) => api.post(`/employee/tasks/${id}/submit`).then(r => r.data),
  blocker: (id, data) => api.post(`/employee/tasks/${id}/blocker`, data).then(r => r.data),
  note: (id, note) => api.post(`/employee/tasks/${id}/notes`, { note }).then(r => r.data),
  requestExtension: (id, data) => api.post(`/employee/tasks/${id}/request-extension`, data).then(r => r.data),
  performance: () => api.get('/employee/performance').then(r => r.data),
};

export const clientPortalApi = {
  dashboard: () => api.get('/client/dashboard').then(r => r.data),
  projects: () => api.get('/client/projects').then(r => r.data),
  project: (id) => api.get(`/client/projects/${id}`).then(r => r.data),
  milestones: (id) => api.get(`/client/projects/${id}/milestones`).then(r => r.data),
  deliverables: (id) => api.get(`/client/projects/${id}/deliverables`).then(r => r.data),
  comments: (id) => api.get(`/client/projects/${id}/comments`).then(r => r.data),
  feedback: (id, feedback) => api.post(`/client/projects/${id}/feedback`, { feedback }).then(r => r.data),
  approve: (id, comment) => api.post(`/client/projects/${id}/approve`, { comment }).then(r => r.data),
  requestChanges: (id, feedback) => api.post(`/client/projects/${id}/request-changes`, { feedback }).then(r => r.data),
};

export const viewerApi = {
  dashboard: () => api.get('/viewer/dashboard').then(r => r.data),
  reports: () => api.get('/viewer/reports').then(r => r.data),
  projects: () => api.get('/viewer/projects').then(r => r.data),
  tasks: () => api.get('/viewer/tasks').then(r => r.data),
};
