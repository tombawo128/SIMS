# SIMS Phase 2 — read-only audit and source remediation (2 December 2026)

## Repository and PR state

- Original Phase 2 implementation PR #19 is merged. The active review vehicle is draft PR #24 on `fix/phase-two-securityfollowup`; do not treat PR #19 as an open work branch.
- The follow-up branch compared with `main` is diverged: 33 commits ahead and 5 behind at the time of this audit.
- PR #24 metadata still reports head `f2d7049ee3b22a22e6f393bbc66526221f99d671`, while new branch commits are being created on the named head branch. The PR diff/head snapshot is therefore not trusted as a complete representation until refreshed and reconciled.
- Latest code/test commit before this audit note: `660ed96bb692af191a1e90ded8b7eea584ba208a`.
- Vercel preview for code/audit commit `b821ca6` is READY at https://sims-jwek943hk-tombawo128s-projects.vercel.app. The subsequent documentation-only commit `d28c91c` has a preview build in progress. GitHub Actions commit-runs endpoint returned no workflow runs; no backend result is claimed.

## Source remediation completed

- Commit `45629d0c7ebed210b238f663706313e9a4fc8990` updates `20261130121500_harden_suspended_workflow_guards.sql`.
- Review found that the new `record_grade()` definition had accidentally dropped the original requirement for at least one weekly report. The migration now rejects placements with no weekly logs and rejects any weekly log whose status is not `approved`.
- The same migration now uses NULL-safe enum checks for `review_weekly_log()`: a NULL decision and a NULL/non-submitted log status are rejected.
- Commit `f5aac425745530a027512acc2e8c512bd66c0427` adds regression coverage for the missing-report and NULL-decision cases.
- Commit `660ed96bb692af191a1e90ded8b7eea584ba208a` adds the unapproved-weekly-report grading regression. The pgTAP file now declares `plan(24)`.
- These are source-only changes. The SQL migration and pgTAP tests have not yet run in CI or against a disposable database. The test transaction ends in rollback and uses seeded synthetic identities.

## Production Supabase checks (read-only)

- Project `bdndnacbasmfndzylwpb` is `ACTIVE_HEALTHY`, PostgreSQL 17.11.
- Production migration ledger has 24 versions. `20261119000000_phase_two_integration_services` is absent.
- The missing migration exists in the repository and defines webhook/SSO/embed tables, event capture and delivery queue, worker claim RPC, and the per-key API rate-limit table/RPC.
- Live Edge Functions: `integration-admin` v4 and `integration-api` v2. `integration-embed` and `integration-webhook-worker` are absent.
- The production `integration-admin` v4 source only exposes connection/API-key administration actions; the repository branch includes webhook, SSO and embed administration actions.
- Production `integration-api` v2 source does not call the repository's `consume_integration_api_rate_limit` RPC or write the newer per-request audit events. The production rate-limit RPC is absent.
- Read-only catalog checks confirm `capture_integration_webhook_event()`, `claim_integration_webhook_deliveries(integer)`, `consume_integration_api_rate_limit(uuid,integer,integer)`, and `integration_webhook_deliveries` are absent in production.
- No `pg_cron`/scheduler extension was found and `cron.job` does not exist. No database-level scheduled webhook worker is configured.
- The four live workflow functions `assign_faculty_supervisor`, `review_weekly_log`, `record_grade`, and `faculty_stats` remain SECURITY DEFINER with `search_path=public`, authenticated/service-role EXECUTE, no anon EXECUTE, and NULL-unsafe role guards. No production RPC was invoked.
- Security Advisor still reports 35 authenticated SECURITY DEFINER warnings and leaked-password protection disabled. Three RLS-enabled/no-policy integration/provision tables remain service-only; direct anon/authenticated access is absent. No grants or Auth settings were changed.

## Build and release gates

- Vercel production-target deployment `dpl_35DKKBfmk3ysFKhnvSaCRvXfcWPQ` for main commit `150e47cf59fd985d1cfed7a0e6279ea0695661ca` is `ERROR`; build logs show TypeScript TS6133 unused imports `ArrowRight` and `Zap` in main's `apps/web/src/pages/Landing.tsx`. No successful production deployment is observed.
- Preview for `b821ca6` is READY at https://sims-jwek943hk-tombawo128s-projects.vercel.app; the later documentation-only `d28c91c` preview was still BUILDING at the time of this check. No backend Actions run or pgTAP result is available.
- DNS validation in the webhook worker remains a pre-fetch DNS check, not connection-time pinning or network-level egress enforcement. Redirects are disabled, but DNS rebinding is not closed.
- Backup/recovery could not be verified: the available Supabase connector exposes project/database inspection but no backup inventory or restore-test operation. Do not infer backup readiness.
- Production schema/migration reconciliation, backup/restore evidence, scheduled worker, secret provisioning, monitoring/retry recovery, embed origin/tenant tests, API-key scope/revocation tests, and real IdP SSO verification remain release gates.

No production migration, Edge Function deployment, Auth setting change, secret change, grant change, RPC execution, data mutation, Vercel promotion, or merge was performed.
