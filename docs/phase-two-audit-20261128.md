# SIMS Phase 2 — read-only audit, 28 November 2026

## Repository/PR consistency

- PR #19 is merged; Phase 2 work continues in the draft follow-up PR #24.
- The GitHub PR metadata snapshot reports head `f2d7049ee3b22a22e6f393bbc66526221f99d671`.
- Resolving the follow-up branch ref separately returned commit `8b300fa98aaec3cafb01e4def50cdaf0cf7397e4`. The PR snapshot and branch-ref resolution are inconsistent; this audit does not assume that the branch commit is included in the PR's current diff.
- The branch's workflow includes a push trigger for `fix/phase-two-securityfollowup`, but the available commit run/status APIs do not show a fresh backend Actions run.

## Production checks

- Production migration inventory returned 24 versions. `20261119000000_phase_two_integration_services` remains absent. This is migration-ledger evidence, not a schema diff; do not replay missing migrations without reconciliation.
- Live Edge Function inventory: `integration-admin` v4 and `integration-api` v2; `integration-embed` and `integration-webhook-worker` are absent.
- Read-only `pg_get_functiondef` inspection confirms NULL-unsafe role checks in `assign_faculty_supervisor`, `review_weekly_log`, `record_grade` (three-argument signature) and `faculty_stats`. Their EXECUTE ACL is present for authenticated and service_role, absent for anon; `search_path=public` is pinned. These are potential suspended-account authorization bypasses; no RPC was invoked.
- The three policy-less integration/provision tables have direct table privileges only for service_role. No grants/policies were added.
- Security Advisor: 35 authenticated SECURITY DEFINER warnings; 3 RLS/no-policy informational findings; leaked-password protection disabled.
- Health Advisor returned no findings. Performance Advisor returned 35 unused-index informational findings; no index was removed.

## Regression review

- `supabase/tests/role_negative.test.sql` is configured for 21 assertions and uses seeded synthetic identities, with a rollback.
- The current file includes suspended coordinator and faculty checks. The database rebuild and the full 21-test suite are still unverified by a fresh backend run.
- Payload-minimization pgTAP checks and other CI checks are also not freshly verified.

## Release gates

- Reconcile the production schema/migration ledger and complete backup/recovery verification.
- Verify outbound webhook DNS screening against connection-time resolution or network egress enforcement.
- Verify worker scheduling, monitoring, retry recovery/idempotency, embed origin/tenant isolation, SSO, API-key scope/revocation and logging.
- Plan a reversible deployment and rollback only after gates and explicit approval.

No production migration, deployment, RPC execution, Auth setting change, grant change, data mutation or merge was performed.

## SSRF screening source change

- Updated the shared IPv6 screening helper to reject the full `2001::/23` special-purpose block rather than only the narrower second-group range. The IANA IPv6 Special-Purpose registry identifies `2001::/23` as protocol-assignment space with globally reachable exceptions only where more-specific allocations apply: https://www.iana.org/assignments/iana-ipv6-special-registry
- Added regression cases for `2001:100::1`, `2001:180::1`, and `2001:1ff::1`.
- Ran the two test groups locally through a Node 22 TypeScript-strip harness with a `Deno.test` registration shim. Both groups passed. This is not the official Deno test runner or GitHub Actions; Deno is not installed in the local environment.
- DNS screening still is not connection-time pinning. This patch reduces address-screening gaps but does not close the DNS-rebinding/egress control blocker.


## 29 November verification update

- Added an IPv6 boundary test in `supabase/functions/_shared/webhook-ip.test.ts` (commit `27ac5e1c0215112c2462d0a23b3346039507e83a`): rejects `2001:0:ffff::1` and `2001:1ff:ffff::1`, accepts `2001:200::1` and `2001:400::1` just beyond the special-use `2001::/23` boundary.
- Local Node 22 TypeScript-strip harness passed three test groups: IPv4 screening, IPv6 special-use screening, and the IPv6 boundary. This is not official Deno or GitHub Actions verification.
- The follow-up branch ref currently resolves to `27ac5e1c0215112c2462d0a23b3346039507e83a`, seven commits ahead of the PR metadata snapshot's head `f2d7049ee3b22a22e6f393bbc66526221f99d671`. PR metadata still reports that older SHA; branch and PR head consistency is unresolved.
- Current main is three commits beyond the PR base SHA. The follow-up is behind and diverged; the comparison shows overlap in `Login.tsx` and UI files. No rebase/merge was performed.
- Read-only production recheck: 24 migration versions; `integration-admin` v4 and `integration-api` v2; embed and webhook worker absent; no webhook event-capture trigger; 35 authenticated SECURITY DEFINER warnings; 3 service-only RLS/no-policy tables without direct anon/authenticated privileges; leaked-password protection disabled. The four workflow functions retain NULL-unsafe guards.
- No backend Actions run is observable for the current branch through the available connector; commit status is empty. The earlier Vercel success applies to an older commit, not this boundary-test commit.
- DNS screening remains defense-in-depth only; connection-time pinning or egress enforcement is still required. No production migration, deployment, RPC execution, Auth change, grant change, data mutation or merge was performed.


## 30 November verification update

- Read-only production SQL reconfirmed 24 recorded migrations; the Phase 2 integration-services migration is absent from the production ledger. This is ledger evidence only and is not a schema-diff or replay recommendation.
- Read-only function-definition checks reconfirmed NULL-unsafe role comparisons in live `assign_faculty_supervisor`, `review_weekly_log`, `record_grade`, and `faculty_stats`. Their guards still use `auth_role() <> ...`, which is unsafe when `auth_role()` returns NULL. No RPC was invoked.
- The three integration/provision tables still have RLS enabled and no policies; direct SELECT privilege checks returned false for anon and authenticated and true for service_role. No grants changed.
- Production Edge Function inventory remains `integration-admin` v4 and `integration-api` v2; embed and worker absent. No event-capture triggers were found.
- Reviewed the 21-assertion role-negative SQL suite and seed references. Two `record_grade` negative checks used invalid argument signatures; corrected both to the actual `(uuid, numeric, text)` signature and escaped SQL text arguments, commit `64c08a6657d8d6bcf2a6dd8de240a691201538db`. Seed file contains the referenced synthetic IDs. This correction is not a test pass; no fresh DB run is confirmed.
- Current follow-up branch comparison: 24 commits ahead of main and 3 behind. It remains diverged and overlaps main files; no rebase or merge was performed.
- The GitHub connector exposes no fresh backend run for the current commit. Combined status currently shows only a pending Vercel preview; this is not backend CI evidence.
- Security Advisor refreshed: 35 authenticated SECURITY DEFINER warnings, 3 RLS/no-policy informational findings on service-only tables, and leaked-password protection disabled. No production setting changed.
- DNS screening remains defense-in-depth; connection-time resolution pinning or network egress enforcement is still required. Backup/recovery, deployment, rollback and migration reconciliation remain release gates.
- No production migration, deployment, Auth setting change, grant change, RPC execution, data mutation or merge was performed.


## 30 November source remediation and commit safety note

- Added branch migration `20261130121500_harden_suspended_workflow_guards.sql` (commit `0bf2de098c62115dc2290df1403b3e81aa46e8fa`) to replace the remaining three NULL-unsafe privileged guards: `assign_faculty_supervisor`, `review_weekly_log`, and `record_grade`. It uses NULL-safe `IS DISTINCT FROM` checks, an empty `search_path`, and retains the intended authenticated/service-role EXECUTE grants. This is a source-only fix; it has not been applied or tested against production.
- During file creation, the branch parameter was omitted once and the migration landed on `main` as commit `7608d09cb8a5dbca52f11f898d8a91466e2de156`. I immediately removed that file from `main` in commit `150e47cf59fd985d1cfed7a0e6279ea0695661ca`; the migration file is now absent from main. Vercel production-target statuses for both commits were **ERROR**, so no successful deployment is observed. No Supabase migration was applied.
- The follow-up branch now compares 28 commits ahead and 5 behind main; it remains diverged. PR metadata still reports the old head SHA, while comparing the branch ref against that SHA shows the new migration and test/doc changes. Keep PR #24 draft until synchronization and CI are resolved.
- The branch's latest migration commit has only a pending Vercel preview status. Backend Actions results remain unverified; the connector does not expose a fresh push-triggered run.
