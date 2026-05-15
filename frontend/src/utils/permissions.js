import { USER_ROLES } from './constants';

export const canManageUsers = (role) => role === USER_ROLES.ADMIN;
export const canManageDepartments = (role) => role === USER_ROLES.ADMIN;
export const canManageProjects = (role) => [USER_ROLES.ADMIN, USER_ROLES.PROJECT_MANAGER].includes(role);
export const canManageTasks = (role) => [USER_ROLES.ADMIN, USER_ROLES.PROJECT_MANAGER].includes(role);
export const canViewAllTasks = (role) => [USER_ROLES.ADMIN, USER_ROLES.DEPARTMENT_HEAD, USER_ROLES.PROJECT_MANAGER].includes(role);
export const canApproveTasks = (role) => [USER_ROLES.ADMIN, USER_ROLES.PROJECT_MANAGER].includes(role);
export const canViewDepartmentData = (role) => [USER_ROLES.ADMIN, USER_ROLES.DEPARTMENT_HEAD].includes(role);
export const canViewAuditLogs = (role) => role === USER_ROLES.ADMIN;
export const canCreateUsers = (role) => role === USER_ROLES.ADMIN;
export const canAssignTasks = (role) => [USER_ROLES.ADMIN, USER_ROLES.PROJECT_MANAGER].includes(role);
