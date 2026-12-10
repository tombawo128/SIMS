# Phase 2 webhook egress security contract

This document defines the deployment-side controls required before webhook delivery is enabled in any environment. The Edge Function source code cannot independently prove that a remote proxy enforces these controls; proxy policy and network policy must be verified separately.

## Required request path

`integration-webhook-worker` -> configured HTTPS forward proxy -> destination HTTPS endpoint.

The worker must use the explicitly configured `INTEGRATION_WEBHOOK_EGRESS_PROXY_URL` for every outbound webhook request. Missing or invalid proxy configuration is a hard failure. There must be no direct-fetch fallback.

## Proxy enforcement requirements

The proxy is the connection-time security boundary and must:

- Resolve the destination hostname itself at connection time, not trust a worker-side preflight DNS answer.
- Reject the connection if any A or AAAA answer is not globally routable, including loopback, private, link-local, carrier-grade NAT, multicast, documentation, benchmarking, reserved, IPv4-mapped IPv6 and other special-use ranges.
- Validate the actual selected destination IP immediately before connecting; do not allow DNS rebinding between validation and connection.
- Permit CONNECT only to destination port 443. Reject alternate ports, plaintext HTTP, IP-literal destinations and malformed authority values.
- Validate TLS certificates and hostnames normally; never disable certificate verification.
- Reject redirects at the application layer. The worker currently uses `redirect: 'manual'`; redirects must not be followed by the proxy or retried automatically.
- Avoid logging authorization material, webhook payloads, or signing secrets. Log destination hostname, resolved IP, decision, and a correlation ID with appropriate retention.

## Network-level requirements

- The worker runtime/network policy must deny direct outbound connections to arbitrary Internet destinations.
- The only permitted outbound path for webhook delivery is the approved proxy endpoint.
- Proxy control-plane access must be restricted to authorized operators; policy changes must be audited.
- Proxy failure, DNS failure, policy denial, and timeout must fail closed. No bypass, alternate proxy, or direct egress fallback is permitted.

## Release acceptance tests

Before enabling webhook delivery in an environment, verify in an isolated staging environment:

1. A permitted public HTTPS host on port 443 succeeds through the proxy.
2. Loopback, RFC1918, link-local, CGNAT, multicast, documentation, reserved and IPv6 special-use destinations are denied.
3. A hostname that returns both a public and a private address is denied.
4. A controlled DNS-rebinding test cannot make the proxy connect to a private address after a public preflight answer.
5. Redirect responses are not followed, including redirects to private IPs and alternate ports.
6. Direct egress from the worker is blocked when the proxy is unavailable.
7. Proxy certificate errors, timeouts and policy denials fail closed and are recorded without exposing secrets.
8. Concurrent worker claims do not produce duplicate active claims; a stale worker cannot overwrite a reclaimed lease.
9. A worker crash during the final retry attempt is terminalized after the claim lease expires, rather than remaining in `processing`.

These are release gates, not claims that staging or production has already passed. No production configuration, secret, migration, or deployment change is authorized by this source change.
