import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Archive,
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  FileText,
  GraduationCap,
  Settings,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  Users,
  UsersRound,
  X,
  ChevronRight,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NAV_BY_ROLE, ROLE_LABELS, formatDateTime, type NavIcon, type NavItem } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { Avatar, Button, Spinner } from '@/components/ui';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';

const iconMap: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  briefcase: Briefcase,
  'file-text': FileText,
  placements: ClipboardList,
  users: Users,
  team: UsersRound,
  building: Building2,
  user: UserRound,
  school: GraduationCap,
  settings: Settings,
};

const ADMIN_GROUPS: { title: string; paths: string[] }[] = [
  { title: 'Overview', paths: ['/dashboard'] },
  { title: 'Directory', paths: ['/users', '/tenants'] },
  { title: 'Communication', paths: ['/admin/broadcasts'] },
  { title: 'Monitoring', paths: ['/admin/activity-logs', '/admin/system-alerts'] },
  { title: 'Administration', paths: ['/admin/management', '/admin/analytics', '/recycle-bin'] },
  { title: 'Account', paths: ['/profile', '/settings'] },
];

function SidebarLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = iconMap[item.icon];
  return (
    <NavLink
      to={item.to}
      title={item.label}
      aria-label={item.label}
      end={item.to === '/dashboard' || item.to === '/recycle-bin'}
      onClick={onNavigate}
      className={({ isActive }) => cn('nav-link', isActive ? 'nav-link--active' : 'nav-link--inactive')}
    >
      <Icon className="nav-link__icon" aria-hidden="true" />
      <span>{item.label}</span>
    </NavLink>
  );
}

function AdminSidebar({ onNavigate, onSignout, profile, signingOut }: {
  onNavigate?: () => void;
  onSignout: () => void;
  signingOut: boolean;
  profile: NonNullable<ReturnType<typeof useAuth>['profile']>;
}) {
  const navigation = NAV_BY_ROLE.platform_admin;
  return (
    <div className="admin-sidebar">
      <Link to="/dashboard" className="admin-sidebar__brand" onClick={onNavigate} aria-label="SIMS platform home">
        <span className="admin-sidebar__brand-mark">S</span>
        <span className="admin-sidebar__brand-copy">
          <strong>SIMS</strong>
          <small>Internship management</small>
        </span>
      </Link>

      <div className="admin-sidebar__workspace">
        <span className="admin-sidebar__workspace-label">WORKSPACE</span>
        <strong>Platform administration</strong>
        <span>{ROLE_LABELS[profile.role]}</span>
      </div>

      <nav className="admin-sidebar__navigation" aria-label="Platform administration">
        {ADMIN_GROUPS.map((group) => {
          const items = navigation.filter((item) => group.paths.includes(item.to));
          return (
            <section className="admin-sidebar__group" key={group.title} aria-label={group.title}>
              <h2 className="admin-sidebar__group-title">{group.title}</h2>
              <div className="admin-sidebar__group-links">
                {items.map((item) => <SidebarLink key={item.to} item={item} onNavigate={onNavigate} />)}
                {group.paths.includes('/recycle-bin') && (
                  <NavLink
                    to="/recycle-bin"
                    title="Recycle Bin"
                    aria-label="Recycle Bin"
                    end
                    onClick={onNavigate}
                    className={({ isActive }) => cn('nav-link', isActive ? 'nav-link--active' : 'nav-link--inactive')}
                  >
                    <Archive className="nav-link__icon" aria-hidden="true" />
                    <span>Recycle Bin</span>
                  </NavLink>
                )}
              </div>
            </section>
          );
        })}
      </nav>

      <div className="admin-sidebar__footer">
        <div className="admin-sidebar__user">
          <Avatar name={profile.full_name} className="avatar--sidebar" />
          <div className="admin-sidebar__user-copy">
            <strong>{profile.full_name}</strong>
            <span>{profile.email}</span>
          </div>
          <button type="button" onClick={onSignout} disabled={signingOut} className="admin-sidebar__signout" aria-label="Sign out" title="Sign out">
            <LogOut size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SidebarContent({ onNavigate, onSignout, signingOut }: { onNavigate?: () => void; onSignout: () => void; signingOut: boolean }) {
  const { profile } = useAuth();
  if (!profile) return null;

  if (profile.role === 'platform_admin') {
    return <AdminSidebar profile={profile} onSignout={onSignout} signingOut={signingOut} onNavigate={onNavigate} />;
  }

  const tenant = profile.university?.name ?? profile.company?.name ?? 'SIMS workspace';
  return (
    <div className="sidebar">
      <Link to="/dashboard" className="sidebar__brand" onClick={onNavigate} aria-label="SIMS workspace home">
        <span className="sidebar__brand-mark">S</span>
        <span className="sidebar__brand-copy">
          <strong>SIMS<span>.</span></strong>
          <small>Internship management</small>
        </span>
      </Link>
      <div className="sidebar__tenant">
        <p className="sidebar__tenant-name">{tenant}</p>
        <p className="sidebar__tenant-role">{ROLE_LABELS[profile.role]}</p>
      </div>
      <nav className="sidebar__nav" aria-label="Workspace navigation">
        {NAV_BY_ROLE[profile.role].map((item) => <SidebarLink key={item.to} item={item} onNavigate={onNavigate} />)}
      </nav>
      <div className="sidebar__footer">
        <div className="sidebar__user">
          <Avatar name={profile.full_name} className="avatar--sidebar" />
          <div className="layout-fill">
            <p className="sidebar__user-name">{profile.full_name}</p>
            <p className="sidebar__user-email">{profile.email}</p>
          </div>
          <button type="button" onClick={onSignout} disabled={signingOut} className="sidebar__signout" aria-label="Sign out" title="Sign out">
            <LogOut className="icon" />
          </button>
        </div>
      </div>
    </div>
  );
}

function NotificationBell({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const notifications = useNotifications(userId);
  const markRead = useMarkNotificationRead(userId);
  const markAll = useMarkAllNotificationsRead(userId);
  const [open, setOpen] = useState(false);
  const items = notifications.data ?? [];
  const unread = items.filter((item) => !item.read_at);
  const recent = items.slice(0, 6);

  return (
    <div className="bell">
      <button
        type="button"
        className="bell__button"
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls="notification-dropdown"
        onClick={() => setOpen((current) => !current)}
      >
        <Bell className="icon" />
        {unread.length > 0 ? <span className="bell__count">{unread.length > 99 ? '99+' : unread.length}</span> : null}
      </button>
      {open ? (
        <section className="bell__dropdown" id="notification-dropdown" aria-label="Recent notifications">
          <header className="bell__dropdown-head">
            <div><strong>Notifications</strong><span>{unread.length} unread updates</span></div>
            {unread.length > 0 ? <Button size="sm" variant="secondary" loading={markAll.isPending} onClick={() => markAll.mutate(undefined)}>Mark all read</Button> : null}
          </header>
          {notifications.isLoading ? <div className="bell__state"><Spinner /> Loading updates…</div> : null}
          {notifications.isError ? <div className="bell__state bell__state--error">Could not load notifications. Open the notification centre to retry.</div> : null}
          {!notifications.isLoading && !notifications.isError && recent.length === 0 ? <div className="bell__state">You’re all caught up. New updates will appear here.</div> : null}
          {!notifications.isLoading && !notifications.isError ? (
            <div className="bell__items">
              {recent.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`bell__item ${item.read_at ? '' : 'is-unread'}`}
                  onClick={() => {
                    if (!item.read_at) markRead.mutate(item.id);
                    setOpen(false);
                    navigate(item.link || '/notifications');
                  }}
                >
                  <span className="bell__item-dot" />
                  <span className="bell__item-copy"><strong>{item.title}</strong><span>{item.body || 'You have a new SIMS update.'}</span><small>{formatDateTime(item.created_at)}</small></span>
                </button>
              ))}
            </div>
          ) : null}
          <button type="button" className="bell__all" onClick={() => { setOpen(false); navigate('/notifications'); }}>View all notifications</button>
        </section>
      ) : null}
    </div>
  );
}

export function Layout() {
  const { profile, signout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signoutError, setSignoutError] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  if (!profile) return null;
  const handleSignout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignoutError('');
    try {
      await signout();
      setMobileOpen(false);
      navigate('/login', { replace: true });
    } catch (error) {
      setSignoutError(error instanceof Error ? error.message : 'Sign out failed. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };
  const isPlatformAdmin = profile.role === 'platform_admin';

  const routeLabels: Record<string, string> = {
    '/dashboard': 'Overview',
    '/postings': 'Opportunities',
    '/applications': 'Applications',
    '/placements': 'Placements',
    '/people': 'People',
    '/analytics': 'Workspace analytics',
    '/profile': 'My profile',
    '/settings': 'Settings',
    '/notifications': 'Notifications',
    '/users': 'Platform users',
    '/tenants': 'Organisations',
    '/recycle-bin': 'Recycle bin',
    '/admin/analytics': 'Platform analytics',
    '/admin/management': 'Administration',
    '/admin/broadcasts': 'System-wide announcements',
    '/admin/activity-logs': 'Activity logs',
    '/admin/system-alerts': 'Internal system alerts',
    '/manage/postings': 'Manage opportunities',
  };
  const currentLabel =
    routeLabels[location.pathname] ??
    (location.pathname.startsWith('/postings/') ? 'Opportunity details' :
      location.pathname.startsWith('/placements/') ? 'Placement details' :
        location.pathname.includes('/edit') || location.pathname.endsWith('/new') ? 'Opportunity editor' :
          'Workspace');

  return (
    <div className={cn("app-shell workspace-shell", profile.role === "coordinator" && "workspace-shell--coordinator", sidebarCollapsed && "workspace-shell--sidebar-collapsed")}>
      <aside className={cn('app-sidebar', 'workspace-sidebar', isPlatformAdmin && 'workspace-sidebar--admin')} aria-label="Primary navigation">
        <SidebarContent onSignout={() => void handleSignout()} signingOut={signingOut} />
      </aside>
      {mobileOpen && (
        <div className="mobile-nav">
          <button type="button" className="mobile-nav__backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />
          <aside className={cn('mobile-nav__panel', isPlatformAdmin && 'mobile-nav__panel--admin')} aria-label="Mobile navigation">
            <button type="button" onClick={() => setMobileOpen(false)} className="mobile-nav__close" aria-label="Close navigation">
              <X className="icon-lg" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} onSignout={() => void handleSignout()} signingOut={signingOut} />
          </aside>
        </div>
      )}
      <div className={cn('app-content', 'workspace-content', isPlatformAdmin && 'workspace-content--admin')}>
        <header className="app-header workspace-topbar">
          <div className="workspace-topbar__left">
            <button type="button" onClick={() => setSidebarCollapsed((current) => !current)} className="workspace-sidebar-toggle" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
              {sidebarCollapsed ? <PanelLeftOpen className="icon" /> : <PanelLeftClose className="icon" />}
            </button>
            <button type="button" onClick={() => setMobileOpen(true)} className="app-header__menu" aria-label="Open navigation">
              <Menu className="icon" />
            </button>
            <div className="layout-fill">
              <p className="app-header__tenant">{profile.university?.name ?? profile.company?.name ?? 'SIMS Platform'}</p>
            </div>
            <div className="workspace-breadcrumb">
              <span className="workspace-breadcrumb__role">{ROLE_LABELS[profile.role]}</span>
              <span className="workspace-breadcrumb__divider">/</span>
              <strong>{currentLabel}</strong>
            </div>
          </div>
          <div className="workspace-topbar__right">
            {signoutError ? <span className="workspace-signout-error" role="alert">{signoutError}</span> : null}
            <button type="button" className="workspace-signout-button" onClick={() => void handleSignout()} disabled={signingOut} aria-label="Sign out" title="Sign out">
              <LogOut className="icon" aria-hidden="true" />
              <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
            <Link to="/profile" className="workspace-account">
              <Avatar name={profile.full_name} className="avatar--sm" />
              <span><strong>{profile.full_name}</strong><small>Account</small></span>
              <ChevronRight size={15} />
            </Link>
            <NotificationBell userId={profile.id} />
          </div>
        </header>
        <main className="app-main workspace-main">
          <div className="workspace-main__inner"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
