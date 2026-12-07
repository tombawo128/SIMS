import { useMemo, useState } from 'react';
import { Archive, Building2, GraduationCap, RotateCcw, Search, ShieldAlert, Users } from 'lucide-react';
import { formatDateTime } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import { useDeletedEntities, useRestoreDeletedEntity, type DeletedEntity } from '@/hooks/useAdminConsole';
import { errorMessage } from '@/lib/utils';
import { Alert, Button, Card, EmptyState, Input, Spinner, StatCard, useToast } from '@/components/ui';

type EntityFilter = 'all' | DeletedEntity['entity_type'];

const ENTITY_LABEL: Record<DeletedEntity['entity_type'], string> = {
  user: 'User account', university: 'University', company: 'Company',
};

export function RecycleBin() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const deleted = useDeletedEntities(profile?.role === 'platform_admin');
  const restore = useRestoreDeletedEntity();
  const [filter, setFilter] = useState<EntityFilter>('all');
  const [search, setSearch] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<DeletedEntity | null>(null);

  const items = deleted.data ?? [];
  const counts = useMemo(() => ({
    users: items.filter((item) => item.entity_type === 'user').length,
    universities: items.filter((item) => item.entity_type === 'university').length,
    companies: items.filter((item) => item.entity_type === 'company').length,
  }), [items]);
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => (filter === 'all' || item.entity_type === filter) &&
      (!term || [item.display_name, item.entity_type, item.entity_id].join(' ').toLowerCase().includes(term)));
  }, [items, filter, search]);

  if (profile?.role !== 'platform_admin') {
    return <EmptyState icon={<ShieldAlert />} title="Administrators only" description="The Recycle Bin is available to platform administrators." />;
  }

  const confirmRestore = async () => {
    if (!restoreTarget) return;
    const target = restoreTarget;
    try {
      await restore.mutateAsync({ id: target.id, kind: target.entity_type });
      toast({ title: 'Record restored', description: `${target.display_name} is back in the active platform records.`, tone: 'success' });
      setRestoreTarget(null);
    } catch (error) {
      toast({ title: 'Could not restore record', description: errorMessage(error), tone: 'error' });
    }
  };

  return <section className="admin-workspace-page admin-recycle-page recycle-v2">
    <section className="admin-workspace-hero admin-console-hero">
      <div><span className="page-hero__eyebrow">RECORD RETENTION</span><h1>Recycle Bin</h1><p>Review archived users and organisations. Restore a record to return it to the active SIMS workspace.</p></div>
      <div className="admin-console-hero__aside"><strong>{items.length}</strong><span>archived records</span><small>Only records not yet restored</small></div>
    </section>

    <div className="admin-console-stat-grid">
      <StatCard label="User accounts" value={counts.users} hint="Archived profiles" icon={<Users />} />
      <StatCard label="Universities" value={counts.universities} hint="Archived university workspaces" icon={<GraduationCap />} />
      <StatCard label="Companies" value={counts.companies} hint="Archived company workspaces" icon={<Building2 />} />
    </div>

    {restoreTarget ? <Card className="admin-console-restore-confirm">
      <div><strong>Restore {restoreTarget.display_name}?</strong><p>This record will be returned to the active platform. Related data is preserved by the archive process.</p></div>
      <div><Button size="sm" variant="secondary" onClick={() => setRestoreTarget(null)} disabled={restore.isPending}>Cancel</Button><Button size="sm" onClick={() => void confirmRestore()} loading={restore.isPending}><RotateCcw size={15} /> Confirm restore</Button></div>
    </Card> : null}

    <Card className="admin-console-panel admin-console-recycle-panel">
      <div className="admin-console-toolbar">
        <div className="admin-console-search"><Search size={17} /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search archived records…" aria-label="Search archived records" /></div>
        <select className="admin-console-select" value={filter} onChange={(event) => setFilter(event.target.value as EntityFilter)} aria-label="Filter archived records">
          <option value="all">All record types</option><option value="user">User accounts</option><option value="university">Universities</option><option value="company">Companies</option>
        </select>
        <Button size="sm" variant="secondary" onClick={() => void deleted.refetch()}><Archive size={15} /> Refresh</Button>
      </div>
      {deleted.isLoading ? <div className="admin-console-loading"><Spinner /></div> : deleted.isError ? <Alert tone="danger" title="Could not load the Recycle Bin">{errorMessage(deleted.error)} <Button size="sm" variant="secondary" onClick={() => void deleted.refetch()}>Try again</Button></Alert> : visible.length === 0 ? <EmptyState icon={<Archive />} title={items.length ? 'No matching archived records' : 'The Recycle Bin is empty'} description={items.length ? 'Change the search term or record type filter.' : 'When platform records are archived, they will appear here.'} /> :
        <div className="admin-console-table-wrap"><table className="admin-console-table"><thead><tr><th>Record</th><th>Type</th><th>Archived on</th><th>Archived by</th><th>Action</th></tr></thead><tbody>
          {visible.map((item) => <tr key={item.id}><td><strong>{item.display_name}</strong><small>{item.entity_id}</small></td><td>{ENTITY_LABEL[item.entity_type]}</td><td>{formatDateTime(item.deleted_at)}</td><td><code>{item.deleted_by ? item.deleted_by.slice(0, 8) : 'System'}</code></td><td><Button size="sm" variant="secondary" onClick={() => setRestoreTarget(item)} disabled={restore.isPending}><RotateCcw size={14} /> Restore</Button></td></tr>)}
        </tbody></table></div>}
    </Card>
    <p className="admin-console-footnote">Restoration is performed through the existing privileged manage-users workflow. Permanent deletion is intentionally not exposed here.</p>
  </section>;
}
