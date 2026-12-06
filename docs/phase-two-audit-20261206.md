# Phase 2 production verification — 2026-12-06

Read-only verification against Supabase project bdndnacbasmfndzylwpb and GitHub branch fix/phase-two-securityfollowup.

## Production migration parity
The live migration ledger contains 24 versions and ends at 20261117213215. The following expected Phase 2 migration is absent: 20261119000000_phase_two_integration_services.

## Live Edge Functions
The inventory contains integration-admin v4 and integration-api v2. It does not contain integration-embed or integration-webhook-worker. The inventory also contains manage-admins v1, manage-users v5, signup-admin v3, and invite-user v4.

## Live privileged workflow definitions
Read-only pg_proc/pg_get_functiondef inspection confirms these four functions remain SECURITY DEFINER, configured with search_path=public, and have NULL-unsafe role checks using <>:
- assign_faculty_supervisor
- review_weekly_log
- record_grade
- faculty_stats

anon cannot execute these four functions; authenticated can. This confirms a live authorization-hardening gap, not an observed exploit. Repository migrations are not evidence of production remediation until applied and verified.

## Security Advisor snapshot
Observed 2026-12-06T12:53:37Z:
- 35 authenticated-executable SECURITY DEFINER findings.
- 3 RLS-enabled tables without policies: integration_api_keys, integration_connections, provision_tickets.
- Leaked-password protection remains flagged by the Auth advisor.
The three policy-less tables require their intended service-only access model to be checked separately; do not apply blanket grants or revocations.

## Regression source inspection
Fetched supabase/tests/role_negative.test.sql from this branch. It declares plan(24), includes cross-tenant role-negative cases, suspended coordinator/faculty cases, NULL review-decision rejection, grading prerequisites, and transaction rollback. This was source inspection only: no current pgTAP execution is evidenced by this run.

## Git state
Comparison main...fix/phase-two-securityfollowup reports diverged, 38 commits ahead and 5 behind. The compare response lists the follow-up security migrations and tests. A workflow-run lookup for prior audit commit 3b4d50e returned no runs; this is not proof that no workflow exists elsewhere.

## Release blockers
1. Reconcile the five-commit divergence and confirm PR #24 head/diff before merge.
2. Obtain a fresh backend workflow run on the exact current branch head, including full migration reset and all current SQL tests.
3. Verify backup and perform a recovery drill before any production mutation.
4. Resolve production migration/schema parity before integration Edge Function rollout.
5. Implement connection-time DNS pinning or enforceable egress restrictions for webhook delivery; DNS preflight alone is insufficient.
6. Deploy/verify embed and webhook worker only after migration, secrets, scheduling, monitoring, and rollback prerequisites are satisfied.
7. Review SECURITY DEFINER findings individually. No Auth settings, grants, production schema, functions, data, or deployments were changed during this audit.

No production writes, migrations, Auth changes, grants, secret changes, deployments, or merges were performed.
