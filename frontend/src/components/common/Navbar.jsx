import { LogOut, Search, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import Button from './Button';

const pageTitles = {
  dashboard: 'Dashboard',
  projects: 'Projects',
  tasks: 'Tasks',
  reviews: 'Task Reviews',
  workload: 'Team Workload',
  reports: 'Reports',
  employees: 'Employees',
  performance: 'Performance',
  feedback: 'Feedback',
  profile: 'Profile',
};

const roleLabels = {
  DEPARTMENT_HEAD: 'Department Head',
  PROJECT_MANAGER: 'Project Manager',
  EMPLOYEE: 'Employee',
  CLIENT: 'Client',
  VIEWER: 'Viewer',
};

const getInitials = (name = '') =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'U';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentPageKey = location.pathname.split('/').filter(Boolean).pop() || 'dashboard';
  const currentPage = pageTitles[currentPageKey] || currentPageKey.replaceAll('-', ' ');
  const roleLabel = roleLabels[user?.role] || user?.role?.replaceAll('_', ' ') || 'Workspace';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 ml-72 flex h-16 items-center justify-between border-b border-border bg-card/95 px-6 shadow-sm backdrop-blur">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-black text-foreground">{currentPage}</p>
          <span className="hidden rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary sm:inline-flex">
            {roleLabel}
          </span>
        </div>
        <p className="truncate text-xs font-medium text-muted-foreground">Operational workspace and role-scoped controls</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden w-72 lg:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search this workspace"
            className="h-9 w-full rounded-lg border border-input bg-muted/40 pl-9 pr-3 text-sm outline-none transition-all focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/15"
          />
        </div>
        {user && (
          <div className="hidden items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2 sm:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-black text-primary">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 text-right">
              <p className="max-w-36 truncate text-sm font-bold text-foreground">{user.name}</p>
              <p className="flex items-center justify-end gap-1 text-xs font-medium text-muted-foreground">
                <ShieldCheck size={12} /> {roleLabel}
              </p>
            </div>
          </div>
        )}
        <Button variant="outline" size="sm" leftIcon={<LogOut size={16} />} onClick={handleLogout}>
          Logout
        </Button>
      </div>
    </header>
  );
};

export default Navbar;
