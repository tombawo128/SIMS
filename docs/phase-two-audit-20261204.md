# Phase 2 production verification — 2026-12-04

## Scope and safety

Read-only verification of Supabase project `bdndnacbasmfndzylwpb`, plus source inspection on `fix/phase-two-securityfollowup`. No production migrations, function deployments, Auth changes, grants, secrets, RPC writes, data mutations, Vercel promotions, or merges were performed.

## Production state

- Project status: `ACTIVE_HEALTHY`; PostgreSQL 17.11.
- Production migration ledger: 24 entries, latest `20261117213215`.
- `20261119000000_phase_two_integration_services` is absent.
- Live Edge Functions: `integration-admin` v4, `integration-api` v2, `invite-user` v4, `manage-admins` v1, `manage-users` v5, `signup-admin` v3.
- `integration-embed` and `integration-webhook-worker` are absent.
- Security Advisor observed 2026-12-04 12:32:58 UTC: 35 authenticated SECURITY DEFINER findings; 3 RLS-enabled/no-policy tables (`integration_api_keys`, `integration_connections`, `provision_tickets`); leaked-password protection disabled.
- The three no-policy tables remain service-only by design; no grant changes were made.
- Catalog query found 42 SECURITY DEFINER functions in public; none had a NULL `proconfig`. This is a separate inventory count from the 35 Advisor findings, not a contradiction: the Advisor count concerns authenticated-executable functions.
- `pg_cron` and `pg_net` are not installed (no matching rows in `pg_extension`).

## Confirmed live authorization defects

Read-only `pg_get_functiondef` inspection confirms the following production SECURITY DEFINER functions still use `search_path=public` and NULL-unsafe role checks:

- `assign_faculty_supervisor`
- `review_weekly_log`
- `record_grade`
- `faculty_stats`

All four are executable by `authenticated`, not `anon`. No production RPC was invoked. The source branch contains NULL-safe migrations for these guards, using `IS DISTINCT FROM` and an empty function search path. Those migrations have not been applied to production.

## Source verification

- `20261130121500_harden_suspended_workflow_guards.sql` is present on the follow-up branch and defines the three workflow guards with empty search path and NULL-safe checks. It preserves the final-grade prerequisite that at least one weekly log exists and all logs are approved.
- `20261123150000_harden_faculty_stats_suspended_access.sql` is present and rejects NULL role values, unauthenticated callers, and non-faculty callers.
- `supabase/tests/role_negative.test.sql` declares `plan(24)`; static count found exactly 24 `is()`/`throws_ok()` assertion calls and a transaction rollback.
- This is static source verification only. No fresh pgTAP execution or current-head GitHub Actions run was returned. Historical CI evidence from 25 November does not validate these later migrations/tests.

## Branch and PR state

- Branch comparison `main...fix/phase-two-securityfollowup`: diverged, 36 commits ahead and 5 behind; merge base `531fd9bebf7bc36fd1285eab65e77096e28c7670`.
- PR #24 remains open and its metadata/body still reports stale head `f2d7049`. The current branch comparison includes later changes, but PR diff/head synchronization is not confirmed. Keep draft; do not rebase/merge blindly.
- PR #19 is already merged; ongoing Phase 2 follow-up work belongs on PR #24.

## Remaining release blockers

1. Reconcile the migration ledger and actual schema before any production migration; do not infer parity from version count.
2. Verify backup existence, restore point, and a tested recovery procedure.
3. Obtain fresh full backend CI against the exact current branch head, including all 24 pgTAP assertions.
4. Implement connection-time DNS pinning or enforce outbound egress at the network boundary; DNS preflight alone does not stop rebinding.
5. Deploy and verify webhook event capture/worker only after migration, secrets, scheduling, idempotency, retries, monitoring, and rollback are ready.
6. Verify API key scope/revocation/rate limiting, embed origin and tenant isolation, and an actual SSO identity-provider flow.
7. Review the 35 authenticated SECURITY DEFINER Advisor findings individually; do not blanket-revoke grants.
8. Resolve PR head/base divergence and verify the exact changed-file diff.

## Next action

Run the complete backend workflow on the exact current follow-up branch head and inspect the resulting migration reset, all 24 role-negative assertions, payload-minimization tests, and Edge Function checks. Keep all production changes gated until recovery evidence and explicit authorization are in place.
