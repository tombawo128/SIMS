export async function writeIntegrationAudit(client: any, record: Record<string, unknown>) {
  try {
    const { error } = await client.from('audit_logs').insert(record);
    if (error) return { ok: false, code: typeof error.code === 'string' ? error.code : undefined };
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function auditIntegrationAdminAccessDenied(
  client: any,
  actorId: string,
  reason: string,
  role?: string | null,
) {
  const metadata: Record<string, unknown> = { reason };
  if (typeof role === 'string' && role.length > 0) metadata.role = role;
  const result = await writeIntegrationAudit(client, {
    actor_id: actorId,
    entity: 'integration_admin',
    action: 'access_denied',
    metadata,
  });
  if (!result.ok) console.error('Integration admin access-denial audit failed', { reason, code: result.code });
  return result;
}
