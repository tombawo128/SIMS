// Every webhook request must traverse an explicitly configured HTTPS egress proxy.
// The proxy is the connection-time enforcement point: it must resolve the target itself,
// reject private/reserved IPs on the actual outbound connection, and allow CONNECT only to :443.
export function createWebhookEgressClient(proxyUrl: string | undefined): Deno.HttpClient {
  if (!proxyUrl) throw new Error('Webhook egress proxy is not configured');

  let parsed: URL;
  try {
    parsed = new URL(proxyUrl);
  } catch {
    throw new Error('Webhook egress proxy URL is invalid');
  }

  if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password
    || (parsed.port && parsed.port !== '443') || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('Webhook egress proxy must be an HTTPS origin on port 443 without credentials or a path');
  }

  return Deno.createHttpClient({ proxy: { url: parsed.origin } });
}
