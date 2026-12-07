import { useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity, AlertTriangle, BellRing, CheckCircle2, Clock3, Download,
  Info, Megaphone, RefreshCw, Search, Send, ShieldCheck, Users,
  Building2, GraduationCap, BriefcaseBusiness,
} from 'lucide-react';
import { formatDateTime, ROLE_LABELS, toCsv, type UserRole } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { GeneralAdmins } from '@/components/GeneralAdmins';
import { supabase } from '@/lib/supabase';
import { downloadCsv, errorMessage } from '@/lib/utils';
import { Alert, Button, Card, EmptyState, Input, Spinner, StatCard, useToast } from '@/components/ui';

type Broadcast = {
  id: string; title: string; body: string; audience_role: UserRole | null;
  link: string | null; recipients_count: number; created_by: string; created_at: string;
};
type SystemAlert = {
  id: string; title: string; message: string; severity: 'info' | 'warning' | 'critical';
  source: string; resolved_at: string | null; resolved_by: string | null; created_at: string;
};
type AuditLog = {
  id: number; actor_id: string | null; entity: string; entity_id: string | null;
  action: string; metadata: Record<string, unknown>; created_at: string;
  actor_name?: string | null; actor_email?: string | null;
};
type PlatformAnalytics = {
  users_total: number; students: number; university_staff: number; company_staff: number;
  platform_admins: number; pending_users: number; active_users: number; universities: number;
  companies: number; applications: number; placements: number; job_postings: number; broadcasts: number;
};

const ROLES = Object.entries(ROLE_LABELS) as [UserRole, string][];
const dateLabel = (value: string) => formatDateTime(value);
const shortId = (value: string | null) => value ? value.slice(0, 8) : 'System';

function PageHero({ eyebrow, title, description, aside }: {
  eyebrow: string; title: string; description: string; aside?: ReactNode;
}) {
  return <section className="admin-workspace-hero admin-console-hero">
    <div><span className="page-hero__eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>
    {aside ? <div className="admin-console-hero__aside">{aside}</div> : null}
  </section>;
}

function QueryState({ loading, error, retry, children }: {
  loading: boolean; error: unknown; retry: () => void; children: ReactNode;
}) {
  if (loading) return <div className="admin-console-loading"><Spinner /></div>;
  if (error) return <Alert tone="danger" title="Could not load this workspace">
    {errorMessage(error)} <Button size="sm" variant="secondary" onClick={retry}>Try again</Button>
  </Alert>;
  return <>{children}</>;
}

export function Broadcasts() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'all' | UserRole>('all');
  const [link, setLink] = useState('');
  const broadcasts = useQuery({
    queryKey: ['admin-broadcasts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_broadcasts').select('*')
        .order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as Broadcast[];
    },
    enabled: profile?.role === 'platform_admin',
  });
  const publish = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('publish_admin_broadcast', {
        p_title: title.trim(), p_body: body.trim(),
        p_audience_role: audience === 'all' ? null : audience,
        p_link: link.trim() || null,
      });
      if (error) throw error;
      return data as { id: string; recipients_count: number };
    },
    onSuccess: (result) => {
      setTitle(''); setBody(''); setLink(''); setAudience('all');
      void client.invalidateQueries({ queryKey: ['admin-broadcasts'] });
      void client.invalidateQueries({ queryKey: ['admin-activity-logs'] });
      void client.invalidateQueries({ queryKey: ['admin-platform-analytics'] });
      toast({ title: 'Announcement sent', description: `Delivered to ${result?.recipients_count ?? 0} active accounts.`, tone: 'success' });
    },
    onError: (error) => toast({ title: 'Announcement was not sent', description: errorMessage(error), tone: 'error' }),
  });
  const items = broadcasts.data ?? [];

  return <section className="admin-workspace-page admin-console-page">
    <PageHero eyebrow="COMMUNICATION" title="System-wide announcements" description="Publish official platform updates to every active SIMS account or target a specific user role." aside={<><strong>{items.length}</strong><span>published announcements</span></>} />
    <div className="admin-console-compose-grid">
      <Card className="admin-console-panel">
        <div className="admin-console-panel__heading"><div className="admin-console-icon"><Megaphone /></div><div><h2>Compose announcement</h2><p>Publishing sends an in-app notification to matching active accounts.</p></div></div>
        <form className="admin-console-form" onSubmit={(event) => { event.preventDefault(); publish.mutate(); }}>
          <label>Announcement title <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="e.g. Scheduled platform maintenance" required /></label>
          <label>Message <textarea className="admin-console-textarea" value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} rows={5} placeholder="Write a clear, useful update for SIMS users…" required /></label>
          <div className="admin-console-form__row">
            <label>Audience <select className="admin-console-select" value={audience} onChange={(event) => setAudience(event.target.value as 'all' | UserRole)}>
              <option value="all">All active users</option>{ROLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label>Optional destination link <Input value={link} onChange={(event) => setLink(event.target.value)} placeholder="/dashboard or https://…" /></label>
          </div>
          <div className="admin-console-form__footer"><span>{title.length}/160 title · {body.length}/5000 message</span><Button type="submit" disabled={!title.trim() || !body.trim() || publish.isPending} loading={publish.isPending}><Send size={16} /> Publish announcement</Button></div>
        </form>
      </Card>
      <Card className="admin-console-note"><div className="admin-console-icon admin-console-icon--sun"><Info /></div><h2>Before you publish</h2><ul><li>Keep the title short and specific.</li><li>Use role targeting when the update only affects one group.</li><li>Announcements are delivered to active accounts and retained in the broadcast history.</li><li>Published announcements cannot be edited from this workspace.</li></ul></Card>
    </div>
    <div className="admin-console-section-heading"><div><h2>Announcement history</h2><p>Most recent platform-wide messages.</p></div><Button size="sm" variant="secondary" onClick={() => void broadcasts.refetch()}><RefreshCw size={15} /> Refresh</Button></div>
    <QueryState loading={broadcasts.isLoading} error={broadcasts.error} retry={() => void broadcasts.refetch()}>
      {items.length === 0 ? <EmptyState icon={<Megaphone />} title="No announcements yet" description="Published messages will appear here with their audience and delivery count." /> :
        <div className="admin-console-list">{items.map((item) => <Card key={item.id} className="admin-console-record">
          <div className="admin-console-record__top"><div><span className="admin-console-kicker">PUBLISHED {dateLabel(item.created_at)}</span><h3>{item.title}</h3></div><span className="admin-console-pill">{item.audience_role ? ROLE_LABELS[item.audience_role] : 'All active users'}</span></div>
          <p className="admin-console-record__message">{item.body}</p>
          <div className="admin-console-record__meta"><span><Users size={14} /> {item.recipients_count} recipients</span>{item.link ? <span>Destination: {item.link}</span> : null}<span>Created by {shortId(item.created_by)}</span></div>
        </Card>)}</div>}
    </QueryState>
  </section>;
}

export function ActivityLogs() {
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [entity, setEntity] = useState('all');
  const logs = useQuery({
    queryKey: ['admin-activity-logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('audit_logs')
        .select('id,actor_id,entity,entity_id,action,metadata,created_at')
        .order('created_at', { ascending: false }).limit(250);
      if (error) throw error;
      const records = (data ?? []) as AuditLog[];
      const actorIds = [...new Set(records.map((row) => row.actor_id).filter((id): id is string => Boolean(id)))];
      if (!actorIds.length) return records;
      const { data: actors } = await supabase.from('profiles').select('id,full_name,email').in('id', actorIds);
      const actorMap = new Map((actors ?? []).map((actor) => [actor.id, actor]));
      return records.map((row) => ({ ...row, actor_name: actorMap.get(row.actor_id ?? '')?.full_name ?? null, actor_email: actorMap.get(row.actor_id ?? '')?.email ?? null }));
    },
    enabled: profile?.role === 'platform_admin',
  });
  const rows = logs.data ?? [];
  const entities = useMemo(() => [...new Set(rows.map((row) => row.entity))].sort(), [rows]);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => (entity === 'all' || row.entity === entity) &&
      (!term || [row.action, row.entity, row.entity_id ?? '', shortId(row.actor_id), JSON.stringify(row.metadata ?? {})].join(' ').toLowerCase().includes(term)));
  }, [rows, search, entity]);
  const exportRows = () => downloadCsv('sims-activity-logs.csv', toCsv(
    ['Timestamp', 'Actor', 'Actor email', 'Action', 'Entity', 'Entity ID', 'Metadata'],
    filtered.map((row) => [dateLabel(row.created_at), row.actor_name ?? row.actor_id ?? 'System', row.actor_email ?? '', row.action, row.entity, row.entity_id ?? '', JSON.stringify(row.metadata ?? {})]),
  ));
  const today = rows.filter((row) => new Date(row.created_at).toDateString() === new Date().toDateString()).length;

  return <section className="admin-workspace-page admin-console-page">
    <PageHero eyebrow="MONITORING" title="Activity logs" description="Review the administrative audit trail for important changes across SIMS. Records are read-only and retained by the platform." aside={<><strong>{rows.length}</strong><span>recent audit events</span></>} />
    <div className="admin-console-stat-grid">
      <StatCard label="Events loaded" value={rows.length} hint="Latest 250 records" icon={<Activity />} />
      <StatCard label="Events today" value={today} hint="Based on your device's local date" icon={<Clock3 />} />
      <StatCard label="Entity types" value={entities.length} hint="Distinct audited areas" icon={<ShieldCheck />} />
    </div>
    <Card className="admin-console-panel">
      <div className="admin-console-toolbar">
        <div className="admin-console-search"><Search size={17} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search actions, entities, IDs or metadata…" aria-label="Search activity logs" /></div>
        <select className="admin-console-select" value={entity} onChange={(event) => setEntity(event.target.value)} aria-label="Filter by entity"><option value="all">All entities</option>{entities.map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select>
        <Button size="sm" variant="secondary" onClick={exportRows} disabled={!filtered.length}><Download size={15} /> Export CSV</Button>
        <Button size="sm" variant="secondary" onClick={() => void logs.refetch()}><RefreshCw size={15} /> Refresh</Button>
      </div>
      <QueryState loading={logs.isLoading} error={logs.error} retry={() => void logs.refetch()}>
        {filtered.length === 0 ? <EmptyState icon={<Activity />} title="No matching activity" description={rows.length ? "Change the search or entity filter to see more events." : "Audited platform actions will appear here."} /> :
          <div className="admin-console-table-wrap"><table className="admin-console-table"><thead><tr><th>Event</th><th>Actor</th><th>Entity</th><th>Record</th><th>When</th></tr></thead><tbody>
            {filtered.map((row) => <tr key={row.id}><td><strong>{row.action.replaceAll('_', ' ')}</strong><small>{row.metadata && Object.keys(row.metadata).length ? JSON.stringify(row.metadata) : 'No additional metadata'}</small></td><td><strong>{row.actor_name ?? 'System / unavailable'}</strong><small>{row.actor_email ?? shortId(row.actor_id)}</small></td><td>{row.entity.replaceAll('_', ' ')}</td><td><code>{row.entity_id ? shortId(row.entity_id) : '—'}</code></td><td>{dateLabel(row.created_at)}</td></tr>)}
          </tbody></table></div>}
      </QueryState>
    </Card>
    <p className="admin-console-footnote">This view shows the latest 250 audit records available to the signed-in platform administrator. It does not expose authentication secrets or raw session tokens.</p>
  </section>;
}

export function SystemAlerts() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const client = useQueryClient();
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<'info' | 'warning' | 'critical'>('warning');
  const [filter, setFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const alerts = useQuery({
    queryKey: ['admin-system-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_alerts').select('*')
        .order('created_at', { ascending: false }).limit(150);
      if (error) throw error;
      return (data ?? []) as SystemAlert[];
    },
    enabled: profile?.role === 'platform_admin',
  });
  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('create_system_alert', {
        p_title: title.trim(), p_message: message.trim(), p_severity: severity, p_source: 'admin',
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      setTitle(''); setMessage(''); setShowComposer(false);
      void client.invalidateQueries({ queryKey: ['admin-system-alerts'] });
      void client.invalidateQueries({ queryKey: ['admin-activity-logs'] });
      toast({ title: 'System alert created', tone: 'success' });
    },
    onError: (error) => toast({ title: 'Could not create alert', description: errorMessage(error), tone: 'error' }),
  });
  const resolve = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('resolve_system_alert', { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-system-alerts'] });
      void client.invalidateQueries({ queryKey: ['admin-activity-logs'] });
      toast({ title: 'Alert marked as resolved', tone: 'success' });
    },
    onError: (error) => toast({ title: 'Could not resolve alert', description: errorMessage(error), tone: 'error' }),
  });
  const items = alerts.data ?? [];
  const openCount = items.filter((item) => !item.resolved_at).length;
  const criticalCount = items.filter((item) => !item.resolved_at && item.severity === 'critical').length;
  const visible = items.filter((item) => filter === 'all' || (filter === 'open' ? !item.resolved_at : Boolean(item.resolved_at)));

  return <section className="admin-workspace-page admin-console-page">
    <PageHero eyebrow="MONITORING" title="Internal system alerts" description="Track operational issues and record their resolution. These alerts are for platform administrators, not end-user announcements." aside={<><strong>{openCount}</strong><span>unresolved alerts</span></>} />
    <div className="admin-console-stat-grid">
      <StatCard label="Unresolved" value={openCount} hint="Require administrator attention" icon={<BellRing />} />
      <StatCard label="Critical" value={criticalCount} hint="Open high-priority alerts" icon={<AlertTriangle />} />
      <StatCard label="Resolved" value={items.filter((item) => item.resolved_at).length} hint="Closed alert records" icon={<CheckCircle2 />} />
    </div>
    <div className="admin-console-section-heading"><div><h2>Alert register</h2><p>Record and track internal operational alerts.</p></div><Button onClick={() => setShowComposer((value) => !value)}><BellRing size={16} /> {showComposer ? 'Close form' : 'Create alert'}</Button></div>
    {showComposer ? <Card className="admin-console-panel"><form className="admin-console-form" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
      <label>Alert title <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} placeholder="Short description of the issue" required /></label>
      <label>Details <textarea className="admin-console-textarea" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} rows={4} placeholder="Describe the issue, impact and any action required…" required /></label>
      <label>Severity <select className="admin-console-select" value={severity} onChange={(event) => setSeverity(event.target.value as typeof severity)}><option value="info">Information</option><option value="warning">Warning</option><option value="critical">Critical</option></select></label>
      <div className="admin-console-form__footer"><span>{title.length}/180 title · {message.length}/5000 details</span><Button type="submit" disabled={!title.trim() || !message.trim() || create.isPending} loading={create.isPending}><Send size={15} /> Create internal alert</Button></div>
    </form></Card> : null}
    <div className="admin-console-filter-tabs" role="group" aria-label="Alert status filter">
      {(['open', 'resolved', 'all'] as const).map((value) => <button type="button" key={value} className={filter === value ? 'is-active' : ''} onClick={() => setFilter(value)}>{value === 'open' ? 'Unresolved' : value[0].toUpperCase() + value.slice(1)}</button>)}
    </div>
    <QueryState loading={alerts.isLoading} error={alerts.error} retry={() => void alerts.refetch()}>
      {visible.length === 0 ? <EmptyState icon={<BellRing />} title={filter === 'open' ? 'No unresolved alerts' : 'No alerts in this view'} description="New internal alerts will be listed here." /> :
        <div className="admin-console-list">{visible.map((item) => <Card key={item.id} className={`admin-console-record admin-console-alert admin-console-alert--${item.severity}`}>
          <div className="admin-console-record__top"><div><span className={`admin-console-severity admin-console-severity--${item.severity}`}>{item.severity}</span><h3>{item.title}</h3></div>{item.resolved_at ? <span className="admin-console-pill admin-console-pill--resolved">Resolved</span> : <span className="admin-console-pill">Open</span>}</div>
          <p className="admin-console-record__message">{item.message}</p>
          <div className="admin-console-record__meta"><span>Source: {item.source}</span><span>Created {dateLabel(item.created_at)}</span>{item.resolved_at ? <span>Resolved {dateLabel(item.resolved_at)}</span> : <Button size="sm" variant="secondary" onClick={() => resolve.mutate(item.id)} loading={resolve.isPending}><CheckCircle2 size={14} /> Mark resolved</Button>}</div>
        </Card>)}</div>}
    </QueryState>
  </section>;
}

export function Analytics() {
  const { profile } = useAuth();
  const analytics = useQuery({
    queryKey: ['admin-platform-analytics'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_platform_analytics');
      if (error) throw error;
      return data as unknown as PlatformAnalytics;
    },
    enabled: profile?.role === 'platform_admin',
  });
  const data = analytics.data;
  const roleRows = data ? [
    { label: 'Students', value: data.students, icon: <GraduationCap /> },
    { label: 'University staff', value: data.university_staff, icon: <Building2 /> },
    { label: 'Company staff', value: data.company_staff, icon: <BriefcaseBusiness /> },
    { label: 'Platform administrators', value: data.platform_admins, icon: <ShieldCheck /> },
  ] : [];
  const percent = (value: number, total: number) => total > 0 ? Math.round((value / total) * 100) : 0;

  return <section className="admin-workspace-page admin-console-page">
    <PageHero eyebrow="PLATFORM INSIGHTS" title="Platform analytics" description="A current operational snapshot of SIMS accounts, organisations and internship activity, calculated by the database." aside={<><strong>{data?.users_total ?? '—'}</strong><span>registered users</span></>} />
    <QueryState loading={analytics.isLoading} error={analytics.error} retry={() => void analytics.refetch()}>
      {data ? <>
        <div className="admin-console-stat-grid admin-console-stat-grid--4">
          <StatCard label="Total users" value={data.users_total} hint="All non-archived accounts" icon={<Users />} />
          <StatCard label="Active users" value={data.active_users} hint={`${percent(data.active_users, data.users_total)}% of registered users`} icon={<CheckCircle2 />} />
          <StatCard label="Pending access" value={data.pending_users} hint="Awaiting approval" icon={<Clock3 />} />
          <StatCard label="Organisations" value={data.universities + data.companies} hint={`${data.universities} universities · ${data.companies} companies`} icon={<Building2 />} />
        </div>
        <div className="admin-console-analytics-grid">
          <Card className="admin-console-panel"><div className="admin-console-section-heading"><div><h2>Account composition</h2><p>Distribution by platform role.</p></div></div>
            <div className="admin-console-role-list">{roleRows.map((row) => <div className="admin-console-role" key={row.label}><div className="admin-console-role__top"><span>{row.icon}{row.label}</span><strong>{row.value.toLocaleString()}</strong></div><div className="admin-console-track"><span style={{ width: `${data.users_total ? (row.value / data.users_total) * 100 : 0}%` }} /></div></div>)}</div>
            <p className="admin-console-footnote">Counts exclude archived profiles. Role categories are reported separately by the analytics function.</p>
          </Card>
          <Card className="admin-console-panel"><div className="admin-console-section-heading"><div><h2>Account status</h2><p>Active versus pending access.</p></div></div>
            <div className="admin-console-status-summary"><div><strong>{data.active_users.toLocaleString()}</strong><span>Active</span></div><div><strong>{data.pending_users.toLocaleString()}</strong><span>Pending</span></div></div>
            <div className="admin-console-track admin-console-track--stacked"><span style={{ width: `${percent(data.active_users, data.users_total)}%` }} /><i style={{ width: `${percent(data.pending_users, data.users_total)}%` }} /></div>
            <div className="admin-console-legend"><span><b /> Active</span><span><b /> Pending</span></div>
          </Card>
        </div>
        <div className="admin-console-section-heading"><div><h2>Platform activity</h2><p>Current records across the internship lifecycle.</p></div></div>
        <div className="admin-console-stat-grid admin-console-stat-grid--4">
          <StatCard label="Job postings" value={data.job_postings} hint="All posting statuses" icon={<BriefcaseBusiness />} />
          <StatCard label="Applications" value={data.applications} hint="Submitted application records" icon={<Activity />} />
          <StatCard label="Placements" value={data.placements} hint="All placement records" icon={<GraduationCap />} />
          <StatCard label="Announcements" value={data.broadcasts} hint="Published broadcasts" icon={<Megaphone />} />
        </div>
      </> : null}
    </QueryState>
    <p className="admin-console-footnote">Analytics are live database totals, not estimates. This overview currently reports counts rather than time-series trends; it does not fabricate growth percentages or historical charts.</p>
  </section>;
}

export function AdminConsole() {
  return <section className="admin-workspace-page admin-console-page">
    <PageHero eyebrow="ACCESS GOVERNANCE" title="Admin management" description="Manage the small group of general administrators with platform-wide access. Review administrator slots and control privileged access." />
    <GeneralAdmins />
  </section>;
}
