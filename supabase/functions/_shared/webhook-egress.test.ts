import { createWebhookEgressClient } from './webhook-egress.ts';

Deno.test('webhook egress client requires a configured proxy', () => {
  let threw = false;
  try { createWebhookEgressClient(undefined); } catch (error) {
    threw = error instanceof Error && error.message.includes('not configured');
  }
  if (!threw) throw new Error('Missing proxy must fail closed');
});

Deno.test('webhook egress client rejects insecure or ambiguous proxy URLs', () => {
  for (const value of [
    'http://proxy.example.com',
    'https://user:pass@proxy.example.com',
    'https://proxy.example.com:8443',
    'https://proxy.example.com/forward',
    'https://proxy.example.com/?target=example.com',
    'not-a-url',
  ]) {
    let threw = false;
    try { createWebhookEgressClient(value); } catch { threw = true; }
    if (!threw) throw new Error('Unsafe proxy URL was accepted: ' + value);
  }
});

Deno.test('webhook egress client creates a proxy-only HTTP client', () => {
  const client = createWebhookEgressClient('https://egress-proxy.example.com');
  if (!client || typeof client.close !== 'function') throw new Error('Expected a Deno HTTP client');
  client.close();
});
