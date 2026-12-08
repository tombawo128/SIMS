import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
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
import { APP_NAME, NAV_BY_ROLE, ROLE_LABELS, type NavIcon, type NavItem } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { Avatar, useToast } from '@/components/ui';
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

function AdminSidebar({ onNavigate, profile, signout }: {
  onNavigate?: () => void;
  profile: NonNullable<ReturnType<typeof useAuth>['profile']>;
  signout: ReturnType<typeof useAuth>['signout'];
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
          <button type="button" onClick={() => void signout()} className="admin-sidebar__signout" aria-label="Sign out" title="Sign out">
            <LogOut size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { profile, signout } = useAuth();
  if (!profile) return null;

  if (profile.role === 'platform_admin') {
    return <AdminSidebar profile={profile} signout={signout} onNavigate={onNavigate} />;
  }

  const tenant = profile.university?.name ?? profile.company?.name ?? 'SIMS workspace';
  return (
    <div className="sidebar">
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
          <button type="button" onClick={() => void signout()} className="sidebar__signout" aria-label="Sign out" title="Sign out">
            <LogOut className="icon" />
          </button>
        </div>
      </div>
    </div>
  );
}

function NotificationBell() {
  const { toast } = useToast();
  return (
    <div className="bell">
      <button
        type="button"
        className="bell__button"
        aria-label="Notifications"
        aria-expanded={false}
        aria-controls="notification-dropdown"
        onClick={() => toast({ title: 'Info', description: 'Notifications not implemented yet.' })}
      >
        <Bell className="icon" />
      </button>
    </div>
  );
}

export function Layout() {
  const { profile } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  if (!profile) return null;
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
    <div className={cn("app-shell workspace-shell", sidebarCollapsed && "workspace-shell--sidebar-collapsed")}>
      <aside className={cn('app-sidebar', 'workspace-sidebar', isPlatformAdmin && 'workspace-sidebar--admin')} aria-label="Primary navigation">
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <div className="mobile-nav">
          <button type="button" className="mobile-nav__backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />
          <aside className={cn('mobile-nav__panel', isPlatformAdmin && 'mobile-nav__panel--admin')} aria-label="Mobile navigation">
            <button type="button" onClick={() => setMobileOpen(false)} className="mobile-nav__close" aria-label="Close navigation">
              <X className="icon-lg" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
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
            <Link to="/profile" className="workspace-account">
              <Avatar name={profile.full_name} className="avatar--sm" />
              <span><strong>{profile.full_name}</strong><small>Account</small></span>
              <ChevronRight size={15} />
            </Link>
            <NotificationBell />
          </div>
        </header>
        <main className="app-main workspace-main">
          <div className="workspace-main__inner"><Outlet /></div>
        </main>
        <footer className="workspace-footer"><span>{APP_NAME}</span><span>Internship management workspace</span></footer>
      </div>
    </div>
  );
}
