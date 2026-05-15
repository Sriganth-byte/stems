import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, BarChart3, Users, Building, FolderKanban, ListTodo,
  FileText, Settings, X, UserRound, ShieldCheck
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../../auth/AuthContext';

const sidebarNavGroups = [
  {
    title: 'Overview',
    items: [
      { href: '/profile', label: 'My Profile', icon: UserRound },
      { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Management',
    items: [
      { href: '/admin/users', label: 'Users', icon: Users },
      { href: '/admin/departments', label: 'Departments', icon: Building },
      { href: '/admin/projects', label: 'Projects', icon: FolderKanban },
      { href: '/admin/tasks', label: 'Tasks', icon: ListTodo },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const NavItem = ({ item, setSidebarOpen }) => (
  <NavLink
    to={item.href}
    onClick={() => setSidebarOpen(false)}
    className={({ isActive }) =>
      twMerge(
        'group relative flex items-center rounded-lg px-3 py-2.5 text-sm font-bold transition-all duration-200',
        isActive
          ? 'bg-primary text-primary-foreground shadow-sm'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )
    }
  >
    {({ isActive }) => (
      <>
        <span className={`absolute left-0 h-5 w-1 rounded-r-full ${isActive ? 'bg-primary-foreground/80' : 'bg-transparent'}`} />
        <item.icon className={twMerge('mr-3 h-4 w-4', isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground')} />
        <span className="truncate">{item.label}</span>
      </>
    )}
  </NavLink>
);

const AdminSidebar = ({ isSidebarOpen, setSidebarOpen }) => {
  const { user } = useAuth();

  return (
    <>
      {/* Mobile overlay */}
      <div
        className={clsx(
          'fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden transition-opacity duration-300',
          isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={() => setSidebarOpen(false)}
      ></div>

      {/* Sidebar */}
      <aside
        className={twMerge(
          'fixed top-0 left-0 z-40 flex h-full w-72 flex-shrink-0 flex-col border-r border-border bg-card shadow-xl transition-transform duration-300 ease-in-out lg:static lg:w-72 lg:translate-x-0 lg:shadow-sm',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="border-b border-border px-5 py-5">
          <div className="flex items-center gap-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <ShieldCheck size={22} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-black tracking-normal text-foreground">SmartTask Admin</p>
              <p className="truncate text-xs font-semibold text-muted-foreground">System control center</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="absolute right-4 top-5 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden">
            <X size={24} />
          </button>
          <div className="mt-4 rounded-lg border border-border bg-muted/40 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Workspace</p>
            <p className="mt-0.5 truncate text-sm font-bold text-foreground">Administrator</p>
          </div>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-5">
          {sidebarNavGroups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavItem key={item.href} item={item} setSidebarOpen={setSidebarOpen} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto border-t border-border p-4">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-sm font-black text-primary">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">{user?.name || 'Admin'}</p>
              <p className="truncate text-xs font-medium text-muted-foreground">Production environment</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
