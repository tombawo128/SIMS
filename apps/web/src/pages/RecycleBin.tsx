import { useMemo, useState } from 'react';
import {
  ArchiveRestore,
  Building2,
  CalendarClock,
  GraduationCap,
  Search,
  UserRound,
} from 'lucide-react';
import { formatDateTime } from '@sims/shared';
import { useAuth } from '@/context/AuthContext';
import {
  useDeletedEntities,
  useRestoreDeletedEntity,
  type DeletedEntity,
} from '@/hooks/useAdminConsole';
import { errorMessage } from '@/lib/utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  Spinner,
  Table,
  Td,
  Th,
  useToast,
} from '@/components/ui';

const ENTITY_LABELS: Record<DeletedEntity['entity_type'], string> = {
  user: 'User account',
  university: 'University',
  company: 'Company',
};

const ENTITY_TONES: Record<DeletedEntity['entity_type'], 'blue' | 'violet' | 'emerald'> = {
  user: 'blue',
  university: 'violet',
  company: 'emerald',
};

function EntityIcon({ kind }: { kind: DeletedEntity['entity_type'] }) {
  if (kind === 'user') return <UserRound aria-hidden="true" />;
  if (kind === 'university') return <GraduationCap aria-hidden="true" />;
  return <Building2 aria-hidden="true" />;
}

export function RecycleBin() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const deletedQuery = useDeletedEntities();
  const restoreEntity = useRestoreDeletedEntity();
  const [search, setSearch] = useState('');
  const [restoreTarget, setRestoreTarget] = useState<DeletedEntity | null>(null);
  const [restoreError, setRestoreError] = useState('');

  const entities = deletedQuery.data ?? [];
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return entities;
    return entities.filter((entity) =>
      `${entity.display_name} ${ENTITY_LABELS[entity.entity_type]}`.toLocaleLowerCase().includes(query),
    );
  }, [entities, search]);

  const counts = useMemo(() => ({
    users: entities.filter((entity) => entity.entity_type === 'user').length,
    universities: entities.filter((entity) => entity.entity_type === 'university').length,
    companies: entities.filter((entity) => entity.entity_type === 'company').length,
  }), [entities]);

  const confirmRestore = async () => {
    if (!restoreTarget) return;
    setRestoreError('');
    try {
      await restoreEntity.mutateAsync({
        id: restoreTarget.id,
        kind: restoreTarget.entity_type,
      });
      toast({
        title: `${ENTITY_LABELS[restoreTarget.entity_type]} restored`,
        description: `${restoreTarget.display_name} is no longer in the Recycle Bin.`,
      });
      setRestoreTarget(null);
    } catch (error) {
      setRestoreError(errorMessage(error));
    }
  };

  if (profile?.role !== 'platform_admin') {
    return (
      <EmptyState
        icon={<ArchiveRestore />}
        title="Administrators only"
        description="The Recycle Bin is available to platform administrators."
      />
    );
  }

  return (
    <section className="recycle-bin-page">
      <header className="recycle-bin-hero">
        <div className="recycle-bin-hero__copy">
          <span className="recycle-bin-eyebrow">PLATFORM ADMINISTRATION</span>
          <h1>Recycle Bin.</h1>
          <p>Review archived accounts and organisations. Restore records when they need to return to SIMS.</p>
        </div>
        <div className="recycle-bin-hero__count">
          <strong>{entities.length}</strong>
          <span>archived records</span>
        </div>
      </header>

      <div className="recycle-bin-stats">
        <Card className="recycle-bin-stat">
          <span className="recycle-bin-stat__icon recycle-bin-stat__icon--user"><UserRound /></span>
          <span className="recycle-bin-stat__label">User accounts</span>
          <strong>{counts.users}</strong>
        </Card>
        <Card className="recycle-bin-stat">
          <span className="recycle-bin-stat__icon recycle-bin-stat__icon--university"><GraduationCap /></span>
          <span className="recycle-bin-stat__label">Universities</span>
          <strong>{counts.universities}</strong>
        </Card>
        <Card className="recycle-bin-stat">
          <span className="recycle-bin-stat__icon recycle-bin-stat__icon--company"><Building2 /></span>
          <span className="recycle-bin-stat__label">Companies</span>
          <strong>{counts.companies}</strong>
        </Card>
      </div>

      <Card className="recycle-bin-panel">
        <div className="recycle-bin-toolbar">
          <div>
            <h2>Archived records</h2>
            <p>Records remain preserved until restored.</p>
          </div>
          <label className="recycle-bin-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search archived records</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search archived records"
            />
          </label>
        </div>

        {deletedQuery.isLoading ? (
          <div className="recycle-bin-state" role="status">
            <Spinner />
            <span>Loading archived records…</span>
          </div>
        ) : deletedQuery.isError ? (
          <div className="recycle-bin-error" role="alert">
            <strong>Could not load the Recycle Bin.</strong>
            <span>{errorMessage(deletedQuery.error)}</span>
            <Button variant="secondary" onClick={() => void deletedQuery.refetch()}>Try again</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="recycle-bin-empty">
            <EmptyState
              icon={<ArchiveRestore />}
              title={entities.length === 0 ? 'The Recycle Bin is empty' : 'No records match'}
              description={entities.length === 0
                ? 'Archived user accounts and organisations will appear here.'
                : 'Try another name or record type.'}
            />
          </div>
        ) : (
          <Table className="recycle-bin-table">
            <thead>
              <tr>
                <Th>Record</Th>
                <Th>Type</Th>
                <Th>Archived</Th>
                <Th className="recycle-bin-actions-heading">Action</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entity) => (
                <tr key={entity.id}>
                  <Td>
                    <span className="recycle-bin-identity">
                      <span className={`recycle-bin-identity__icon recycle-bin-identity__icon--${entity.entity_type}`}>
                        <EntityIcon kind={entity.entity_type} />
                      </span>
                      <span>
                        <strong>{entity.display_name}</strong>
                        <small>{entity.entity_id}</small>
                      </span>
                    </span>
                  </Td>
                  <Td><Badge tone={ENTITY_TONES[entity.entity_type]}>{ENTITY_LABELS[entity.entity_type]}</Badge></Td>
                  <Td>
                    <span className="recycle-bin-date"><CalendarClock aria-hidden="true" />{formatDateTime(entity.deleted_at)}</span>
                  </Td>
                  <Td className="recycle-bin-actions-cell">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setRestoreError('');
                        setRestoreTarget(entity);
                      }}
                    >
                      <ArchiveRestore size={15} /> Restore
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal
        open={Boolean(restoreTarget)}
        onClose={() => {
          if (!restoreEntity.isPending) setRestoreTarget(null);
        }}
        title="Restore this record?"
        description={restoreTarget ? `${restoreTarget.display_name} · ${ENTITY_LABELS[restoreTarget.entity_type]}` : undefined}
        size="sm"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setRestoreTarget(null)} disabled={restoreEntity.isPending}>Cancel</Button>
            <Button onClick={() => void confirmRestore()} loading={restoreEntity.isPending}>
              <ArchiveRestore size={15} /> Restore record
            </Button>
          </>
        )}
      >
        {restoreError ? <Alert tone="danger" title="Restore failed">{restoreError}</Alert> : null}
        <p className="recycle-bin-confirm-copy">
          This record will be returned to its original SIMS area. Its archived entry will be removed from this list.
        </p>
      </Modal>
    </section>
  );
}
