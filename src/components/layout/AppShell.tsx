import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  FileBarChart2,
  Files,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ScanSearch,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { reportingApi } from '@/services/api';
import type { NotificationView } from '@/types/api';
import { LogoMark } from '@/components/common/LogoMark';
import { StatusBadge } from '@/components/common/StatusBadge';
import { cn, formatEnumLabel, formatRelativeTime, getGreeting } from '@/utils/format';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/app/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/app/documents', label: 'Documents', icon: Files },
  { to: '/app/upload', label: 'Upload Document', icon: UploadCloud },
  { to: '/app/analysis', label: 'Analysis', icon: ScanSearch },
  { to: '/app/findings', label: 'Findings', icon: ShieldAlert },
  { to: '/app/reports', label: 'Validation Reports', icon: FileBarChart2 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationView[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const canReadNotifications = user?.role === 'ADMIN' || user?.role === 'AUDITOR';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape' && notifOpen) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!notifOpen || !canReadNotifications) return;
    setNotifLoading(true);
    reportingApi
      .notifications()
      .then(setNotifications)
      .catch(() => setNotifications([]))
      .finally(() => setNotifLoading(false));
  }, [notifOpen, canReadNotifications]);

  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/app/documents?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-line-subtle px-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <LogoMark size={30} />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-ink-primary">
                College DocVerify
              </p>
              <p className="truncate text-[10px] uppercase tracking-[0.14em] text-ink-subtle">
                Intelligence Suite
              </p>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-white/5 hover:text-ink-primary"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-lg p-1.5 text-ink-muted transition hover:bg-white/5 hover:text-ink-primary lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-accent-primary/14 text-ink-primary'
                    : 'text-ink-muted hover:bg-ink-muted/8 hover:text-ink-primary',
                  collapsed && !isMobile && 'justify-center px-2',
                )
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId={isMobile ? 'mobileActiveNav' : 'desktopActiveNav'}
                      className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-accent-primary"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <Icon
                    className={cn(
                      'h-[18px] w-[18px] shrink-0 transition',
                      isActive ? 'text-accent-primary' : 'text-ink-muted group-hover:text-ink-primary',
                    )}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom User Summary */}
      <div className="border-t border-line-subtle p-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl bg-bg-secondary/70 p-2.5',
            collapsed && !isMobile && 'justify-center p-2',
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-primary/20 font-display text-xs font-bold text-accent-primary">
            {(user?.name ?? 'U').slice(0, 2).toUpperCase()}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink-primary">{user?.name}</p>
              <p className="truncate text-[10px] font-medium text-accent-secondary">
                {formatEnumLabel(user?.role)}
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-ink-muted transition hover:bg-accent-danger/10 hover:text-accent-danger',
            collapsed && !isMobile && 'justify-center px-2',
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="ambient-bg flex min-h-screen bg-bg-primary text-ink-primary">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 76 : 252 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 hidden h-screen shrink-0 border-r border-line-subtle bg-bg-secondary/85 backdrop-blur-xl lg:block"
      >
        {renderNavContent(false)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-64 border-r border-line-subtle bg-bg-secondary lg:hidden"
            >
              {renderNavContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line-subtle bg-bg-primary/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-ink-muted hover:bg-white/5 hover:text-ink-primary lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-ink-primary sm:text-[15px]">
                {getGreeting()}, {user?.name?.split(' ')[0] ?? 'User'}
              </p>
              <p className="hidden truncate text-[11px] text-ink-muted sm:block">{today}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Search */}
            <form onSubmit={handleSearch} className="relative hidden md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search documents…"
                aria-label="Search documents"
                className="h-9 w-52 rounded-xl border border-line-subtle bg-bg-secondary pl-8 pr-12 text-xs text-ink-primary placeholder:text-ink-subtle focus:border-accent-primary focus:outline-none lg:w-64"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line-subtle bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
                ⌘K
              </kbd>
            </form>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-bg-secondary text-ink-muted transition hover:border-line-strong hover:text-ink-primary"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-bg-secondary text-ink-muted transition hover:border-line-strong hover:text-ink-primary"
              >
                <Bell className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="surface-card absolute right-0 mt-2 w-80 overflow-hidden p-3 shadow-panel"
                  >
                    <div className="flex items-center justify-between border-b border-line-subtle pb-2">
                      <p className="text-xs font-semibold text-ink-primary">Outbox Notifications</p>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-ink-muted hover:text-ink-primary"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                      {!canReadNotifications ? (
                        <p className="py-4 text-center text-xs leading-relaxed text-ink-muted">
                          <code className="font-mono">GET /api/v1/notifications</code> is restricted
                          to <span className="text-ink-primary">ADMIN</span> and{' '}
                          <span className="text-ink-primary">AUDITOR</span> roles.
                        </p>
                      ) : notifLoading ? (
                        <p className="py-4 text-center text-xs text-ink-muted">Loading…</p>
                      ) : notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-ink-muted">
                          No dispatched notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className="rounded-xl border border-line-subtle bg-bg-secondary/60 p-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-ink-primary">
                                {n.template}
                              </span>
                              <StatusBadge status={n.status} dot={false} />
                            </div>
                            <p className="mt-1 truncate text-[11px] text-ink-muted">
                              {n.channel} → {n.recipient}
                            </p>
                            <p className="mt-0.5 text-[10px] text-ink-subtle">
                              {formatRelativeTime(n.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Link */}
            <Link
              to="/app/settings"
              className="hidden items-center gap-2 rounded-xl border border-line-subtle bg-bg-secondary px-2.5 py-1.5 text-xs transition hover:border-line-strong sm:flex"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent-primary/20 font-display text-[10px] font-bold text-accent-primary">
                {(user?.name ?? 'U').slice(0, 2).toUpperCase()}
              </span>
              <span className="max-w-[100px] truncate font-medium text-ink-primary">
                {formatEnumLabel(user?.role)}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
