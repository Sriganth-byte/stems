import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  Circle,
  ClipboardCheck,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  ScrollText,
  Settings,
  TrendingUp,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { getSidebarItems } from '../../utils/roleRoutes';

const iconMap = {
  Dashboard: LayoutDashboard,
  Users,
  Building2,
  FolderKanban,
  ListTodo,
  BarChart3,
  ScrollText,
  Settings,
  ClipboardCheck,
  TrendingUp,
  Bell,
  MessageSquare,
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

const Sidebar = () => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const items = getSidebarItems(user.role);
  const roleLabel = roleLabels[user.role] || user.role.replaceAll('_', ' ');

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-72 flex-col border-r border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <LayoutDashboard size={22} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-black tracking-normal text-foreground">SmartTask EMS</p>
            <p className="truncate text-xs font-semibold text-muted-foreground">Role command center</p>
          </div>
        </div>
        <div className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Current workspace</p>
          <p className="mt-0.5 truncate text-sm font-bold text-foreground">{roleLabel}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-5">
        <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Personal</p>
        <Link
          to="/profile"
          className={`mb-5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition-all ${
            location.pathname === '/profile'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <UserRound size={18} />
          <span>My Profile</span>
        </Link>

        <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Navigation</p>
        <div className="space-y-1">
        {items.map((item) => {
          const Icon = iconMap[item.icon] || Circle;
          const isActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <span className={`absolute left-0 h-5 w-1 rounded-r-full ${isActive ? 'bg-primary-foreground/80' : 'bg-transparent'}`} />
              <Icon size={18} className={isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        </div>
      </nav>

      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-black text-primary">
            {getInitials(user.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-foreground">{user.name}</p>
            <p className="truncate text-xs font-medium text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
