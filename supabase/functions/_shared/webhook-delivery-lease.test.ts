import { getWebhookRetryTransition, updateClaimedWebhookDelivery } from './webhook-delivery-lease.ts';

function fakeClient(result: { data: unknown; error: unknown }, filters: unknown[], patches: unknown[]) {
  return {
    from(table: string) {
      if (table !== 'integration_webhook_deliveries') throw new Error('unexpected table');
      return {
        update(patch: unknown) { patches.push(patch); return this; },
        eq(column: string, value: unknown) { filters.push([column, value]); return this; },
        select(columns: string) { if (columns !== 'id') throw new Error('unexpected select'); return this; },
        maybeSingle: async () => result,
      };
    },
  };
}

Deno.test('claimed delivery update uses status and attempt count as lease guards', async () => {
  const filters: unknown[] = [];
  const patches: unknown[] = [];
  const result = await updateClaimedWebhookDelivery(fakeClient({ data: { id: 'delivery-1' }, error: null }, filters, patches), 'delivery-1', 4, { status: 'delivered' });
  if (!result.ok) throw new Error('Expected guarded update to succeed');
  if (JSON.stringify(filters) !== JSON.stringify([['id', 'delivery-1'], ['status', 'processing'], ['attempts', 4]])) throw new Error('Lease guard filters were not applied');
  if (JSON.stringify(patches) !== JSON.stringify([{ status: 'delivered' }])) throw new Error('Unexpected update patch');
});

Deno.test('claimed delivery update reports lost lease when row no longer matches', async () => {
  const filters: unknown[] = [];
  const patches: unknown[] = [];
  const result = await updateClaimedWebhookDelivery(fakeClient({ data: null, error: null }, filters, patches), 'delivery-1', 4, { status: 'delivered' });
  if (result.ok || result.reason !== 'claim_lost') throw new Error('Expected reclaimed lease to be rejected');
});

Deno.test('claimed delivery update surfaces database errors', async () => {
  const filters: unknown[] = [];
  const patches: unknown[] = [];
  const result = await updateClaimedWebhookDelivery(fakeClient({ data: null, error: { code: 'XX001' } }, filters, patches), 'delivery-1', 4, { status: 'failed' });
  if (result.ok || result.reason !== 'database_error' || result.code !== 'XX001') throw new Error('Expected database error to be surfaced');
});


Deno.test('webhook retry policy applies bounded exponential backoff', () => {
  const now = Date.parse('2026-12-10T12:00:00.000Z');
  const expected = [15, 30, 60, 120, 240, 480, 960, 1920, 3600];
  for (let attempts = 1; attempts <= expected.length; attempts += 1) {
    const result = getWebhookRetryTransition(attempts, now);
    if (result.delaySeconds !== expected[attempts - 1]) {
      throw new Error(`Attempt ${attempts} expected ${expected[attempts - 1]}s, got ${result.delaySeconds}s`);
    }
    if (result.nextAttemptAt !== new Date(now + expected[attempts - 1] * 1000).toISOString()) {
      throw new Error('Retry timestamp does not match the backoff delay');
    }
    if (result.terminal !== (attempts >= 8)) throw new Error('Retry ceiling transition is incorrect');
    if (result.status !== (attempts >= 8 ? 'failed' : 'pending')) throw new Error('Retry status is incorrect');
  }
});

Deno.test('webhook retry policy rejects invalid attempt counters', () => {
  for (const attempts of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    let threw = false;
    try { getWebhookRetryTransition(attempts); } catch { threw = true; }
    if (!threw) throw new Error(`Invalid attempt counter accepted: ${attempts}`);
  }
});
