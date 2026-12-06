import { useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, AlertTriangle, BellRing, Building2, CheckCircle2, CircleAlert, Megaphone, RefreshCw, ShieldCheck, Users, XCircle } from 'lucide-react';
import { ROLE_LABELS, type UserRole } from '@sims/shared';
import { GeneralAdmins } from '@/components/GeneralAdmins';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, Field, Input, Modal, Select, Spinner, StatCard, Table, Td, Th, useToast } from '@/components/ui';
import { supabase } from '@/lib/supabase';

type AuditRow = { id: string; actor_id: string | null; entity: string; action: string; created_at: string; metadata?: Record<string, unknown> | null };
type BroadcastRow = { id: string; title: string; body: string; audience_role: UserRole | null; recipients_count: number; created_at: string; created_by: string; link: string | null };
type AlertRow = { id: string; title: string; message: string; severity: 'info' | 'warning' | 'critical'; source: string; resolved_at: string | null; created_at: string };
type AnalyticsData = { users_total: number; students: number; university_staff: number; company_staff: number; platform_admins: number; pending_users: number; active_users: number; universities: number; companies: number; applications: number; placements: number; job_postings: number; broadcasts: number };
const dateTime = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const errorText = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';
function AdminHeader({ eyebrow = 'PLATFORM ADMINISTRATION', title, description, icon }: { eyebrow?: string; title: string; description: string; icon: ReactNode }) {
  return <section className="page-hero admin-workspace-hero"><div><span className="page-hero__eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><span className="admin-workspace-hero__icon">{icon}</span></section>;
}

export function Broadcasts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState('all');
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const broadcasts = useQuery({
    queryKey: ['admin-broadcasts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_broadcasts').select('id,title,body,audience_role,recipients_count,created_at,created_by,link').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as BroadcastRow[];
    },
  });
  const publish = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('publish_admin_broadcast', { p_title: title.trim(), p_body: body.trim(), p_audience_role: audience === 'all' ? null : audience as UserRole, p_link: link.trim() || null });
      if (error) throw error;
      return data as { id: string; recipients_count: number };
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-broadcasts'] });
      toast({ title: 'Announcement published', description: 'The announcement was delivered to ' + result.recipients_count + ' eligible accounts.', tone: 'success' });
      setOpen(false); setTitle(''); setBody(''); setLink(''); setAudience('all'); setError('');
    },
    onError: (caught) => setError(errorText(caught)),
  });
  return <div className="admin-workspace-page">
    <AdminHeader title="Platform announcements" description="Publish important updates to active SIMS accounts and review previously sent announcements." icon={<Megaphone size={23}/>}/>
    <section className="admin-workspace-toolbar"><div><strong>Announcement history</strong><span>Latest 50 published messages</span></div><Button onClick={() => { setError(''); setOpen(true); }}><Megaphone size={15}/> New announcement</Button></section>
    {broadcasts.isLoading ? <div className="admin-workspace-loading"><Spinner/></div> : broadcasts.isError ? <Alert tone="danger" title="Announcements could not be loaded">{errorText(broadcasts.error)} <Button size="sm" variant="secondary" onClick={() => void broadcasts.refetch()}>Retry</Button></Alert> : !broadcasts.data?.length ? <Card><EmptyState icon={<Megaphone/>} title="No announcements yet" description="Published platform-wide or role-specific announcements will appear here."/></Card> : <div className="admin-broadcast-list">{broadcasts.data.map(item => <Card key={item.id} className="admin-broadcast-card"><div className="admin-broadcast-card__top"><div><span className="admin-workspace-kicker">{dateTime(item.created_at)}</span><h2>{item.title}</h2></div><Badge tone="emerald">Published</Badge></div><p>{item.body}</p><div className="admin-broadcast-card__meta"><span><Users size={14}/>{item.recipients_count.toLocaleString()} recipients</span><span>{item.audience_role ? ROLE_LABELS[item.audience_role] : 'All active users'}</span>{item.link ? <a href={item.link} target="_blank" rel="noreferrer">Included link</a> : null}</div></Card>)}</div>}
    <Modal open={open} onClose={() => setOpen(false)} title="Create platform announcement" description="Publishing sends an in-app notification to eligible active users. This action cannot be recalled." footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => publish.mutate()} loading={publish.isPending} disabled={!title.trim() || !body.trim()}>Publish announcement</Button></>}>
      <div className="admin-workspace-form">{error ? <Alert tone="danger">{error}</Alert> : null}<Field label="Announcement title"><Input value={title} onChange={event => setTitle(event.target.value)} maxLength={160} placeholder="e.g. Scheduled platform maintenance"/></Field><Field label="Message"><textarea className="admin-workspace-textarea" value={body} onChange={event => setBody(event.target.value)} maxLength={5000} rows={5} placeholder="Write the update for SIMS users…"/></Field><Field label="Audience"><Select value={audience} onChange={event => setAudience(event.target.value)}><option value="all">All active users</option>{Object.entries(ROLE_LABELS).filter(([role]) => role !== 'platform_admin').map(([role,label]) => <option key={role} value={role}>{label}</option>)}</Select></Field><Field label="Optional destination link"><Input value={link} onChange={event => setLink(event.target.value)} placeholder="https://…"/></Field><span className="admin-workspace-help">{title.length}/160 title characters · {body.length}/5000 message characters</span></div>
    </Modal>
  </div>;
}

export function ActivityLogs() {
  const [search, setSearch] = useState('');
  const [entity, setEntity] = useState('all');
  const logs = useQuery({
    queryKey: ['admin-activity-logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('audit_logs').select('id,actor_id,entity,action,created_at,metadata').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as AuditRow[];
    },
  });
  const entities = useMemo(() => [...new Set((logs.data ?? []).map(row => row.entity))].sort(), [logs.data]);
  const filtered = useMemo(() => (logs.data ?? []).filter(row => (entity === 'all' || row.entity === entity) && (!search.trim() || [row.action,row.entity,row.actor_id ?? ''].join(' ').toLowerCase().includes(search.trim().toLowerCase()))), [logs.data, entity, search]);
  return <div className="admin-workspace-page">
    <AdminHeader title="Activity logs" description="Review the application audit trail to understand administrative actions and important platform changes." icon={<Activity size={23}/>}/>
    <section className="admin-workspace-metrics admin-workspace-metrics--compact"><StatCard label="Events loaded" value={logs.isLoading ? '—' : logs.data?.length ?? 0} icon={<Activity/>}/><StatCard label="Distinct areas" value={logs.isLoading ? '—' : entities.length} icon={<Building2/>}/><StatCard label="Filtered events" value={filtered.length} icon={<CheckCircle2/>}/></section>
    <Card className="admin-workspace-table-card"><div className="admin-workspace-table-toolbar"><Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search action, area or actor" aria-label="Search activity logs"/><Select value={entity} onChange={event => setEntity(event.target.value)} aria-label="Filter audit area"><option value="all">All areas</option>{entities.map(value => <option key={value} value={value}>{value}</option>)}</Select><Button size="sm" variant="secondary" onClick={() => void logs.refetch()} loading={logs.isFetching}><RefreshCw size={14}/> Refresh</Button></div>
      {logs.isLoading ? <div className="admin-workspace-loading"><Spinner/></div> : logs.isError ? <Alert tone="danger" title="Activity log unavailable">{errorText(logs.error)}</Alert> : !filtered.length ? <EmptyState icon={<Activity/>} title="No matching activity" description="Try a different search or filter. New recorded events will appear here."/> : <Table><thead><tr><Th>Action</Th><Th>Area</Th><Th>Actor</Th><Th>Date and time</Th></tr></thead><tbody>{filtered.map(row => <tr key={row.id}><Td><span className="admin-log-action">{row.action.replaceAll('_',' ')}</span></Td><Td>{row.entity.replaceAll('_',' ')}</Td><Td><code>{row.actor_id ? row.actor_id.slice(0,8) + '…' : 'System'}</code></Td><Td>{dateTime(row.created_at)}</Td></tr>)}</tbody></Table>}
      <div className="admin-workspace-table-foot">Showing up to 200 most recent events from the audit log.</div>
    </Card>
  </div>;
}

export function SystemAlerts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<'info'|'warning'|'critical'>('info');
  const [showResolved, setShowResolved] = useState(false);
  const [error, setError] = useState('');
  const alerts = useQuery({
    queryKey: ['admin-system-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_alerts').select('id,title,message,severity,source,resolved_at,created_at').order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as AlertRow[];
    },
  });
  const create = useMutation({ mutationFn: async () => { const { data, error } = await supabase.rpc('create_system_alert', { p_title: title.trim(), p_message: message.trim(), p_severity: severity, p_source: 'admin' }); if (error) throw error; return data; }, onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['admin-system-alerts'] }); toast({ title: 'Internal alert created', tone: 'success' }); setOpen(false); setTitle(''); setMessage(''); setSeverity('info'); setError(''); }, onError: caught => setError(errorText(caught)) });
  const resolve = useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.rpc('resolve_system_alert', { p_id: id }); if (error) throw error; }, onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ['admin-system-alerts'] }); toast({ title: 'Alert marked as resolved', tone: 'success' }); }, onError: caught => toast({ title: 'Could not resolve alert', description: errorText(caught), tone: 'error' }) });
  const items = alerts.data ?? [];
  const visible = items.filter(item => showResolved || !item.resolved_at);
  return <div className="admin-workspace-page">
    <AdminHeader title="Internal system alerts" description="Track operational notices for administrators. These alerts are separate from user-facing platform announcements." icon={<BellRing size={23}/>}/>
    <section className="admin-workspace-toolbar"><div><strong>Alert register</strong><span>{items.filter(item => !item.resolved_at).length} unresolved · {items.length} loaded</span></div><div className="admin-workspace-toolbar__actions"><Button size="sm" variant="secondary" onClick={() => setShowResolved(value => !value)}>{showResolved ? 'Hide resolved' : 'Show resolved'}</Button><Button onClick={() => { setError(''); setOpen(true); }}><CircleAlert size={15}/> Create alert</Button></div></section>
    {alerts.isLoading ? <div className="admin-workspace-loading"><Spinner/></div> : alerts.isError ? <Alert tone="danger" title="System alerts could not be loaded">{errorText(alerts.error)} <Button size="sm" variant="secondary" onClick={() => void alerts.refetch()}>Retry</Button></Alert> : !visible.length ? <Card><EmptyState icon={<BellRing/>} title={showResolved ? 'No system alerts recorded' : 'No unresolved alerts'} description="New internal alerts will appear here when created by administrators or platform processes."/></Card> : <div className="admin-alert-list">{visible.map(item => <Card key={item.id} className={`admin-alert-card admin-alert-card--${item.severity}`}><div className="admin-alert-card__icon">{item.severity === 'critical' ? <XCircle/> : item.severity === 'warning' ? <AlertTriangle/> : <BellRing/>}</div><div className="admin-alert-card__body"><div className="admin-alert-card__heading"><div><Badge tone={item.severity === 'critical' ? 'rose' : item.severity === 'warning' ? 'amber' : 'blue'}>{item.severity}</Badge><span>{item.source}</span></div><time>{dateTime(item.created_at)}</time></div><h2>{item.title}</h2><p>{item.message}</p>{item.resolved_at ? <span className="admin-alert-resolved"><CheckCircle2 size={14}/> Resolved {dateTime(item.resolved_at)}</span> : <Button size="sm" variant="secondary" onClick={() => resolve.mutate(item.id)} loading={resolve.isPending}>Mark resolved</Button>}</div></Card>)}</div>}
    <Modal open={open} onClose={() => setOpen(false)} title="Create internal system alert" description="This creates an administrator-facing operational alert. It does not send a user notification." footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => create.mutate()} loading={create.isPending} disabled={!title.trim() || !message.trim()}>Create alert</Button></>}>
      <div className="admin-workspace-form">{error ? <Alert tone="danger">{error}</Alert> : null}<Field label="Alert title"><Input value={title} onChange={event => setTitle(event.target.value)} maxLength={180} placeholder="Describe the issue"/></Field><Field label="Details"><textarea className="admin-workspace-textarea" value={message} onChange={event => setMessage(event.target.value)} rows={4} maxLength={5000} placeholder="Add operational context and next steps…"/></Field><Field label="Severity"><Select value={severity} onChange={event => setSeverity(event.target.value as typeof severity)}><option value="info">Informational</option><option value="warning">Warning</option><option value="critical">Critical</option></Select></Field></div>
    </Modal>
  </div>;
}

export function Analytics() {
  const analytics = useQuery({ queryKey: ['admin-platform-analytics'], queryFn: async () => { const { data, error } = await supabase.rpc('get_platform_analytics'); if (error) throw error; return data as AnalyticsData; }, refetchInterval: 60000 });
  const data = analytics.data;
  return <div className="admin-workspace-page">
    <AdminHeader title="Platform analytics" description="A live overview of SIMS adoption, organisation coverage and internship workflow activity." icon={<Activity size={23}/>}/>
    <div className="admin-workspace-toolbar"><div><strong>Platform snapshot</strong><span>Values are returned by the platform analytics function.</span></div><Button size="sm" variant="secondary" onClick={() => void analytics.refetch()} loading={analytics.isFetching}><RefreshCw size={14}/> Refresh data</Button></div>
    {analytics.isLoading ? <div className="admin-workspace-loading"><Spinner/></div> : analytics.isError ? <Alert tone="danger" title="Analytics unavailable">{errorText(analytics.error)}</Alert> : data ? <>
      <section className="admin-workspace-metrics"><StatCard label="Total users" value={data.users_total} hint={`${data.active_users} active accounts`} icon={<Users/>}/><StatCard label="Pending approvals" value={data.pending_users} hint="Awaiting administrator review" icon={<AlertTriangle/>}/><StatCard label="Universities" value={data.universities} icon={<Building2/>}/><StatCard label="Companies" value={data.companies} icon={<Building2/>}/></section>
      <section className="admin-workspace-analytics-grid"><Card><CardHeader title="User composition" description="Current user counts by platform role."/><div className="admin-analytics-roles">{[{label:'Students',value:data.students},{label:'University staff',value:data.university_staff},{label:'Company staff',value:data.company_staff},{label:'Platform administrators',value:data.platform_admins}].map(item => <div className="admin-analytics-role" key={item.label}><div><span>{item.label}</span><strong>{item.value.toLocaleString()}</strong></div><div className="admin-analytics-track"><span style={{width:`${data.users_total ? item.value / data.users_total * 100 : 0}%`}}/></div></div>)}</div></Card><Card><CardHeader title="Internship workflow" description="Records currently held across the core workflow."/><div className="admin-analytics-workflow">{[{label:'Job postings',value:data.job_postings},{label:'Applications',value:data.applications},{label:'Placements',value:data.placements},{label:'Announcements sent',value:data.broadcasts}].map(item => <div key={item.label}><span>{item.label}</span><strong>{item.value.toLocaleString()}</strong></div>)}</div></Card></section>
      <p className="admin-workspace-footnote">Counts represent current records, not growth over time. Trend analysis and date-range comparisons are not available from the current analytics endpoint.</p>
    </> : null}
  </div>;
}

export function AdminConsole() {
  return <div className="admin-workspace-page"><AdminHeader title="Admin management" description="Manage the small group of platform-wide administrators who oversee SIMS." icon={<ShieldCheck size={23}/>}/><GeneralAdmins/></div>;
}
