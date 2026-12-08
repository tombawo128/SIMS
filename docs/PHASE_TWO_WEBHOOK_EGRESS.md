# Phase 2 webhook egress proxy requirements

The webhook worker must not connect directly to tenant-controlled webhook destinations. It now requires `INTEGRATION_WEBHOOK_EGRESS_PROXY_URL` and passes every outbound request through a dedicated HTTPS proxy using Deno's custom HTTP client. If the setting is missing or invalid, the worker fails closed with HTTP 503. There is no direct-fetch fallback.

## Required proxy enforcement

The proxy is a security boundary, not merely a forwarding convenience. Before staging can pass, its operator must verify all of the following:

- Accept HTTPS `CONNECT` only to destination port 443.
- Enforce the configured destination-host allowlist independently of the worker's hostname preflight.
- Resolve destination A and AAAA records at connection time, select and pin the actual socket destination, and perform TLS certificate verification against the original hostname.
- Reject loopback, private, link-local, carrier-grade NAT, multicast, documentation, benchmarking, reserved, IPv4-mapped IPv6, and every other non-global/special-use address. Reject a DNS answer set if any returned address is prohibited.
- Re-run resolution and address policy for every new connection; do not reuse a stale preflight result. Do not follow redirects on behalf of the worker.
- Ensure the worker cannot bypass the proxy for webhook destinations. Network policy should allow the worker to reach the proxy and its required Supabase control-plane endpoints, while preventing direct arbitrary outbound connections.
- Log policy denials without logging webhook secrets, request bodies, authorization headers, or full sensitive payloads.

The worker retains hostname allowlisting and DNS screening as defense-in-depth, but those checks are not treated as connection pinning. The proxy must enforce the actual connected IP.

## Staging verification gate

Use synthetic endpoints and isolated test tenants only. Verify:

1. A permitted public HTTPS endpoint receives one signed delivery through the proxy.
2. Loopback, RFC1918, link-local, CGNAT, reserved, and IPv6 special-use destinations are denied at proxy connection time.
3. A DNS-rebinding fixture that returns a public address during preflight and a private address when the proxy connects is denied.
4. Mixed public/private A or AAAA answers are denied.
5. Redirect responses are not followed and cannot redirect to a private destination.
6. Proxy outage, timeout, TLS failure, and policy denial follow the worker retry/terminal-failure path; no request is sent directly.
7. Two concurrent workers cannot both finalize the same lease, and an expired lease cannot be finalized by a stale worker.

Do not add proxy credentials or production endpoint details to this repository. Configure the proxy URL and any proxy authentication through the approved staging secret-management process. Production secret creation, Edge Function deployment, and production changes remain separately gated.
