import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquare,
  Sparkles,
  FolderKanban,
  History,
  Settings,
  Menu,
  X,
  Search,
  LogOut,
  HelpCircle,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { logoutUser } from '../services/authService';
import { SystemBanner } from '../components/SystemBanner';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/chat', label: 'AI Chat', icon: MessageSquare },
  { to: '/tools', label: 'AI Tools', icon: Sparkles },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/history', label: 'History', icon: History },
  { to: '/pricing', label: 'Plans', icon: CreditCard },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: HelpCircle },
];

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/chat': 'AI Chat',
  '/tools': 'AI Tools',
  '/tools/code': 'AI Tools / Code Assistant',
  '/tools/writer': 'AI Tools / AI Writer',
  '/tools/study': 'AI Tools / Study Assistant',
  '/tools/documents': 'AI Tools / Document Assistant',
  '/tools/vision': 'AI Tools / Image Understanding',
  '/tools/brainstorm': 'AI Tools / Brainstorming',
  '/projects': 'Project Workspaces',
  '/history': 'Conversation History',
  '/profile': 'Profile',
  '/settings': 'Settings',
  '/pricing': 'Plans & Usage',
  '/help': 'Help & Support',
};

export function AppLayout() {
  const { user, profile } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const breadcrumb =
    ROUTE_LABELS[location.pathname] ||
    (location.pathname.startsWith('/chat/') ? 'AI Chat / Thread' : 'Workspace');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setDrawerOpen(false);
    navigate(`/history?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  const sidebarBody = (
    <div className="flex flex-col justify-between h-full p-5">
      <div className="space-y-7">
        <Link to="/dashboard" onClick={() => setDrawerOpen(false)} className="flex items-center gap-2.5 w-fit">
          <div className="w-8 h-8 rounded-lg neon-gradient flex items-center justify-center font-headline text-base text-white">
            N
          </div>
          <span className="font-headline text-lg tracking-tight text-on-surface whitespace-nowrap">NEXORA AI</span>
        </Link>

        <nav aria-label="Workspace navigation" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-outline-variant">
        <div className="px-2 space-y-1">
          <p className="text-xs text-on-surface-variant">
            Current plan · <span className="text-on-surface font-medium capitalize">{profile?.plan ?? 'free'}</span>
          </p>
          <Link
            to="/pricing"
            onClick={() => setDrawerOpen(false)}
            className="text-xs font-medium text-cyan hover:underline"
          >
            View usage and plans
          </Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-outline-variant text-sm text-on-surface-variant hover:text-error hover:border-error/50 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-void text-on-surface">
      <aside className="hidden lg:block w-60 shrink-0 bg-surface border-r border-outline-variant sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 bg-surface border-r border-outline-variant h-full relative z-10">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-on-surface-variant hover:bg-surface-container"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarBody}
          </div>
          <button
            type="button"
            aria-label="Close menu backdrop"
            className="flex-1 bg-void/75"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="px-4 lg:px-8 h-16 border-b border-outline-variant bg-surface flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-on-surface truncate">{breadcrumb}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleSearch} className="relative hidden md:block w-64">
              <label htmlFor="header-search" className="sr-only">
                Search saved chats
              </label>
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="header-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search history..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-sm text-on-surface placeholder-on-surface-variant focus:border-cyan focus:outline-none"
              />
            </form>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg hover:bg-surface-container transition-colors whitespace-nowrap"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User avatar'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-outline-variant"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-semibold">
                  {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
                </div>
              )}
              <span className="hidden sm:inline text-sm font-medium max-w-[140px] truncate">
                {user?.displayName || user?.email?.split('@')[0] || 'Account'}
              </span>
            </Link>
          </div>
        </header>

        <SystemBanner />
        <main className="flex-1 p-4 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
