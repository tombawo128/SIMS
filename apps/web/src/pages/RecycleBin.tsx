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

  const¶»§q«^