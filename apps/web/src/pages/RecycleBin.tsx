import { useMemo, useState } from 'react';
import { Archive, Building2, GraduationCap, RefreshCw, Search, ShieldAlert, UserRound, Undo2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDeletedEntities, useRestoreDeletedEntity, type DeletedEntity } from '@/hooks/useAdminConsole';
import { Alert, Badge, Button, Card, EmptyState, Input, Modal, Spinner, StatCard, Table, Td, Th, useToast } from '@/components/ui';
import { errorMessage } from '@/lib/utils';

type ArchiveFilter = 'all' | DeletedEntity['entity_type'];
const entityLabel: Record<DeletedEntity['entity_type'], string> = { user: 'User account', university: 'University', company: 'Company' };
const entityIcon = (kind: DeletedEntity['entity_type']) => kind === 'user' ? <UserRound size={17}/> : kind === 'university' ? <GraduationCap size={17}/> : <Building2 size={17}/>;
const dateTime = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export function RecycleBin() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const archived = useDeletedEntities();
  const restore = useRestoreDeletedEntity();
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [search, setSearch] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<DeletedEntity | null>(null);
  const records = archived.data ?? [];
  const counts = { all: records.length, user: records.filter(row => row.entity_type === 'user').length, university: records.filter(row => row.entity_type === 'university').length, company: records.filter(row => row.entity_type === 'company').length };
  const visible = useMemo(() => records.filter(row => (filter === 'all' || row.entity_type === filter) && (!search.trim() || row.display_name.toLowerCase().includes(search.trim().toLowerCase()))), [records, filter, search]);

  if (profile?.role !== 'platform_admin') return <EmptyState icon={<ShieldAlert/>} title="Administrators only" description="The Recycle Bin is available to platform administrators."/>;
  const confirmRestore = async () => {
    if (!restoreTarget) return;
    try {
      await restore.mutateAsync({ id: restoreTarget.entity_id, kind: restoreTarget.entity_type });
      toast({ title: 'Record restored', description: restoreTarget.display_name + ' is available in the platform directory again.', tone: 'success' });
      setRestoreTarget(null);
    } catch (caught) {
      toast({ title: 'Could not restore record', description: errorMessage(caught), tone: 'error' });
    }
  };

  return <section className="recycle-v2 admin-recycle-page">
    <section className="page-hero admin-workspace-hero"><div><span className="page-hero__eyebrow">PLATFORM GOVERNANCE</span><h1>Recycle bin</h1><p>Review archived user accounts and organisations. Restore a record to return it to its directory.</p></div><span className="admin-workspace-hero__icon"><Archive size={23}/></span></section>
    <section className="admin-workspace-metrics admin-workspace-metrics--compact"><StatCard label="Archived records" value={archived.isLoading ? '—' : counts.all} icon={<Archive/>}/><StatCard label="User accounts" value={archived.isLoading ? '—' : counts.user} icon={<UserRound/>}/><StatCard label="Universities" value={archived.isLoading ? '—' : counts.university} icon={<GraduationCap/>}/><StatCard label="Companies" value={archived.isLoading ? '—' : counts.company} icon={<Building2/>}/></section>
    <Card className="admin-workspace-table-card">
      <div className="admin-workspace-table-toolbar"><div className="admin-recycle-search"><Search size={16}/><Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search archived records" aria-label="Search archived records"/></div><Button size="sm" variant="secondary" onClick={() => void archived.refetch()} loading={archived.isFetching}><RefreshCw size={14}/> Refresh</Button></div>
      <div className="admin-recycle-tabs">{(['all','user','university','company'] as ArchiveFilter[]).map(key => <button type="button" key={key} className={filter === key ? 'is-active' : ''} onClick={() => setFilter(key)}>{key === 'all' ? 'All records' : entityLabel[key]}<span>{counts[key]}</span></button>)}</div>
      {archived.isLoading ? <div className="admin-workspace-loading"><Spinner/></div> : archived.isError ? <Alert tone="danger" title="Archived records could not be loaded">{errorMessage(archived.error)} <Button size="sm" variant="secondary" onClick={() => void archived.refetch()}>Retry</Button></Alert> : !visible.length ? <EmptyState icon={<Archive/>} title={records.length ? 'No matching archived records' : 'The recycle bin is empty'} description={records.length ? 'Change the filter or search term to see other archived records.' : 'When an administrator archives a user, university or company, it will appear here.'}/> : <>
        <div className="admin-recycle-desktop"><Table><thead><tr><Th>Record</Th><Th>Type</Th><Th>Archived on</Th><Th>Archived by</Th><Th>Action</Th></tr></thead><tbody>{visible.map(row => <tr key={row.id}><Td><div className="admin-recycle-record"><span>{entityIcon(row.entity_type)}</span><strong>{row.display_name}</strong></div></Td><Td><Badge tone={row.entity_type === 'user' ? 'blue' : 'violet'}>{entityLabel[row.entity_type]}</Badge></Td><Td>{dateTime(row.deleted_at)}</Td><Td><code>{row.deleted_by ? row.deleted_by.slice(0,8) + '…' : 'System'}</code></Td><Td><Button size="sm" variant="secondary" onClick={() => setRestoreTarget(row)}><Undo2 size={14}/> Restore</Button></Td></tr>)}</tbody></Table></div>
        <div className="admin-recycle-mobile">{visible.map(row => <article key={row.id}><div className="admin-recycle-record"><span>{entityIcon(row.entity_type)}</span><div><strong>{row.display_name}</strong><small>{entityLabel[row.entity_type]} · {dateTime(row.deleted_at)}</small></div></div><Button size="sm" variant="secondary" onClick={() => setRestoreTarget(row)}><Undo2 size={14}/> Restore</Button></article>)}</div>
      </>}
      <div className="admin-workspace-table-foot">Restoring returns the archived record to its original directory. This screen does not permanently delete records.</div>
    </Card>
    <div className="admin-recycle-notice"><ShieldAlert size={17}/><p><strong>Recovery note:</strong> Restoring a user or organisation does not automatically reactivate a suspended account. Review its status in the relevant directory after restoration.</p></div>
    <Modal open={Boolean(restoreTarget)} onClose={() => setRestoreTarget(null)} title="Restore archived record" description={restoreTarget ? 'Restore ' + restoreTarget.display_name + ' to the active SIMS directory?' : undefined} footer={<><Button variant="secondary" onClick={() => setRestoreTarget(null)}>Cancel</Button><Button onClick={() => void confirmRestore()} loading={restore.isPending}><Undo2 size={15}/> Restore record</Button></>}>
      {restoreTarget ? <div className="admin-recycle-confirm"><span>{entityIcon(restoreTarget.entity_type)}</span><div><strong>{restoreTarget.display_name}</strong><p>{entityLabel[restoreTarget.entity_type]} · archived {dateTime(restoreTarget.deleted_at)}</p></div></div> : null}
    </Modal>
  </section>;
}
