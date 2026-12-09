import { validateWebhookEgressProxyUrl } from './webhook-egress.ts';

Deno.test('webhook egress proxy URL is required', () => {
  let threw = false;
  try { validateWebhookEgressProxyUrl(undefined); } catch (error) {
    threw = error instanceof Error && error.message.includes('not configured');
  }
  if (!threw) throw new Error('Missing proxy must fail closed');
});

Deno.test('webhook egress proxy URL rejects insecure or ambiguous values', () => {
  for (const value of [
    'http://proxy.example.com',
    'https://user:pass@proxy.example.com',
    'https://proxy.example.com:8443',
    'https://proxy.example.com/forward',
    'https://proxy.example.com/?target=example.com',
    'not-a-url',
  ]) {
    let threw = false;
    try { validateWebhookEgressProxyUrl(value); } catch { threw = true; }
    if (!threw) throw new Error('Unsafe proxy URL was accepted: ' + value);
  }
});

Deno.test('webhook egress proxy URL accepts only a bare HTTPS origin', () => {
  const result = validateWebhookEgressProxyUrl('https://egress-proxy.example.com');
  if (result !== 'https://egress-proxy.example.com') throw new Error('Unexpected normalized proxy URL');
});
