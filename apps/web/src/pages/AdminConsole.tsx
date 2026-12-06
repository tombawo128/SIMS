import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity, AlertCircle, AlertTriangle, Bell, CheckCircle2, Clock3,
  Megaphone, RefreshCw, Search, ShieldAlert, Users, BarChart3, Building2,
  BriefcaseBusiness, GraduationCap, UserRound, ClipboardList, Database, Settings2, ArrowUpRight,
} from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Input, Spinner } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { Link } from 'react-router-dom';

type AdminBroadcast = {
  id: string;
  title: string;
  body: string;
  audience_role: string | null;
  link: string | null;
  recipients_count: number;
  created_by: string;
  created_at: string;
};

type SystemAlert = {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  source: string;
  resolved_at: string | null;
  resolved_by: string | null;
  created_at: string;
};

type AuditLog = {
  id: number;
  actor_id: string | null;
  entity: string;
  entity_id: string | null;
  action: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

const ROLE_OPTIONS = [
  { value: '', label: 'All active users' },
  { value: 'student', label: 'Students' },
  { value: 'faculty_supervisor', label: 'Faculty supervisors' },
  { value: 'coordinator', label: 'Coordinators' },
  { value: 'site_supervisor', label: 'Site supervisors' },
  { value: 'company_admin', label: 'Company administrators' },
  { value: 'platform_admin', label: 'Platform administrators' },
];

const dateTime = (value: string) => new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium', timeStyle: 'short',
}).format(new Date(value));

function AdminOperationHeader({ title, description, icon }: { title: string; description: string; icon: ReactNode }) {
  return (
    <section className='page-hero admin-page-hero admin-module-hero'>
      <div>
        <span className='page-hero__eyebrow'>SIMS ADMINISTRATION</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <span className='admin-module-hero__icon'>{icon}</span>
    </section>
  );
}

function Feedback({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'error' }) {
  return <div className={`admin-ops-feedback admin-ops-feedback--${tone}`} role='status'>{children}</div>;
}

export function Broadcasts() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audienceRole, setAudienceRole] = useState('');
  const [link, setLink] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const broadcasts = useQuery({
    queryKey: ['admin-broadcasts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_broadcasts')
        .select('id,title,body,audience_role,link,recipients_count,created_by,created_at')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as AdminBroadcast[];
    },
  });

  const publish = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('publish_admin_broadcast', {
        p_title: title.trim(),
        p_body: body.trim(),
        p_audience_role: audienceRole || null,
        p_link: link.trim() || null,
      });
      if (error) throw error;
      return data as { id: string; recipients_count: number };
    },
    onSuccess: async (result) => {
      setFeedback({ text: `Announcement sent to ${result.recipients_count.toLocaleString()} active recipient(s).`, tone: 'success' });
      setTitle(''); setBody(''); setAudienceRole(''); setLink('');
      await queryClient.invalidateQueries({ queryKey: ['admin-broadcasts'] });
    },
    onError: (error) => setFeedback({ text: error.message || 'The announcement could not be sent.', tone: 'error' }),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    if (!title.trim() || title.trim().length > 160 || !body.trim() || body.trim().length > 5000) {
      setFeedback({ text: 'Enter a title (1–160 characters) and message (1–5,000 characters).', tone: 'error' });
      return;
    }
    if (link.trim()) {
      try { const parsed = new URL(link.trim()); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); }
      catch { setFeedback({ text: 'Use a valid HTTP or HTTPS link, or leave the link empty.', tone: 'error' }); return; }
    }
    publish.mutate();
  };

  return (
    <div className='admin-console admin-module-page admin-ops-page'>
      <AdminOperationHeader title='Broadcasts' description='Send platform announcements to active SIMS users and review previously sent messages.' icon={<Megaphone size={24} />} />
      <div className='admin-ops-grid admin-ops-grid--broadcasts'>
        <Card>
          <CardHeader title='Compose announcement' description='Publishing creates an in-app notification for each matching active user other than you.' />
          <form className='admin-ops-form' onSubmit={submit}>
            <label className='admin-ops-field'>
              <span>Announcement title</span>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder='e.g. Internship application window' required />
              <small>{title.length}/160</small>
            </label>
            <label className='admin-ops-field'>
              <span>Message</span>
              <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} rows={6} placeholder='Write the announcement details…' required />
              <small>{body.length}/5,000</small>
            </label>
            <label className='admin-ops-field'>
              <span>Audience</span>
              <select value={audienceRole} onChange={(event) => setAudienceRole(event.target.value)}>
                {ROLE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className='admin-ops-field'>
              <span>Optional link</span>
              <Input value={link} onChange={(event) => setLink(event.target.value)} placeholder='https://…' inputMode='url' />
            </label>
            {feedback && <Feedback tone={feedback.tone}>{feedback.text}</Feedback>}
            <div className='admin-ops-form__footer'>
              <p><Users size={15} /> Recipients are calculated by the database at send time.</p>
              <Button type='submit' loading={publish.isPending}><Megaphone size={16} /> Send announcement</Button>
            </div>
          </form>
        </Card>
        <Card>
          <CardHeader title='Recent announcements' description='Latest 50 records from the admin broadcast history.' />
          {broadcasts.isLoading ? <div className='admin-ops-loading'><Spinner /></div> : broadcasts.isError ? (
            <div className='admin-ops-error'><AlertCircle size={18} /> {broadcasts.error.message}</div>
          ) : broadcasts.data?.length ? (
            <div className='admin-ops-record-list'>
              {broadcasts.data.map((item) => (
                <article className='admin-ops-record' key={item.id}>
                  <div className='admin-ops-record__top'><strong>{item.title}</strong><Badge tone='blue'>{item.recipients_count.toLocaleString()} recipients</Badge></div>
                  <p>{item.body}</p>
                  <div className='admin-ops-record__meta'><span>{item.audience_role ? ROLE_OPTIONS.find((role) => role.value === item.audience_role)?.label ?? item.audience_role : 'All active users'}</span><time>{dateTime(item.created_at)}</time></div>
                  {item.link && <a href={item.link} target='_blank' rel='noreferrer'>Open announcement link</a>}
                </article>
              ))}
            </div>
          ) : <EmptyState icon={<Megaphone size={22} />} title='No announcements yet' description='Published announcements will appear here.' />}
        </Card>
      </div>
    </div>
  );
}

export function ActivityLogs() {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');
  const logs = useQuery({
    queryKey: ['admin-activity-logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('audit_logs')
        .select('id,actor_id,entity,entity_id,action,metadata,created_at')
        .order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as AuditLog[];
    },
  });

  const entities = useMemo(() => [...new Set((logs.data ?? []).map((item) => item.entity))].sort(), [logs.data]);
  const filtered = useMemo(() => (logs.data ?? []).filter((item) => {
    const matchesEntity = entityFilter === 'all' || item.entity === entityFilter;
    const haystack = [item.action, item.entity, item.entity_id ?? '', item.actor_id ?? '', JSON.stringify(item.metadata ?? {})].join(' ').toLowerCase();
    return matchesEntity && haystack.includes(search.toLowerCase().trim());
  }), [logs.data, entityFilter, search]);

  return (
    <div className='admin-console admin-module-page admin-ops-page'>
      <AdminOperationHeader title='Activity Logs' description='Review recorded administrative and platform events from the SIMS audit trail.' icon={<Activity size={24} />} />
      <Card>
        <div className='admin-ops-toolbar'>
          <div className='admin-ops-search'><Search size={17} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='Search action, entity, actor or metadata' /></div>
          <select value={entityFilter} onChange={(event) => setEntityFilter(event.target.value)} aria-label='Filter by entity'>
            <option value='all'>All entities</option>
            {entities.map((entity) => <option key={entity} value={entity}>{entity.replaceAll('_', ' ')}</option>)}
          </select>
          <Button variant='secondary' onClick={() => void logs.refetch()} disabled={logs.isFetching}><RefreshCw size={15} /> Refresh</Button>
        </div>
        {logs.isLoading ? <div className='admin-ops-loading'><Spinner /></div> : logs.isError ? (
          <div className='admin-ops-error'><AlertCircle size={18} /> {logs.error.message}</div>
        ) : filtered.length ? (
          <div className='admin-ops-table-wrap'>
            <table className='admin-ops-table'>
              <thead><tr><th>Event</th><th>Entity</th><th>Actor ID</th><th>Record ID</th><th>Recorded</th></tr></thead>
              <tbody>{filtered.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.action.replaceAll('_', ' ')}</strong><small>{item.metadata && Object.keys(item.metadata).length ? JSON.stringify(item.metadata) : 'No additional metadata'}</small></td>
                  <td>{item.entity.replaceAll('_', ' ')}</td>
                  <td className='admin-ops-mono'>{item.actor_id ?? 'System / unavailable'}</td>
                  <td className='admin-ops-mono'>{item.entity_id ?? '—'}</td>
                  <td><time>{dateTime(item.created_at)}</time></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState icon={<Activity size={22} />} title='No matching activity' description={logs.data?.length ? 'Adjust the search or entity filter.' : 'No audit events are currently available.'} />}
        <div className='admin-ops-table-footer'>Showing {filtered.length.toLocaleString()} of {(logs.data ?? []).length.toLocaleString()} loaded events · newest 200 records</div>
      </Card>
    </div>
  );
}

export function SystemAlerts() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<SystemAlert['severity']>('info');
  const [showResolved, setShowResolved] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const alerts = useQuery({
    queryKey: ['admin-system-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_alerts')
        .select('id,title,message,severity,source,resolved_at,resolved_by,created_at')
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as SystemAlert[];
    },
  });

  const createAlert = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('create_system_alert', {
        p_title: title.trim(), p_message: message.trim(), p_severity: severity, p_source: 'admin',
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async () => {
      setFeedback({ text: 'System alert created.', tone: 'success' });
      setTitle(''); setMessage(''); setSeverity('info');
      await queryClient.invalidateQueries({ queryKey: ['admin-system-alerts'] });
    },
    onError: (error) => setFeedback({ text: error.message || 'The alert could not be created.', tone: 'error' }),
  });

  const resolveAlert = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('resolve_system_alert', { p_id: id });
      if (error) throw error;
    },
    onSuccess: async () => {
      setFeedback({ text: 'Alert marked as resolved.', tone: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['admin-system-alerts'] });
    },
    onError: (error) => setFeedback({ text: error.message || 'The alert could not be resolved.', tone: 'error' }),
  });

  const activeCount = (alerts.data ?? []).filter((item) => !item.resolved_at).length;
  const visibleAlerts = (alerts.data ?? []).filter((item) => showResolved || !item.resolved_at);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setFeedback(null);
    if (!title.trim() || title.trim().length > 180 || !message.trim() || message.trim().length > 5000) {
      setFeedback({ text: 'Enter a title (1–180 characters) and message (1–5,000 characters).', tone: 'error' }); return;
    }
    createAlert.mutate();
  };

  return (
    <div className='admin-console admin-module-page admin-ops-page'>
      <AdminOperationHeader title='System Alerts' description='Create operational alerts, monitor unresolved items and record resolution through the existing admin controls.' icon={<Bell size={24} />} />
      <div className='admin-ops-stats'>
        <div><span>Unresolved alerts</span><strong>{alerts.isLoading ? '—' : activeCount}</strong></div>
        <div><span>Loaded alert history</span><strong>{alerts.isLoading ? '—' : alerts.data?.length ?? 0}</strong></div>
        <div><span>Critical unresolved</span><strong>{alerts.isLoading ? '—' : (alerts.data ?? []).filter((item) => !item.resolved_at && item.severity === 'critical').length}</strong></div>
      </div>
      <div className='admin-ops-grid admin-ops-grid--alerts'>
        <Card>
          <CardHeader title='Create system alert' description='Alerts are stored in SIMS and recorded in the audit trail.' />
          <form className='admin-ops-form' onSubmit={submit}>
            <label className='admin-ops-field'><span>Alert title</span><Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} required placeholder='Short operational summary' /><small>{title.length}/180</small></label>
            <label className='admin-ops-field'><span>Details</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} rows={5} required placeholder='Describe the issue or notice…' /><small>{message.length}/5,000</small></label>
            <label className='admin-ops-field'><span>Severity</span><select value={severity} onChange={(event) => setSeverity(event.target.value as SystemAlert['severity'])}><option value='info'>Information</option><option value='warning'>Warning</option><option value='critical'>Critical</option></select></label>
            {feedback && <Feedback tone={feedback.tone}>{feedback.text}</Feedback>}
            <Button type='submit' loading={createAlert.isPending}><AlertTriangle size={16} /> Create alert</Button>
          </form>
        </Card>
        <Card>
          <div className='admin-ops-list-heading'><CardHeader title='Alert history' description='Latest 100 system alert records.' /><label className='admin-ops-toggle'><input type='checkbox' checked={showResolved} onChange={(event) => setShowResolved(event.target.checked)} /> Include resolved</label></div>
          {alerts.isLoading ? <div className='admin-ops-loading'><Spinner /></div> : alerts.isError ? <div className='admin-ops-error'><AlertCircle size={18} /> {alerts.error.message}</div> : visibleAlerts.length ? (
            <div className='admin-ops-record-list'>
              {visibleAlerts.map((item) => (
                <article className={`admin-ops-record admin-ops-record--alert admin-ops-record--${item.severity}`} key={item.id}>
                  <div className='admin-ops-record__top'><strong>{item.title}</strong><span className={`admin-ops-severity admin-ops-severity--${item.severity}`}>{item.severity}</span></div>
                  <p>{item.message}</p>
                  <div className='admin-ops-record__meta'><span>{item.source}</span><time>{dateTime(item.created_at)}</time></div>
                  {item.resolved_at ? <div className='admin-ops-resolved'><CheckCircle2 size={15} /> Resolved {dateTime(item.resolved_at)}</div> : <Button variant='secondary' size='sm' loading={resolveAlert.isPending && resolveAlert.variables === item.id} disabled={resolveAlert.isPending} onClick={() => { setFeedback(null); resolveAlert.mutate(item.id); }}>Mark resolved</Button>}
                </article>
              ))}
            </div>
          ) : <EmptyState icon={<ShieldAlert size={22} />} title='No alerts to display' description={showResolved ? 'No system alerts have been recorded.' : 'There are no unresolved alerts.'} />}
        </Card>
      </div>
    </div>
  );
}

type PlatformAnalytics = {
  users_total: number; students: number; university_staff: number; company_staff: number;
  platform_admins: number; pending_users: number; active_users: number; universities: number;
  companies: number; applications: number; placements: number; job_postings: number; broadcasts: number;
};

function AnalyticsMetric({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <div className='admin-analytics-metric'><span className='admin-analytics-metric__icon'>{icon}</span><div><span>{label}</span><strong>{value.toLocaleString()}</strong></div></div>;
}

export function Analytics() {
  const analytics = useQuery({
    queryKey: ['platform-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_platform_analytics');
      if (error) throw error;
      return data as unknown as PlatformAnalytics;
    },
  });
  const metrics = analytics.data;
  const roles = metrics ? [
    { label: 'Students', value: metrics.students },
    { label: 'University staff', value: metrics.university_staff },
    { label: 'Company staff', value: metrics.company_staff },
    { label: 'Platform administrators', value: metrics.platform_admins },
  ] : [];
  const maxRoleCount = Math.max(1, ...roles.map((item) => item.value));

  return <div className='admin-console admin-module-page admin-analytics-page'>
    <AdminOperationHeader title='Platform Analytics' description='A live snapshot of SIMS platform records, calculated by the existing platform analytics function.' icon={<BarChart3 size={24} />} />
    <div className='admin-analytics-toolbar'><span><i className='admin-analytics-live-dot' /> Live database snapshot · not a historical trend report</span><Button variant='secondary' onClick={() => void analytics.refetch()} disabled={analytics.isFetching}><RefreshCw size={15} /> Refresh data</Button></div>
    {analytics.isLoading ? <div className='admin-ops-loading'><Spinner /></div> : analytics.isError ? <Card><div className='admin-ops-error'><AlertCircle size={18} /> Could not load platform analytics: {analytics.error.message}</div></Card> : metrics ? <>
      <section className='admin-analytics-section'><div className='admin-analytics-section__heading'><div><h2>Platform overview</h2><p>Current totals for non-archived users and platform records.</p></div></div>
        <div className='admin-analytics-metrics'>
          <AnalyticsMetric label='Total users' value={metrics.users_total} icon={<Users size={19} />} />
          <AnalyticsMetric label='Active users' value={metrics.active_users} icon={<UserRound size={19} />} />
          <AnalyticsMetric label='Pending users' value={metrics.pending_users} icon={<Clock3 size={19} />} />
          <AnalyticsMetric label='Universities' value={metrics.universities} icon={<GraduationCap size={19} />} />
          <AnalyticsMetric label='Companies' value={metrics.companies} icon={<Building2 size={19} />} />
          <AnalyticsMetric label='Job postings' value={metrics.job_postings} icon={<BriefcaseBusiness size={19} />} />
          <AnalyticsMetric label='Applications' value={metrics.applications} icon={<ClipboardList size={19} />} />
          <AnalyticsMetric label='Placements' value={metrics.placements} icon={<CheckCircle2 size={19} />} />
          <AnalyticsMetric label='Broadcasts' value={metrics.broadcasts} icon={<Megaphone size={19} />} />
        </div>
      </section>
      <div className='admin-analytics-detail-grid'>
        <Card><CardHeader title='User composition' description='Current profile counts grouped by SIMS role.' /><div className='admin-analytics-breakdown'>
          {roles.map((item) => <div className='admin-analytics-breakdown__item' key={item.label}><div><span>{item.label}</span><strong>{item.value.toLocaleString()}</strong></div><div className='admin-analytics-breakdown__track'><span style={{ width: `${(item.value / maxRoleCount) * 100}%` }} /></div></div>)}
        </div></Card>
        <Card><CardHeader title='Account status' description='Current account status totals returned by the analytics function.' /><div className='admin-analytics-status-list'>
          <div><span><i className='admin-analytics-status-dot' /> Active accounts</span><strong>{metrics.active_users.toLocaleString()}</strong></div>
          <div><span><i className='admin-analytics-status-dot admin-analytics-status-dot--pending' /> Pending accounts</span><strong>{metrics.pending_users.toLocaleString()}</strong></div>
          <div><span>Total non-archived profiles</span><strong>{metrics.users_total.toLocaleString()}</strong></div>
        </div></Card>
      </div>
      <p className='admin-analytics-note'><Database size={15} /> These are totals, not date-bounded activity. The current source does not provide historical snapshots, daily trends, conversion rates or time-series data.</p>
    </> : <EmptyState icon={<BarChart3 size={22} />} title='Analytics data unavailable' description='The analytics function returned no data.' />}
  </div>;
}

const ADMIN_DESTINATIONS = [
  { title: 'Platform users', description: 'Review accounts, update permitted statuses and manage user access.', href: '/users', icon: <Users size={19} />, group: 'People and organisations' },
  { title: 'Organisations', description: 'Manage university and company records and invitations.', href: '/tenants', icon: <Building2 size={19} />, group: 'People and organisations' },
  { title: 'Recycle bin', description: 'Review archived entities and restore records where supported.', href: '/recycle-bin', icon: <Database size={19} />, group: 'People and organisations' },
  { title: 'Broadcasts', description: 'Publish platform announcements and review recipient counts.', href: '/admin/broadcasts', icon: <Megaphone size={19} />, group: 'Platform operations' },
  { title: 'Activity logs', description: 'Inspect recorded audit events and administrative activity.', href: '/admin/activity-logs', icon: <Activity size={19} />, group: 'Platform operations' },
  { title: 'System alerts', description: 'Create operational alerts and resolve existing items.', href: '/admin/system-alerts', icon: <Bell size={19} />, group: 'Platform operations' },
  { title: 'Platform analytics', description: 'View current platform totals from the analytics function.', href: '/admin/analytics', icon: <BarChart3 size={19} />, group: 'Insights' },
];

export function AdminConsole() {
  const groups = [...new Set(ADMIN_DESTINATIONS.map((item) => item.group))];
  return <div className='admin-console admin-module-page admin-management-page'>
    <AdminOperationHeader title='Administration' description='A central directory of the platform administration workflows currently available in SIMS.' icon={<Settings2 size={24} />} />
    <div className='admin-management-notice'><ShieldAlert size={18} /><div><strong>Administration settings are not configured as a separate SIMS module.</strong><p>This page links to existing administrative workflows. It does not expose unsupported global settings, feature flags or maintenance controls.</p></div></div>
    {groups.map((group) => <section className='admin-management-group' key={group}><div className='admin-analytics-section__heading'><div><h2>{group}</h2><p>Existing protected administration pages.</p></div></div><div className='admin-management-grid'>
      {ADMIN_DESTINATIONS.filter((item) => item.group === group).map((item) => <Link className='admin-management-link' to={item.href} key={item.href}><span className='admin-management-link__icon'>{item.icon}</span><span className='admin-management-link__copy'><strong>{item.title}</strong><small>{item.description}</small></span><ArrowUpRight size={17} /></Link>)}
    </div></section>)}
    <div className='admin-management-footnote'><AlertCircle size={16} /><span>Global feature switches, maintenance mode and platform-wide policy settings have no existing backing data sources or administrative APIs in this repository, so they have not been added as interactive controls.</span></div>
  </div>;
}
