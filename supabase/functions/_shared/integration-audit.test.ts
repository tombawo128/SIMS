import { writeIntegrationAudit, auditIntegrationAdminAccessDenied } from './integration-audit.ts';

Deno.test('integration audit helper returns success for a successful insert', async () => {
  const client = {
    from: (table: string) => {
      if (table !== 'audit_logs') throw new Error('unexpected table');
      return { insert: async (_record: Record<string, unknown>) => ({ error: null }) };
    },
  };
  const result = await writeIntegrationAudit(client, { actor_id: 'test', action: 'test' });
  if (!result.ok) throw new Error('Expected audit insert to succeed');
});

Deno.test('integration audit helper surfaces database insert errors', async () => {
  const client = {
    from: (table: string) => {
      if (table !== 'audit_logs') throw new Error('unexpected table');
      return { insert: async (_record: Record<string, unknown>) => ({ error: { code: 'XX001' } }) };
    },
  };
  const result = await writeIntegrationAudit(client, { actor_id: 'test', action: 'test' });
  if (result.ok || result.code !== 'XX001') throw new Error('Expected audit insert error to be surfaced');
});

Deno.test('integration audit helper handles thrown insert failures', async () => {
  const client = { from: (_table: string) => ({ insert: async (_record: Record<string, unknown>) => { throw new Error('failed'); } }) };
  const result = await writeIntegrationAudit(client, { actor_id: 'test', action: 'test' });
  if (result.ok) throw new Error('Expected thrown audit insert failure to be reported');
});

Deno.test('integration admin access denial audit records actor and bounded reason metadata', async () => {
  const inserted: Record<string, unknown>[] = [];
  const client = {
    from: (table: string) => {
      if (table !== 'audit_logs') throw new Error('unexpected table');
      return { insert: async (record: Record<string, unknown>) => { inserted.push(record); return { error: null }; } };
    },
  };
  const result = await auditIntegrationAdminAccessDenied(client, 'actor-1', 'role_not_platform_admin', 'student');
  if (!result.ok) throw new Error('Expected denial audit insert to succeed');
  const record = inserted[0];
  if (!record || record.actor_id !== 'actor-1' || record.entity !== 'integration_admin' || record.action !== 'access_denied') {
    throw new Error('Unexpected access-denial audit record');
  }
  const metadata = record.metadata as Record<string, unknown>;
  if (metadata.reason !== 'role_not_platform_admin' || metadata.role !== 'student') throw new Error('Unexpected denial metadata');
  if ('token' in metadata || 'secret' in metadata) throw new Error('Sensitive credentials must not be recorded');
});

Deno.test('integration admin access denial audit remains best-effort on insert failure', async () => {
  const client = {
    from: (table: string) => {
      if (table !== 'audit_logs') throw new Error('unexpected table');
      return { insert: async (_record: Record<string, unknown>) => ({ error: { code: 'XX001' } }) };
    },
  };
  const result = await auditIntegrationAdminAccessDenied(client, 'actor-1', 'inactive_or_deleted');
  if (result.ok || result.code !== 'XX001') throw new Error('Expected audit failure to be surfaced');
});
