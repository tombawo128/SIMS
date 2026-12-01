# SIMS Phase 2 — read-only audit (1 December 2026)

## Branch / PR synchronization

- The follow-up branch `fix/phase-two-securityfollowup` resolves to commit `61dfb66e7d624777f19896fcba0c48747a2db32c`.
- PR #24 metadata still reports head `f2d7049ee3b22a22e6f393bbc66526221f99d671`; comparing that SHA to the branch ref shows 14 commits newer on the branch.
- Comparing the follow-up branch to `main` shows 29 commits ahead and 5 behind (diverged). The PR file/patch snapshot is stale and does not include the complete branch-ref diff. Keep PR #24 draft; do not merge or rebase without a reviewed reconciliation.
- The latest branch SHA has no GitHub Actions workflow runs returned by the commit-runs endpoint. Combined status contains only Vercel success. This is not database or Edge Function CI evidence.

## Production checks (read-only)

- Project is `ACTIVE_HEALTHY`, PostgreSQL 17.11.
- Production migration ledger contains 24 versions; `20261119000000_phase_two_integration_services` is absent. This is ledger evidence only, not a schema diff or permission to replay migrations.
- Live Edge Functions: `integration-admin` v4 and `integration-api` v2. `integration-embed` and `integration-webhook-worker` are absent.
- The `capture_integration_webhook_event()` function is absent and no webhook capture triggers are attached in the public schema.
- Read-only function-definition checks show live `assign_faculty_supervisor`, `review_weekly_log`, `record_grade`, and `faculty_stats` remain SECURITY DEFINER with `search_path=public`, authenticated/service-role EXECUTE, no anon EXECUTE, and the NULL-unsafe `auth_role() <> ...` guard. The source migration in the follow-up branch has not been applied in production. No RPC was invoked.
- `integration_api_keys`, `integration_connections`, and `provision_tickets` have direct SELECT denied to anon and authenticated and granted to service_role. No grants were changed.
- Security Advisor: 35 authenticated SECURITY DEFINER warnings; 3 RLS/no-policy informational findings on the service-only tables; leaked-password protection disabled.
- Performance Advisor: 35 unused-index informational findings. No index was removed.
- Health Advisor: no findings returned.

## Regression and release gates

- The branch's role-negative pgTAP suite plans 21 assertions and uses synthetic seeded identities with rollback. No fresh complete database test result is available for the branch SHA.
- The webhook IPv6 screening tests are source changes; no fresh Deno/GitHub Actions result is available for the current branch SHA. DNS screening is still not connection-time pinning or network egress enforcement.
- Production migration/schema reconciliation, backup/recovery verification, controlled rollout/rollback, webhook scheduling/retry monitoring, embed tenant/origin checks, SSO verification, and API-key scope/revocation tests remain release gates.

No production migration, deployment, Auth setting change, grant change, RPC execution, data mutation, or merge was performed during this audit.
