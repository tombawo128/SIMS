import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Bell as BellIcon,
  CalendarDays,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  APPLICATION_STATUS_LABELS,
  LOG_STATUS_LABELS,
  POSTING_TYPE_LABELS,
  formatDate,
} from '@sims/shared';
import type { AppNotification } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { useApplications } from '@/hooks/useApplications';
import {
  usePendingLogs,
  usePlacements,
} from '@/hooks/usePlacements';
import {
  useCompanyStats,
  useFacultyStats,
  usePlatformStats,
  useUniversityStats,
} from '@/hooks/useDashboardStats';
import { useCompanies, useUniversities } from '@/hooks/useLookups';
import { usePostings } from '@/hooks/usePostings';
import { useNotifications } from '@/hooks/useNotifications';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  StatCard,
} from '@/components/ui';
import { StatusBadge } from '@/components/StatusBadge';

export function Dashboard() {
  const { profile } = useAuth();
  const role = profile?.role;
  const isStaff = role === 'faculty_supervisor';
  const canSeeApplications = role !== 'platform_admin';

  const applications = useApplications(canSeeApplications);
  const placements = usePlacements();
  const pendingLogs = usePendingLogs(isStaff);
  const notifications = useNotifications(profile?.id);

  const companyStats = useCompanyStats(role === 'company_admin' || role === 'site_supervisor');
  const universityStats = useUniversityStats(role === 'coordinator');
  const facultyStats = useFacultyStats(role === 'faculty_supervisor');
  const platformStats = usePlatformStats(role === 'platform_admin');
  const universities = useUniversities();
  const companies = useCompanies();
  const recommended = usePostings(
    { search: '', type: '', location: '', remoteOnly: false },
  );

  if (!profile) return null;

  const statsQuery = role === 'coordinator'
    ? universityStats
    : role === 'faculty_supervisor'
      ? facultyStats
      : role === 'platform_admin'
        ? platformStats
        : companyStats;
  const statsHint = statsQuery.isLoading
    ? 'Loading metrics…'
    : statsQuery.isError
      ? 'Metrics could not be loaded'
      : undefined;

  const firstName = profile.full_name.split(' ')[0] || 'there';
  const roleDescription: Record<string, string> = {
    student: 'Track your applications, placement, weekly logs, and evaluations.',
    coordinator: 'Monitor placements, applications, and faculty assignments across your university.',
    faculty_supervisor: 'Review weekly logs, log check-ins, and record final grades.',
    site_supervisor: 'Review applications and supervise your interns.',
    company_admin: 'Manage opportunities and oversee every placement at your company.',
    platform_admin: 'Manage universities, companies, and platform-wide activity.',
  };

  const activeApplications = (applications.data ?? []).filter((application) =>
    ['submitted', 'under_review', 'shortlisted'].includes(application.status),
  );
  const activePlacement = (placements.data ?? []).find((placement) => placement.status === 'active');
  const placementsWithoutFaculty = (placements.data ?? []).filter(
    (placement) => placement.status === 'active' && !placement.faculty_supervisor_id,
  );
  const unreadNotifications = (notifications.data ?? []).filter(
    (notification: AppNotification) => !notification.read_at,
  ).length;

  const studentPostings = (recommended.data ?? []).slice(0, 3);
  const recentApplications = (applications.data ?? []).slice(0, 5);
  const visibleLogs = (pendingLogs.data ?? []).slice(0, 5);

  const cards: { label: string; value: string | number; hint?: string; icon: JSX.Element }[] =
    role === 'student'
      ? [
          {
            label: 'Applications',
            value: applications.isLoading || applications.isError ? '—' : applications.data?.length ?? 0,
            hint: applications.isLoading
              ? 'Loading applications…'
              : applications.isError
                ? 'Applications could not be loaded'
                : `${activeApplications.length} in progress`,
            icon: <FileCheck2 className='dashboard-h-5-1' />,
          },
          {
            label: 'Active placement',
            value: placements.isLoading || placements.isError ? '—' : activePlacement ? 1 : 0,
            hint: placements.isLoading
              ? 'Loading placement…'
              : placements.isError
                ? 'Placement data could not be loaded'
                : activePlacement?.company?.name ?? 'No active placement yet',
            icon: <ClipboardList className='dashboard-h-5-1' />,
          },
          {
            label: 'Unread updates',
            value: notifications.isLoading || notifications.isError ? '—' : unreadNotifications,
            hint: notifications.isLoading
              ? 'Loading notifications…'
              : notifications.isError
                ? 'Notifications could not be loaded'
                : 'Notifications',
            icon: <Users className='dashboard-h-5-1' />,
          },
          {
            label: 'Completed',
            value: placements.isLoading || placements.isError
              ? '—'
              : (placements.data ?? []).filter((placement) => placement.status === 'completed').length,
            hint: placements.isLoading
              ? 'Loading placements…'
              : placements.isError
                ? 'Placement data could not be loaded'
                : 'Placements',
            icon: <GraduationCap className='dashboard-h-5-1' />,
          },
        ]
      : role === 'coordinator'
        ? [
            {
              label: 'Students',
              value: universityStats.data?.students ?? '—',
              icon: <Users className='dashboard-h-5-1' />,
            },
            {
              label: 'Active placements',
              value: universityStats.data?.active_placements ?? '—',
              icon: <ClipboardList className='dashboard-h-5-1' />,
            },
            {
              label: 'Pending applications',
              value: universityStats.data?.pending_applications ?? '—',
              icon: <FileCheck2 className='dashboard-h-5-1' />,
            },
            {
              label: 'Logs awaiting review',
              value: universityStats.data?.pending_logs ?? '—',
              icon: <ClipboardList className='dashboard-h-5-1' />,
            },
            {
              label: 'Need a faculty supervisor',
              value: universityStats.data?.placements_without_faculty ?? '—',
              icon: <UserCheck className='dashboard-h-5-1' />,
            },
            {
              label: 'Completed placements',
              value: universityStats.data?.completed_placements ?? '—',
              icon: <GraduationCap className='dashboard-h-5-1' />,
            },
          ]
        : role === 'faculty_supervisor'
          ? [
              {
                label: 'My placements',
                value: facultyStats.data?.placements ?? '—',
                icon: <ClipboardList className='dashboard-h-5-1' />,
              },
              {
                label: 'Students',
                value: facultyStats.data?.students ?? '—',
                icon: <Users className='dashboard-h-5-1' />,
              },
              {
                label: 'Logs awaiting review',
                value: facultyStats.data?.pending_logs ?? '—',
                icon: <FileCheck2 className='dashboard-h-5-1' />,
              },
              {
                label: 'Check-ins logged',
                value: facultyStats.data?.check_ins ?? '—',
                icon: <CalendarDays className='dashboard-h-5-1' />,
              },
            ]
          : role === 'platform_admin'
            ? [
                {
                  label: 'Universities',
                  value: platformStats.data?.universities ?? '—',
                  icon: <GraduationCap className='dashboard-h-5-1' />,
                },
                {
                  label: 'Companies',
                  value: platformStats.data?.companies ?? '—',
                  icon: <Building2 className='dashboard-h-5-1' />,
                },
                {
                  label: 'Active placements',
                  value: platformStats.data?.active_placements ?? '—',
                  icon: <ClipboardList className='dashboard-h-5-1' />,
                },
                {
                  label: 'Published postings',
                  value: platformStats.data?.published_postings ?? '—',
                  icon: <Briefcase className='dashboard-h-5-1' />,
                },
              ]
            : [
                {
                  label: 'Published postings',
                  value: companyStats.data?.published_postings ?? '—',
                  icon: <Briefcase className='dashboard-h-5-1' />,
                },
                {
                  label: 'New applications',
                  value: companyStats.data?.new_applications ?? '—',
                  icon: <FileCheck2 className='dashboard-h-5-1' />,
                },
                {
                  label: 'Active placements',
                  value: companyStats.data?.active_placements ?? '—',
                  icon: <ClipboardList className='dashboard-h-5-1' />,
                },
                {
                  label: 'Logs awaiting review',
                  value: companyStats.data?.pending_logs ?? '—',
                  icon: <ClipboardList className='dashboard-h-5-1' />,
                },
              ];

  if (String(role) === 'student') {
    const completedPlacements = (placements.data ?? []).filter((placement) => placement.status === 'completed').length;
    const applicationProgress = applications.data?.length
      ? Math.round((activeApplications.length / applications.data.length) * 100)
      : 0;

    return (
      <main className="student-dashboard student-portal-page student-dashboard-page">
        <section className="student-dashboard__welcome">
          <div className="student-dashboard__welcome-copy">
            <span className="student-dashboard__eyebrow">STUDENT WORKSPACE</span>
            <h1>Welcome back, {firstName}</h1>
            <p>Your internship journey, applications and weekly progress — all in one place.</p>
            <div className="student-dashboard__welcome-actions">
              <Link to="/postings" className="student-dashboard__primary-action">Explore opportunities <ArrowRight size={17} /></Link>
              <Link to="/applications" className="student-dashboard__secondary-action">Track applications</Link>
            </div>
          </div>
          <div className="student-dashboard__welcome-art" aria-hidden="true">
            <div className="student-dashboard__art-orbit student-dashboard__art-orbit--one" />
            <div className="student-dashboard__art-orbit student-dashboard__art-orbit--two" />
            <div className="student-dashboard__art-card"><GraduationCap size={34} /><span>Build your future</span><strong>One step at a time.</strong></div>
          </div>
        </section>

        <section className="student-dashboard__stats" aria-label="Your internship summary">
          <article className="student-dashboard__stat"><span className="student-dashboard__stat-icon"><FileCheck2 size={19}/></span><span className="student-dashboard__stat-label">Applications sent</span><strong>{applications.isLoading || applications.isError ? '—' : applications.data?.length ?? 0}</strong><small>{applications.isLoading ? 'Loading…' : applications.isError ? 'Unable to load' : `${activeApplications.length} currently in progress`}</small></article>
          <article className="student-dashboard__stat"><span className="student-dashboard__stat-icon"><Briefcase size={19}/></span><span className="student-dashboard__stat-label">Active placement</span><strong>{placements.isLoading || placements.isError ? '—' : activePlacement ? '01' : '00'}</strong><small>{placements.isLoading ? 'Loading…' : placements.isError ? 'Unable to load' : activePlacement?.company?.name ?? 'Your placement will appear here'}</small></article>
          <article className="student-dashboard__stat"><span className="student-dashboard__stat-icon"><BellIcon /></span><span className="student-dashboard__stat-label">Unread updates</span><strong>{notifications.isLoading || notifications.isError ? '—' : unreadNotifications}</strong><small>Notifications waiting for you</small></article>
          <article className="student-dashboard__stat"><span className="student-dashboard__stat-icon"><GraduationCap size={19}/></span><span className="student-dashboard__stat-label">Completed placements</span><strong>{placements.isLoading || placements.isError ? '—' : completedPlacements}</strong><small>Successfully completed</small></article>
        </section>

        <div className="student-dashboard__main">
          <div className="student-dashboard__primary-column">
            {placements.isError ? <Alert tone="danger" title="Placement information could not be loaded"><Button size="sm" variant="secondary" onClick={() => void placements.refetch()}>Retry</Button></Alert> : null}
            {activePlacement ? (
              <section className="student-dashboard__panel student-dashboard__current-placement">
                <div className="student-dashboard__panel-heading"><div><span className="student-dashboard__eyebrow student-dashboard__eyebrow--dark">YOUR CURRENT JOURNEY</span><h2>Active placement</h2><p>Keep track of your internship and supervision.</p></div><Badge tone="blue">In progress</Badge></div>
                <div className="student-dashboard__placement-summary"><div className="student-dashboard__company-mark"><Building2 size={25}/></div><div className="student-dashboard__placement-title"><h3>{activePlacement.posting?.title ?? 'Internship placement'}</h3><p>{activePlacement.company?.name ?? 'Company'}</p></div><Link to={`/placements/${activePlacement.id}`} className="student-dashboard__text-link">View placement <ArrowRight size={15}/></Link></div>
                <div className="student-dashboard__placement-meta"><div><small>Start date</small><strong>{formatDate(activePlacement.start_date)}</strong></div><div><small>End date</small><strong>{formatDate(activePlacement.end_date)}</strong></div><div><small>Faculty supervisor</small><strong>{activePlacement.faculty_supervisor?.full_name ?? 'Not assigned'}</strong></div></div>
              </section>
            ) : !placements.isLoading && !placements.isError ? (
              <section className="student-dashboard__panel student-dashboard__placement-empty"><div className="student-dashboard__empty-icon"><Briefcase size={25}/></div><div><h2>Your placement starts here</h2><p>Once you accept an internship placement, its details and progress will appear in this space.</p><Link to="/postings" className="student-dashboard__text-link">Find an opportunity <ArrowRight size={15}/></Link></div></section>
            ) : null}

            <section className="student-dashboard__panel">
              <div className="student-dashboard__panel-heading"><div><span className="student-dashboard__eyebrow student-dashboard__eyebrow--dark">MATCH YOUR NEXT STEP</span><h2>Recommended opportunities</h2><p>Explore internships available to your university.</p></div><Link to="/postings" className="student-dashboard__text-link">View all <ArrowRight size={15}/></Link></div>
              {recommended.isLoading ? <p className="student-dashboard__state" role="status">Finding opportunities for you…</p> : recommended.isError ? <div className="student-dashboard__state"><p>Opportunities could not be loaded.</p><Button size="sm" variant="secondary" onClick={() => void recommended.refetch()}>Try again</Button></div> : studentPostings.length === 0 ? <EmptyState title="No opportunities available yet" description="Check back soon. New internship opportunities will appear here." action={<Link to="/postings"><Button size="sm" variant="secondary">Browse opportunities</Button></Link>} /> : (
                <div className="student-dashboard__opportunity-list">{studentPostings.map((posting) => <Link to={`/postings/${posting.id}`} key={posting.id} className="student-dashboard__opportunity"><span className="student-dashboard__opportunity-icon"><Briefcase size={19}/></span><span className="student-dashboard__opportunity-copy"><strong>{posting.title}</strong><small>{posting.company?.name ?? 'Company'} · {POSTING_TYPE_LABELS[posting.type]}</small><small>{posting.is_remote ? 'Remote' : posting.location || 'Location not specified'}</small></span><span className="student-dashboard__opportunity-arrow"><ArrowRight size={17}/></span></Link>)}</div>
              )}
            </section>

            <section className="student-dashboard__panel">
              <div className="student-dashboard__panel-heading"><div><span className="student-dashboard__eyebrow student-dashboard__eyebrow--dark">KEEP AN EYE ON IT</span><h2>Recent applications</h2><p>Follow the progress of your internship applications.</p></div><Link to="/applications" className="student-dashboard__text-link">All applications <ArrowRight size={15}/></Link></div>
              {applications.isLoading ? <p className="student-dashboard__state" role="status">Loading your applications…</p> : applications.isError ? <div className="student-dashboard__state"><p>Your applications could not be loaded.</p><Button size="sm" variant="secondary" onClick={() => void applications.refetch()}>Try again</Button></div> : recentApplications.length === 0 ? <EmptyState title="No applications yet" description="When you apply for an opportunity, you can follow its progress here." action={<Link to="/postings"><Button size="sm" variant="secondary">Explore opportunities</Button></Link>} /> : (
                <div className="student-dashboard__application-list">{recentApplications.slice(0,4).map((application) => <Link to="/applications" key={application.id} className="student-dashboard__application"><span className="student-dashboard__application-mark"><FileCheck2 size={18}/></span><span className="student-dashboard__application-copy"><strong>{application.posting?.title ?? 'Internship application'}</strong><small>{application.company?.name ?? 'Company'} · Applied {formatDate(application.created_at)}</small></span><Badge tone="slate">{APPLICATION_STATUS_LABELS[application.status]}</Badge></Link>)}</div>
              )}
              <div className="student-dashboard__progress"><div><span>Applications in progress</span><strong>{applications.isLoading || applications.isError ? '—' : `${activeApplications.length} of ${applications.data?.length ?? 0}`}</strong></div><div className="student-dashboard__progress-track"><span style={{width:`${applicationProgress}%`}}/></div></div>
            </section>
          </div>

          <aside className="student-dashboard__side-column">
            <section className="student-dashboard__panel student-dashboard__quick-panel"><div className="student-dashboard__panel-heading"><div><span className="student-dashboard__eyebrow student-dashboard__eyebrow--dark">SHORTCUTS</span><h2>Quick actions</h2></div></div><div className="student-dashboard__quick-links"><QuickLink to="/postings" icon={<Briefcase size={18}/>} label="Browse opportunities"/><QuickLink to="/applications" icon={<FileCheck2 size={18}/>} label="My applications"/><QuickLink to="/placements" icon={<ClipboardList size={18}/>} label="My placements"/><QuickLink to="/profile" icon={<Users size={18}/>} label="My profile"/></div></section>
            <section className="student-dashboard__panel student-dashboard__notifications"><div className="student-dashboard__panel-heading"><div><span className="student-dashboard__eyebrow student-dashboard__eyebrow--dark">STAY INFORMED</span><h2>Latest updates</h2></div><Link to="/notifications" className="student-dashboard__text-link">See all</Link></div>
              {notifications.isLoading ? <p className="student-dashboard__state" role="status">Loading updates…</p> : notifications.isError ? <div className="student-dashboard__state"><p>Updates could not be loaded.</p><Button size="sm" variant="secondary" onClick={() => void notifications.refetch()}>Try again</Button></div> : (notifications.data ?? []).length === 0 ? <p className="student-dashboard__muted">You’re all caught up. New updates will appear here.</p> : <div className="student-dashboard__notification-list">{(notifications.data ?? []).slice(0,4).map((notification) => <Link to={notification.link ?? '/notifications'} key={notification.id} className="student-dashboard__notification"><span className={notification.read_at ? 'student-dashboard__notification-dot is-read' : 'student-dashboard__notification-dot'}/><span><strong>{notification.title}</strong><small>{notification.body}</small></span></Link>)}</div>}
            </section>
            <section className="student-dashboard__tip"><span><GraduationCap size={20}/></span><div><strong>Make your profile stand out</strong><p>Keep your profile details current so supervisors and placement teams have the right information.</p><Link to="/profile">Review your profile <ArrowRight size={14}/></Link></div></section>
          </aside>
        </div>
      </main>
    );
  }

  if (role === 'coordinator') {
    const coordinatorPlacements = placements.data ?? [];
    const activeCoordinatorPlacements = coordinatorPlacements.filter((item) => item.status === 'active');
    const completedCoordinatorPlacements = coordinatorPlacements.filter((item) => item.status === 'completed');
    const coordinatorApplications = applications.data ?? [];
    const unassignedPlacements = coordinatorPlacements.filter((item) => item.status === 'active' && !item.faculty_supervisor_id);

    return (
      <main className="coordinator-dashboard coordinator-workspace">
        <section className="coordinator-dashboard__hero">
          <div className="coordinator-dashboard__hero-copy">
            <span className="coordinator-eyebrow">UNIVERSITY WORKSPACE</span>
            <h1>University overview</h1>
            <p>Coordinate students, faculty supervision and internship outcomes across {profile.university?.name ?? 'your university'}.</p>
            <div className="coordinator-dashboard__hero-actions">
              <Link to="/people" className="coordinator-action coordinator-action--primary"><Users size={16} /> Manage university people <ArrowRight size={16} /></Link>
              <Link to="/analytics" className="coordinator-action coordinator-action--secondary">View analytics</Link>
            </div>
          </div>
          <div className="coordinator-dashboard__hero-aside">
            <span>SUPERVISION STATUS</span>
            <strong>{universityStats.isLoading ? '—' : universityStats.data?.placements_without_faculty ?? 0}</strong>
            <p>Active placements still needing a faculty supervisor</p>
            <Link to="/placements">Review placement assignments <ArrowRight size={14} /></Link>
          </div>
        </section>

        {universityStats.isError ? <Alert tone="danger" title="University metrics could not be loaded"><Button size="sm" variant="secondary" onClick={() => void universityStats.refetch()}>Retry metrics</Button></Alert> : null}
        {applications.isError || placements.isError ? <Alert tone="danger" title="Some workspace records could not be loaded"><Button size="sm" variant="secondary" onClick={() => { void applications.refetch(); void placements.refetch(); }}>Retry records</Button></Alert> : null}

        <section className="coordinator-dashboard__metrics" aria-label="University performance metrics">
          <StatCard label="Students" value={universityStats.isLoading || universityStats.isError ? '—' : universityStats.data?.students ?? 0} hint="Students in this university" icon={<Users />} />
          <StatCard label="Faculty supervisors" value={universityStats.isLoading || universityStats.isError ? '—' : universityStats.data?.faculty ?? 0} hint="Available academic supervisors" icon={<GraduationCap />} />
          <StatCard label="Active placements" value={universityStats.isLoading || universityStats.isError ? '—' : universityStats.data?.active_placements ?? 0} hint="Currently in progress" icon={<ClipboardList />} />
          <StatCard label="Pending applications" value={universityStats.isLoading || universityStats.isError ? '—' : universityStats.data?.pending_applications ?? 0} hint="Awaiting company decisions" icon={<FileCheck2 />} />
          <StatCard label="Unassigned placements" value={universityStats.isLoading || universityStats.isError ? '—' : universityStats.data?.placements_without_faculty ?? 0} hint="Need faculty assignment" icon={<UserCheck />} />
          <StatCard label="Completed placements" value={universityStats.isLoading || universityStats.isError ? '—' : universityStats.data?.completed_placements ?? 0} hint="Successfully completed" icon={<GraduationCap />} />
        </section>

        <div className="coordinator-dashboard__grid">
          <div className="coordinator-dashboard__main-column">
            <Card className="coordinator-panel">
              <CardHeader title="Placement supervision requiring attention" description="Active placements that do not yet have a university faculty supervisor." actions={<Link to="/placements" className="coordinator-panel__link">All placements <ArrowRight size={14} /></Link>} />
              {placements.isLoading ? <p className="coordinator-panel__state">Loading placement assignments…</p> : unassignedPlacements.length === 0 ? <EmptyState icon={<UserCheck />} title="All active placements are assigned" description="There are no active placements waiting for a faculty supervisor." /> : (
                <div className="coordinator-record-list">
                  {unassignedPlacements.slice(0, 5).map((item) => (
                    <Link to={`/placements/${item.id}`} key={item.id} className="coordinator-record">
                      <span className="coordinator-record__icon"><UserCheck size={18} /></span>
                      <span className="coordinator-record__copy"><strong>{item.student?.full_name ?? 'Student'}</strong><small>{item.posting?.title ?? 'Internship'} · {item.company?.name ?? 'Company'}</small></span>
                      <Badge tone="amber">Unassigned</Badge><ArrowRight size={16} />
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="coordinator-panel">
              <CardHeader title="Recent university applications" description="A read-only view of applications submitted by students in your university." actions={<Link to="/applications" className="coordinator-panel__link">View applications <ArrowRight size={14} /></Link>} />
              {applications.isLoading ? <p className="coordinator-panel__state">Loading applications…</p> : coordinatorApplications.length === 0 ? <EmptyState icon={<FileCheck2 />} title="No applications yet" description="Student applications will appear here as they are submitted." /> : (
                <div className="coordinator-record-list">
                  {coordinatorApplications.slice(0, 5).map((item) => (
                    <div key={item.id} className="coordinator-record">
                      <span className="coordinator-record__icon"><FileCheck2 size={18} /></span>
                      <span className="coordinator-record__copy"><strong>{item.student?.full_name ?? 'Student'}</strong><small>{item.posting?.title ?? 'Opportunity'} · {item.company?.name ?? 'Company'}</small></span>
                      <Badge tone="slate">{APPLICATION_STATUS_LABELS[item.status]}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <aside className="coordinator-dashboard__side-column">
            <Card className="coordinator-panel coordinator-panel--quick">
              <CardHeader title="Workspace shortcuts" description="Common university coordination tasks." />
              <div className="coordinator-quick-links">
                <QuickLink to="/people" icon={<Users />} label="Students & faculty" />
                <QuickLink to="/placements" icon={<ClipboardList />} label="Placement register" />
                <QuickLink to="/applications" icon={<FileCheck2 />} label="Application register" />
                <QuickLink to="/analytics" icon={<GraduationCap />} label="University analytics" />
                <QuickLink to="/notifications" icon={<BellIcon />} label="Notifications" />
              </div>
            </Card>
            <Card className="coordinator-panel">
              <CardHeader title="Placement outcomes" description="Current placement status within your university." />
              <div className="coordinator-outcome-list">
                <Row label="Active" value={placements.isLoading || placements.isError ? '—' : activeCoordinatorPlacements.length} />
                <Row label="Completed" value={placements.isLoading || placements.isError ? '—' : completedCoordinatorPlacements.length} />
                <Row label="Awaiting faculty" value={placements.isLoading || placements.isError ? '—' : unassignedPlacements.length} />
              </div>
              <Link to="/analytics" className="coordinator-panel__footer-link">Explore performance reports <ArrowRight size={14} /></Link>
            </Card>
            <Card className="coordinator-panel">
              <CardHeader title="Latest updates" description="Recent account notifications." actions={<Link to="/notifications" className="coordinator-panel__link">View all</Link>} />
              {notifications.isLoading ? <p className="coordinator-panel__state">Loading updates…</p> : notifications.isError ? <Alert tone="danger" title="Notifications unavailable"><Button size="sm" variant="secondary" onClick={() => void notifications.refetch()}>Retry</Button></Alert> : (notifications.data ?? []).length === 0 ? <p className="coordinator-panel__state">You are up to date. New university updates will appear here.</p> : (
                <div className="coordinator-record-list coordinator-record-list--compact">
                  {(notifications.data ?? []).slice(0, 4).map((item) => <Link to={item.link ?? '/notifications'} key={item.id} className="coordinator-notification"><span className={item.read_at ? 'coordinator-notification__dot is-read' : 'coordinator-notification__dot'} /><span><strong>{item.title}</strong><small>{item.body}</small></span></Link>)}
                </div>
              )}
            </Card>
          </aside>
        </div>
      </main>
    );
  }

  if (String(role) === 'platform_admin') {
    const tenantRows = [
      { label: 'Universities', count: universities.data?.length ?? 0, loading: universities.isLoading, error: universities.isError, to: '/tenants', icon: <GraduationCap className="platform-dashboard__tenant-icon" /> },
      { label: 'Companies', count: companies.data?.length ?? 0, loading: companies.isLoading, error: companies.isError, to: '/tenants', icon: <Building2 className="platform-dashboard__tenant-icon" /> },
    ];

    return (
      <div className="platform-dashboard">
        <section className="platform-dashboard__hero">
          <div>
            <span className="platform-dashboard__eyebrow">SIMS · PLATFORM CONTROL CENTER</span>
            <h1>Platform overview</h1>
            <p>Monitor organisations, internship activity and the health of the SIMS platform from one workspace.</p>
          </div>
          <Link to="/tenants" className="platform-dashboard__hero-action">
            Manage organisations <ArrowRight size={17} />
          </Link>
        </section>

        {platformStats.isError ? (
          <Alert tone="danger" title="Platform metrics could not be loaded">
            <Button size="sm" variant="secondary" onClick={() => void platformStats.refetch()}>Retry metrics</Button>
          </Alert>
        ) : null}

        <section className="platform-dashboard__metrics" aria-label="Platform metrics">
          <StatCard label="Universities" value={platformStats.isLoading ? '—' : platformStats.data?.universities ?? 0} hint="Registered university tenants" icon={<GraduationCap />} />
          <StatCard label="Companies" value={platformStats.isLoading ? '—' : platformStats.data?.companies ?? 0} hint="Employer organisations" icon={<Building2 />} />
          <StatCard label="Active placements" value={platformStats.isLoading ? '—' : platformStats.data?.active_placements ?? 0} hint="Currently in progress" icon={<ClipboardList />} />
          <StatCard label="Published postings" value={platformStats.isLoading ? '—' : platformStats.data?.published_postings ?? 0} hint="Live opportunities" icon={<Briefcase />} />
        </section>

        <div className="platform-dashboard__content">
          <section className="platform-dashboard__tenants">
            <div className="platform-dashboard__section-heading">
              <div><span>DIRECTORY</span><h2>Organisation workspaces</h2><p>Quick visibility into active tenant organisations.</p></div>
              <Link to="/tenants">Open directory <ArrowRight size={15} /></Link>
            </div>
            <div className="platform-dashboard__tenant-grid">
              <Card className="platform-dashboard__panel">
                <div className="platform-dashboard__panel-heading">
                  <span className="platform-dashboard__panel-icon">{tenantRows[0].icon}</span>
                  <div><h3>Universities</h3><p>{universities.isLoading ? 'Loading organisations…' : universities.isError ? 'Unable to load universities' : `${universities.data?.length ?? 0} active workspaces`}</p></div>
                </div>
                {universities.isLoading ? <p className="platform-dashboard__state" role="status">Loading universities…</p> :
                  universities.isError ? <div className="platform-dashboard__state"><p>University directory is unavailable.</p><Button size="sm" variant="secondary" onClick={() => void universities.refetch()}>Try again</Button></div> :
                  (universities.data ?? []).length === 0 ? <EmptyState title="No active universities" description="New university workspaces will appear here." /> :
                  <div className="platform-dashboard__tenant-list">{(universities.data ?? []).slice(0, 5).map((university) => <div className="platform-dashboard__tenant-row" key={university.id}><div><strong>{university.name}</strong><small>{university.domain ?? university.slug}</small></div><StatusBadge status={university.status} /></div>)}</div>}
                <Link className="platform-dashboard__panel-link" to="/tenants">View university directory <ArrowRight size={15} /></Link>
              </Card>

              <Card className="platform-dashboard__panel">
                <div className="platform-dashboard__panel-heading">
                  <span className="platform-dashboard__panel-icon platform-dashboard__panel-icon--lime"><Building2 /></span>
                  <div><h3>Companies</h3><p>{companies.isLoading ? 'Loading organisations…' : companies.isError ? 'Unable to load companies' : `${companies.data?.length ?? 0} registered workspaces`}</p></div>
                </div>
                {companies.isLoading ? <p className="platform-dashboard__state" role="status">Loading companies…</p> :
                  companies.isError ? <div className="platform-dashboard__state"><p>Company directory is unavailable.</p><Button size="sm" variant="secondary" onClick={() => void companies.refetch()}>Try again</Button></div> :
                  (companies.data ?? []).length === 0 ? <EmptyState title="No companies yet" description="Registered employer workspaces will appear here." /> :
                  <div className="platform-dashboard__tenant-list">{(companies.data ?? []).slice(0, 5).map((company) => <div className="platform-dashboard__tenant-row" key={company.id}><div><strong>{company.name}</strong><small>{company.industry ?? company.slug}</small></div><StatusBadge status={company.status} /></div>)}</div>}
                <Link className="platform-dashboard__panel-link" to="/tenants">View company directory <ArrowRight size={15} /></Link>
              </Card>
            </div>
          </section>

          <aside className="platform-dashboard__aside">
            <Card className="platform-dashboard__panel platform-dashboard__totals">
              <div className="platform-dashboard__section-heading"><div><span>PLATFORM ACTIVITY</span><h2>At a glance</h2></div></div>
              <div className="platform-dashboard__total-row"><span>Students</span><strong>{platformStats.isLoading ? '—' : platformStats.data?.students ?? 0}</strong></div>
              <div className="platform-dashboard__total-row"><span>Applications</span><strong>{platformStats.isLoading ? '—' : platformStats.data?.applications ?? 0}</strong></div>
              <div className="platform-dashboard__total-row"><span>All placements</span><strong>{platformStats.isLoading ? '—' : (platformStats.data?.active_placements ?? 0) + (platformStats.data?.completed_placements ?? 0)}</strong></div>
              <div className="platform-dashboard__total-row"><span>Completed placements</span><strong>{platformStats.isLoading ? '—' : platformStats.data?.completed_placements ?? 0}</strong></div>
            </Card>
            <Card className="platform-dashboard__panel platform-dashboard__quick-panel">
              <div className="platform-dashboard__section-heading"><div><span>WORKSPACE TOOLS</span><h2>Quick access</h2></div></div>
              <div className="platform-dashboard__quick-links">
                <QuickLink to="/users" icon={<Users className="dashboard-h-4-1" />} label="Manage platform users" />
                <QuickLink to="/admin/analytics" icon={<GraduationCap className="dashboard-h-4-1" />} label="Platform analytics" />
                <QuickLink to="/admin/broadcasts" icon={<Briefcase className="dashboard-h-4-1" />} label="System announcements" />
                <QuickLink to="/admin/activity-logs" icon={<ClipboardList className="dashboard-h-4-1" />} label="Activity logs" />
                <QuickLink to="/admin/system-alerts" icon={<Building2 className="dashboard-h-4-1" />} label="Internal system alerts" />
                <QuickLink to="/admin/management" icon={<UserCheck className="dashboard-h-4-1" />} label="Admin management" />
              </div>
            </Card>
          </aside>
        </div>
      </div>
    );
  }

  const primaryAction =
    role === 'company_admin' || role === 'site_supervisor' ? (
      <Link to="/manage/postings/new">
        <Button>
          <Plus className='dashboard-h-4-1' /> New posting
        </Button>
      </Link>
    ) : role === 'coordinator' || role === 'faculty_supervisor' ? (
      <Link to="/placements">
        <Button variant="secondary">View placements</Button>
      </Link>
    ) : role === 'platform_admin' ? (
      <Link to="/tenants">
        <Button variant="secondary">Manage tenants</Button>
      </Link>
    ) : (
      <Link to="/postings">
        <Button>
          Browse opportunities <ArrowRight className='dashboard-h-4-1' />
        </Button>
      </Link>
    );

  return (
    <div className={role === 'student' ? 'student-portal-page student-dashboard-page' : undefined}>
      <section className="dashboard-overview">
        <div className="dashboard-overview__copy">
          <span className="dashboard-overview__eyebrow">YOUR SIMS WORKSPACE</span>
          <h1 className="dashboard-overview__title">Good to see you, {firstName}.</h1>
          <p className="dashboard-overview__description">{roleDescription[role ?? 'student']}</p>
        </div>
        <div className="dashboard-overview__actions">{primaryAction}</div>
      </section>

      {role === 'faculty_supervisor' ? (
        <div className='dashboard-mb-6-1'>
          <Card>
            <CardHeader
              title="Logs awaiting review"
              description="Daily entries combined into weekly reports that need your approval."
              actions={
                <Link to="/placements" className='dashboard-text-xs-1'>
                  All placements
                </Link>
              }
            />
            {pendingLogs.isLoading ? (
              <p className='dashboard-text-xs-2' role="status">Loading submitted reports…</p>
            ) : pendingLogs.isError ? (
              <Alert tone="danger" title="Could not load submitted reports">
                <Button size="sm" variant="secondary" onClick={() => void pendingLogs.refetch()}>Try again</Button>
              </Alert>
            ) : visibleLogs.length === 0 ? (
              <EmptyState title="No logs awaiting review" description="New submissions will appear here." />
            ) : (
              <div className='dashboard-divide-y-1'>
                {visibleLogs.map((log) => (
                  <Link
                    key={log.id}
                    to={`/placements/${log.placement_id}`}
                    className='dashboard-flex-1'
                  >
                    <div className='dashboard-min-w-0-1'>
                      <p className='dashboard-truncate-1'>
                        Week {log.week_number} · {log.placement?.student?.full_name ?? 'Student'}
                      </p>
                      <p className='dashboard-truncate-2'>
                        {log.placement?.posting?.title ?? 'Placement'} · submitted {formatDate(log.submitted_at)}
                      </p>
                    </div>
                    <Badge tone="amber">{LOG_STATUS_LABELS.submitted}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : null}

      <div className='dashboard-grid-1'>
        {cards.map((card) => (
          <StatCard key={card.label} label={card.label} value={card.value} hint={card.hint ?? statsHint} icon={card.icon} />
        ))}
      </div>

      <div className='dashboard-mt-6-1 dashboard-main-grid'>
        <div className='dashboard-space-y-6-1'>
          {role === 'student' ? (
            <>
              {activePlacement ? (
                <Card>
                  <CardHeader
                    title="Current placement"
                    description={`${activePlacement.company?.name ?? 'Company'} · ${activePlacement.posting?.title ?? 'Placement'}`}
                    actions={
                      <Link to={`/placements/${activePlacement.id}`}>
                        <Button size="sm" variant="secondary">
                          Open placement
                        </Button>
                      </Link>
                    }
                  />
                  <div className='dashboard-grid-2'>
                    <div>
                      <p className='dashboard-text-xs-2'>Dates</p>
                      <p className='dashboard-mt-1-1'>
                        {formatDate(activePlacement.start_date)} – {formatDate(activePlacement.end_date)}
                      </p>
                    </div>
                    <div>
                      <p className='dashboard-text-xs-2'>Site supervisor</p>
                      <p className='dashboard-mt-1-1'>
                        {activePlacement.site_supervisor?.full_name ?? '—'}
                      </p>
                    </div>
                    <div>
                      <p className='dashboard-text-xs-2'>Faculty supervisor</p>
                      <p className='dashboard-mt-1-1'>
                        {activePlacement.faculty_supervisor?.full_name ?? 'Not assigned'}
                      </p>
                    </div>
                  </div>
                </Card>
              ) : null}

              <Card>
                <CardHeader
                  title="Recommended opportunities"
                  description="Published roles visible to your university."
                  actions={
                    <Link to="/postings" className='dashboard-text-xs-1'>
                      Browse all
                    </Link>
                  }
                />
                {recommended.isLoading ? (
                  <p className='dashboard-text-xs-2' role="status">Loading opportunities…</p>
                ) : recommended.isError ? (
                  <Alert tone="danger" title="Could not load opportunities">
                    <Button size="sm" variant="secondary" onClick={() => void recommended.refetch()}>Try again</Button>
                  </Alert>
                ) : studentPostings.length === 0 ? (
                  <EmptyState
                    title="No opportunities yet"
                    description="New postings from partner companies will show up here."
                    action={
                      <Link to="/postings">
                        <Button size="sm" variant="secondary">Refresh opportunities</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className='dashboard-divide-y-1'>
                    {studentPostings.map((posting) => (
                      <Link
                        key={posting.id}
                        to={`/postings/${posting.id}`}
                        className='dashboard-flex-1'
                      >
                        <div className='dashboard-min-w-0-1'>
                          <p className='dashboard-truncate-1'>{posting.title}</p>
                          <p className='dashboard-truncate-2'>
                            {posting.company?.name ?? 'Company'} · {POSTING_TYPE_LABELS[posting.type]} ·{' '}
                            {posting.is_remote ? 'Remote' : posting.location}
                          </p>
                        </div>
                        <Badge tone="blue">{POSTING_TYPE_LABELS[posting.type]}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>
            </>
          ) : role === 'platform_admin' ? (
            <>
              <Card>
                <CardHeader
                  title="Universities"
                  description="Tenant workspaces on the platform."
                  actions={
                    <Link to="/tenants" className='dashboard-text-xs-1'>
                      Manage
                    </Link>
                  }
                />
                <div className='dashboard-divide-y-1'>
                  {(universities.data ?? []).map((university) => (
                    <div key={university.id} className='dashboard-flex-2'>
                      <div>
                        <p className='dashboard-text-sm-1'>{university.name}</p>
                        <p className='dashboard-text-xs-2'>{university.domain ?? university.slug}</p>
                      </div>
                      <StatusBadge status={university.status} />
                    </div>
                  ))}
                </div>
              </Card>
              <Card>
                <CardHeader
                  title="Companies"
                  description="Employer workspaces on the platform."
                  actions={
                    <Link to="/tenants" className='dashboard-text-xs-1'>
                      Manage
                    </Link>
                  }
                />
                <div className='dashboard-divide-y-1'>
                  {(companies.data ?? []).map((company) => (
                    <div key={company.id} className='dashboard-flex-2'>
                      <div>
                        <p className='dashboard-text-sm-1'>{company.name}</p>
                        <p className='dashboard-text-xs-2'>{company.industry ?? company.slug}</p>
                      </div>
                      <StatusBadge status={company.status} />
                    </div>
                  ))}
                </div>
              </Card>
            </>
          ) : (
            <>
              {role === 'coordinator' && placementsWithoutFaculty.length > 0 ? (
                <Card>
                  <CardHeader
                    title="Placements without a faculty supervisor"
                    description="Assign a faculty supervisor to keep supervision on track."
                  />
                  <div className='dashboard-divide-y-1'>
                    {placementsWithoutFaculty.map((placement) => (
                      <Link
                        key={placement.id}
                        to={`/placements/${placement.id}`}
                        className='dashboard-flex-1'
                      >
                        <div>
                          <p className='dashboard-text-sm-1'>
                            {placement.student?.full_name ?? 'Student'}
                          </p>
                          <p className='dashboard-text-xs-2'>
                            {placement.company?.name} · {placement.posting?.title}
                          </p>
                        </div>
                        <Button size="sm" variant="outline">
                          Assign
                        </Button>
                      </Link>
                    ))}
                  </div>
                </Card>
              ) : null}

              <Card>
                <CardHeader
                  title="Recent applications"
                  description="Applications you can access based on your role."
                  actions={
                    <Link to="/applications" className='dashboard-text-xs-1'>
                      View all
                    </Link>
                  }
                />
                {applications.isLoading ? (
                  <p className='dashboard-text-xs-2' role="status">Loading applications…</p>
                ) : applications.isError ? (
                  <Alert tone="danger" title="Could not load applications">
                    <Button size="sm" variant="secondary" onClick={() => void applications.refetch()}>Try again</Button>
                  </Alert>
                ) : recentApplications.length === 0 ? (
                  <EmptyState title="No applications yet" />
                ) : (
                  <div className='dashboard-divide-y-1'>
                    {recentApplications.map((application) => (
                      <Link
                        key={application.id}
                        to="/applications"
                        className='dashboard-flex-1'
                      >
                        <div className='dashboard-min-w-0-1'>
                          <p className='dashboard-truncate-1'>
                            {application.student?.full_name ?? 'Applicant'}
                          </p>
                          <p className='dashboard-truncate-2'>
                            {application.posting?.title} · {application.company?.name}
                          </p>
                        </div>
                        <Badge tone="slate">{APPLICATION_STATUS_LABELS[application.status]}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}
        </div>

        <div className='dashboard-space-y-6-2'>
          {role !== 'platform_admin' ? (
            <Card>
              <CardHeader title="Quick actions" />
              <div className='dashboard-space-y-2-1'>
                {role === 'student' ? (
                  <>
                    <QuickLink to="/postings" icon={<Briefcase className='dashboard-h-4-1' />} label="Browse opportunities" />
                    <QuickLink to="/applications" icon={<FileCheck2 className='dashboard-h-4-1' />} label="My applications" />
                    <QuickLink to="/placements" icon={<ClipboardList className='dashboard-h-4-1' />} label="My placement" />
                  </>
                ) : role === 'company_admin' || role === 'site_supervisor' ? (
                  <>
                    <QuickLink to="/manage/postings" icon={<Briefcase className='dashboard-h-4-1' />} label="Manage postings" />
                    <QuickLink to="/applications" icon={<FileCheck2 className='dashboard-h-4-1' />} label="Review applications" />
                    <QuickLink to="/placements" icon={<ClipboardList className='dashboard-h-4-1' />} label="Placements" />
                  </>
                ) : role === 'coordinator' ? (
                  <>
                    <QuickLink to="/people" icon={<Users className='dashboard-h-4-1' />} label="Students & faculty" />
                    <QuickLink to="/applications" icon={<FileCheck2 className='dashboard-h-4-1' />} label="Applications" />
                    <QuickLink to="/placements" icon={<ClipboardList className='dashboard-h-4-1' />} label="Placements" />
                  </>
                ) : (
                  <>
                    <QuickLink to="/placements" icon={<ClipboardList className='dashboard-h-4-1' />} label="My placements" />
                    <QuickLink to="/people" icon={<Users className='dashboard-h-4-1' />} label="Students" />
                    <QuickLink to="/applications" icon={<FileCheck2 className='dashboard-h-4-1' />} label="Applications" />
                  </>
                )}
              </div>
            </Card>
          ) : (
            <Card>
              <CardHeader title="Platform totals" />
              <div className='dashboard-space-y-3-1'>
                <Row label="Students" value={platformStats.data?.students ?? '—'} />
                <Row label="Applications" value={platformStats.data?.applications ?? '—'} />
                <Row label="Completed placements" value={platformStats.data?.completed_placements ?? '—'} />
              </div>
            </Card>
          )}

          {role !== 'platform_admin' ? (
            <Card>
              <CardHeader title="Notifications" description="Recent updates for you." />
              {notifications.isLoading ? (
                <p className='dashboard-text-xs-2' role="status">Loading notifications…</p>
              ) : notifications.isError ? (
                <Alert tone="danger" title="Could not load notifications">
                  <Button size="sm" variant="secondary" onClick={() => void notifications.refetch()}>Try again</Button>
                </Alert>
              ) : (notifications.data ?? []).length === 0 ? (
                <EmptyState title="Nothing new" description="You are up to date." />
              ) : (
                <div className='dashboard-divide-y-1'>
                  {(notifications.data ?? []).slice(0, 4).map((notification) => (
                    <Link
                      key={notification.id}
                      to={notification.link ?? '/notifications'}
                      className='dashboard-block-1'
                    >
                      <p className='dashboard-text-sm-1'>{notification.title}</p>
                      <p className='dashboard-mt-05-1'>{notification.body}</p>
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function QuickLink({ to, icon, label }: { to: string; icon: JSX.Element; label: string }) {
  return (
    <Link
      to={to}
      className='dashboard-flex-3'
    >
      <span className='dashboard-text-slate-400-1'>{icon}</span>
      {label}
      <ArrowRight className='dashboard-ml-auto-1' />
    </Link>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className='dashboard-flex-4'>
      <span className='dashboard-text-slate-500-1'>{label}</span>
      <span className='dashboard-font-semibold-1'>{value}</span>
    </div>
  );
}
