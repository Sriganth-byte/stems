import React, { useState } from 'react';
import { Menu, Search, ChevronDown, LogOut, User, ShieldCheck, Settings as SettingsIcon } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';

const AdminTopbar = ({ setSidebarOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Simple breadcrumb logic
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const currentPage = pathSegments[pathSegments.length - 1] || 'Dashboard';
  const formattedPage = currentPage.charAt(0).toUpperCase() + currentPage.slice(1).replace(/-/g, ' ');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center border-b border-border bg-card/95 px-4 shadow-sm backdrop-blur sm:px-6 lg:px-8">
      <div className="flex flex-1 items-center justify-between">
        <div className="flex items-center">
          <button
            onClick={() => setSidebarOpen(true)}
            className="-ml-2 mr-2 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={20} />
          </button>
          
          <nav className="hidden items-center space-x-2 text-sm text-muted-foreground sm:flex">
            <span className="cursor-default font-semibold transition-colors hover:text-foreground">Admin</span>
            <span>/</span>
            <span className="font-black text-foreground">{formattedPage}</span>
          </nav>
          <div className="sm:hidden">
            <p className="text-sm font-black text-foreground">{formattedPage}</p>
            <p className="text-xs text-muted-foreground">Admin workspace</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative hidden w-64 md:block lg:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search admin workspace"
              className="h-9 w-full rounded-lg border border-input bg-muted/40 pl-10 pr-4 text-sm transition-all focus:border-primary focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <div className="relative">
              <button 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-1.5 transition-all hover:bg-muted"
              >
                <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                  {user?.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-primary">{user?.name?.charAt(0) || 'A'}</span>
                  )}
                </div>
                <div className="hidden pr-2 text-left lg:block">
                  <p className="text-sm font-bold leading-tight text-foreground">{user?.name || 'Admin'}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Administrator</p>
                </div>
                <ChevronDown size={14} className={twMerge("text-muted-foreground transition-transform duration-200", showProfileMenu && "rotate-180")} />
              </button>

              {showProfileMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-10" 
                    onClick={() => setShowProfileMenu(false)}
                  ></div>
                  <div className="animate-in zoom-in-95 absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-xl duration-200">
                    <div className="border-b border-border bg-muted/30 px-4 py-3">
                      <p className="truncate text-sm font-bold text-foreground">{user?.email}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Admin Account</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setShowProfileMenu(false); navigate('/profile'); }}
                        className="flex w-full items-center gap-3 px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        <User size={16} className="text-muted-foreground" />
                        My Profile
                      </button>
                      <button className="flex w-full items-center gap-3 px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted">
                        <ShieldCheck size={16} className="text-muted-foreground" />
                        Admin Access
                      </button>
                      <button 
                        onClick={() => { setShowProfileMenu(false); navigate('/admin/settings'); }}
                        className="flex w-full items-center gap-3 px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        <SettingsIcon size={16} className="text-muted-foreground" />
                        System Settings
                      </button>
                    </div>
                    <div className="border-t border-border pt-1 mt-1">
                      <button 
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 px-4 py-2 text-sm font-bold text-danger transition-colors hover:bg-danger/5"
                      >
                        <LogOut size={16} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminTopbar;
