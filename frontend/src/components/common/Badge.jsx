import React from 'react';
import { twMerge } from 'tailwind-merge';

const Badge = ({ children, className = '', variant = 'neutral' }) => {
  const variants = {
    neutral: 'border-border bg-muted/70 text-muted-foreground',
    primary: 'border-primary/20 bg-primary/10 text-primary',
    success: 'border-success/20 bg-success/10 text-success',
    warning: 'border-warning/25 bg-warning/10 text-warning',
    danger: 'border-danger/20 bg-danger/10 text-danger',
    info: 'border-info/20 bg-info/10 text-info',
    purple: 'border-violet-200 bg-violet-50 text-violet-700',
    indigo: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    slate: 'border-slate-200 bg-slate-50 text-slate-700',
  };

  return (
    <span
      className={twMerge(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none tracking-wide shadow-sm transition-colors',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const roleMap = {
    ADMIN: { label: 'Admin', variant: 'purple' },
    DEPARTMENT_HEAD: { label: 'Department Head', variant: 'info' },
    PROJECT_MANAGER: { label: 'Project Manager', variant: 'indigo' },
    EMPLOYEE: { label: 'Employee', variant: 'success' },
    CLIENT: { label: 'Client', variant: 'amber' },
    VIEWER: { label: 'Viewer', variant: 'slate' },
  };

  const config = roleMap[role] || { label: role, variant: 'neutral' };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export const StatusBadge = ({ status, type = 'task' }) => {
  const taskStatusMap = {
    PENDING: { label: 'Pending', variant: 'neutral' },
    ASSIGNED: { label: 'Assigned', variant: 'info' },
    IN_PROGRESS: { label: 'In Progress', variant: 'indigo' },
    SUBMITTED: { label: 'Submitted', variant: 'purple' },
    REWORK_REQUIRED: { label: 'Rework', variant: 'warning' },
    COMPLETED: { label: 'Completed', variant: 'success' },
    DELAYED: { label: 'Delayed', variant: 'danger' },
    CANCELLED: { label: 'Cancelled', variant: 'slate' },
  };

  const projectStatusMap = {
    PLANNING: { label: 'Planning', variant: 'neutral' },
    ACTIVE: { label: 'Active', variant: 'info' },
    ON_HOLD: { label: 'On Hold', variant: 'warning' },
    COMPLETED: { label: 'Completed', variant: 'success' },
    CANCELLED: { label: 'Cancelled', variant: 'danger' },
  };

  const map = type === 'project' ? projectStatusMap : taskStatusMap;
  const config = map[status] || { label: status, variant: 'neutral' };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export const PriorityBadge = ({ priority }) => {
  const priorityMap = {
    LOW: { label: 'Low', variant: 'neutral' },
    MEDIUM: { label: 'Medium', variant: 'info' },
    HIGH: { label: 'High', variant: 'warning' },
    URGENT: { label: 'Urgent', variant: 'danger' },
    CRITICAL: { label: 'Critical', variant: 'danger' },
  };

  const config = priorityMap[priority] || { label: priority, variant: 'neutral' };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export default Badge;
