# SIMS Phase 2 verification — 2026-12-05

Read-only production verification and source inspection. No production writes, migrations, deployments, Auth changes, grant changes, secret changes, data mutations, or merges were performed.

## Production project

- Project: `bdndnacbasmfndzylwpb` (SIMS)
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.11.0.018, region `eu-central-1`
- Migration ledger: 24 entries; latest `20261117213215`.
- `20261119000000_phase_two_integration_services` is absent from the live migration ledger.

## Live Edge Function inventory

- `integration-admin`: v4
- `integration-api`: v2
- `manage-admins`: v1
- `manage-users`: v5
- `invite-user`: v4
- `signup-admin`: v3
- `integration-embed`: absent
- `integration-webhook-worker`: absent

The live inventory therefore does not provide the embed or webhook-worker functions required by the current Phase 2 source implementation.

## Live privileged workflow function definitions

Read-only `pg_get_functiondef` inspection confirms these four production functions still use `SECURITY DEFINER`, `search_path=public`, and NULL-unsafe role comparisons:

- `assign_faculty_supervisor`
- `review_weekly_log`
- `record_grade`
- `faculty_stats`

The source migrations on the follow-up branch contain NULL-safe guards and empty search paths, but have not been applied to production. This confirms unsafe live definitions, not a demonstrated exploit. No production RPC was invoked.

## Security Advisor (observed 2026-12-05 12:51 UTC)

- 35 authenticated-executable SECURITY DEFINER findings.
- 3 RLS-enabled tables without policies: `integration_api_keys`, `integration_connections`, `provision_tickets`.
- Leaked-password protection is disabled.

The three no-policy tables are intended to be service-only. This run did not recheck or alter their grants; the earlier read-only audit reported direct anon/authenticated table access denied. The 35 function findings require individual review; do not blanket-revoke EXECUTE.

## Role-negative SQL test static inspection

File: `supabase/tests/role_negative.test.sql`

- Declared plan: `plan(24)`.
- Static count: 24 `is()` / `throws_ok()` assertion calls.
- Includes suspended coordinator and faculty cases, cross-tenant denials, NULL review decision, unapproved weekly report, and no-weekly-report grading prerequisite.
- Ends with `finish()` and transaction `ROLLBACK`.

This is source-level counting only. The test was not executed in PostgreSQL in this run; the historical 25 November CI run does not validate the current branch's latest migration/test changes.

## Branch comparison

`main...fix/phase-two-securityfollowup` is diverged: 37 commits ahead and 5 behind; merge base `531fd9bebf7bc36fd1285eab65e77096e28c7670`. Changed files include the backend workflow, login page, audit notes, webhook IP tests, two suspended-access migrations, payload-minimization migration, and SQL tests.

PR #24 has previously been observed reporting stale head `f2d7049`; this run did not have a current PR-head snapshot or a fresh Actions run for the exact current branch head. Do not assume the PR diff is synchronized.

## Release blockers / next steps

1. Resolve the branch/PR head mismatch and 5-commit divergence through a reviewed synchronization plan; do not force-push or merge blindly.
2. Run the complete backend workflow against the exact current head, including migration reset, all 24 role-negative assertions, payload-minimization tests, and Edge Function checks.
3. Reconcile production schema and migration history before any migration rollout.
4. Verify backup retention, restore point, and a successful recovery drill.
5. Close SSRF/DNS rebinding with connection-time DNS pinning or network-enforced egress restrictions; DNS preflight alone is insufficient.
6. Verify webhook event capture, idempotency, retries, worker scheduling, monitoring, and recovery.
7. Verify API-key scopes/revocation/rate limits, embed origin and cross-tenant isolation, and a real SSO provider flow.
8. Review each authenticated SECURITY DEFINER finding individually.
9. Keep production changes gated until recovery evidence and explicit authorization are in place.

Phase 2 remains open. No Phase 3 work was started.
