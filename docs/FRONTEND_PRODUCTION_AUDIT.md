# SIMS Production Frontend Audit

**Audit target:** production source at `main` commit `4418ba9109befd0a276269defafff8645b84defc`  
**Scope:** static review of React routes, page components, shared components, and imported CSS.  
**Not included:** authenticated browser testing, real account workflows, live API behavior, or device screenshots. Those require test accounts and an interactive browser; no such visual test is claimed here.

## Executive findings

1. **Shared theme is split across generations (High; partially remediated on this branch).** `tokens.css` defines Navy / Cloud / Lime. The shared component and layout styles now consume semantic SIMS tokens, but legacy aliases remain in older page styles and the 37KB `sims-midnight-theme.css` still re-overrides many selectors with high-specificity rules and `!important`. The remaining rendered result still depends partly on import order and specificity.
2. **Duplicate button systems (High; remediated on this branch).** `components/ui.tsx` is now the canonical app-wide `Button`; `components/ui/Button.tsx` is a compatibility re-export so both import paths share variants, sizing and behaviour.
3. **Shared shell is not actually shared for all roles (Medium).** `Layout.tsx` branches to a separate `AdminSidebar` markup tree for platform admins and a different `SidebarContent` tree for other roles. This creates two places to maintain navigation, account footer, responsive behavior and sign-out.
4. **CSS ownership/precedence is difficult to maintain (High).** The entry imports base, components, layout, admin, page styles, shared package settings, mobile overrides, and a 37KB midnight override file. Legacy admin polish and older page-specific rules remain alongside the new theme. This increases regression risk when fixing one portal.
5. **Notification page retains generated legacy utility naming (Low).** `Notifications.tsx` uses generated classes named `notifications-bg-indigo-*`; its page stylesheet remaps these classes to the neutral/navy SIMS palette. This is not currently a confirmed colour defect, but semantic class names would reduce confusion during theme migration.
6. **Analytics navigation is broken for two roles (High, confirmed).** `NAV_BY_ROLE` exposes `/analytics` to coordinators and company admins, and `Layout.tsx` labels the route, but `App.tsx` does not declare it. `WorkspaceAnalytics.tsx` exists but is not mounted. Selecting Analytics therefore falls through to the protected not-found page. **Route access also needs a role-by-role review (Medium, verify before changing):** `/postings`, `/postings/:id`, `/profile`, `/settings`, and `/notifications` are authenticated but not explicitly role-allow-listed. Confirm intended visibility before tightening route guards.
7. **Admin governance page is not directly routed (Medium, verify intent).** `AdminGovernance.tsx` exports compliance/data management, support/moderation and security/authentication sections, but `App.tsx` does not lazy-load or route to those exports. Confirm whether these are intentionally embedded elsewhere or orphaned.
8. **Visual QA remains outstanding.** Breakpoints, contrast, overflow, focus, table usability, mobile drawer behavior, empty/loading/error states and real account-to-account layout consistency have not been visually exercised in production.

## Page-by-page inventory and findings

Severity labels: **Confirmed** means directly visible in source. **Verify** means a test or product decision is required before treating it as a defect.

### Public and authentication pages

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| Public landing `/` | `Landing.tsx`, `pages/landing.css` | Verify responsive hero/CTA, navigation, section rhythm, footer and links at 360px, 768px and desktop. It is outside the protected workspace shell. |
| Login `/login` | `Login.tsx`, `pages/login.css`, `auth-shell.css` | Verify validation, password visibility, error/loading states, keyboard flow and mobile form width. |
| Signup `/signup` | `Signup.tsx`, `pages/signup.css`, `auth-shell.css` | Verify each role-specific signup branch, approval messaging, field labels and responsive grid. |
| Forgot password `/forgot-password` | `ForgotPassword.tsx`, `pages/forgot-password.css` | Verify success/error feedback and non-enumerating account response. |
| Reset password `/reset-password` | `ResetPassword.tsx`, `pages/reset-password.css` | Verify expired/invalid token, password rules, confirmation and success navigation. |
| Not found | `NotFound.tsx`, `pages/not-found.css` | Verify route fallback copy and return-to-workspace action. |

### Shared workspace pages

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| Dashboard `/dashboard` | `Dashboard.tsx`, `pages/dashboard.css` | Very large component (~46KB); verify role-specific dashboard sections, data/loading/error/empty states and consistent card/grid sizing. Student-specific root classes are present; role variants should not create divergent shell geometry. |
| Opportunities `/postings` | `Postings.tsx`, `pages/postings.css` | Route is authenticated but not explicitly role-gated. Verify that each role sees only intended opportunity data and actions. |
| Opportunity detail `/postings/:id` | `PostingDetail.tsx`, `pages/posting-detail.css` | Route is authenticated but not explicitly role-gated. Verify cross-tenant visibility and role-appropriate actions. |
| Profile `/profile` | `Profile.tsx`, `pages/profile.css` | Shared full-width profile implementation exists. Verify each role's editable fields, read-only email, avatar fallback, CV controls and save/error feedback. |
| Settings `/settings` | `Settings.tsx`, shared package settings stylesheet | Verify role-specific settings, notification preferences persistence and mobile form layout. Source includes one inline style object. |
| Notifications `/notifications` | `Notifications.tsx`, `pages/notifications.css` | Generated class names retain `indigo` labels, but `pages/notifications.css` remaps them to the neutral/navy palette. Verify mark-read, mark-all, navigation, pagination and empty/error states. |

### Student workflow pages

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| My applications `/applications` | `Applications.tsx`, `pages/applications.css` | Expanded student layout is implemented. Verify full-width use, card hierarchy, status, filters, withdraw/apply actions and responsive card stacking. |
| My placements `/placements` | `Placements.tsx`, `pages/placements.css` | Expanded student layout is implemented. Verify placement summary, supervisor identity, weekly logs, evaluations, status and responsive card sizing. |
| Placement detail `/placements/:id` | `PlacementDetail.tsx`, `pages/placement-detail.css` | Large component (~52KB) with inline styles. Verify student/company/university views, weekly coverage and evaluation permissions; confirm no role sees another tenant's placement. |

### Company portal pages

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| Manage opportunities `/manage/postings` | `ManagePostings.tsx`, `pages/manage-postings.css` | Route is role-gated to company admin/site supervisor. Verify create/edit/archive, applicant visibility, status actions and table overflow. |
| Opportunity editor `/manage/postings/new`, `/manage/postings/:id/edit` | `PostingEditor.tsx`, `pages/posting-editor.css` | Verify required fields, validation, save/cancel, edit hydration, upload feedback and narrow-screen form layout. |
| People `/people` | `People.tsx`, `pages/people.css` | Route allows coordinator, faculty supervisor and company admin. Verify each role sees only its assigned population and permitted actions. |

### Platform administration pages

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| Platform users `/users` | `Users.tsx`, `pages/users.css` | Verify search/filter/sort/pagination, account actions, role labels and mobile table/card behavior. |
| Organisations `/tenants` | `Tenants.tsx`, `pages/tenants.css` | Verify organisation create/edit/suspend flows, tenant isolation indicators and form/table responsiveness. |
| Recycle bin `/recycle-bin` | `RecycleBin.tsx`, `pages/admin-polish.css` plus admin styles | Verify restore/permanent-delete confirmation, record type filtering, pagination and mobile alternative. |
| Announcements `/admin/broadcasts` | `AdminConsole.tsx` export `Broadcasts`, admin workspace styles | Verify compose/preview/send states, audience selection, delivery feedback and no accidental internal-alert mixing. |
| Activity logs `/admin/activity-logs` | `AdminConsole.tsx` export `ActivityLogs`, admin workspace styles | Verify filters, time formatting, long metadata handling, pagination and responsive table. |
| System alerts `/admin/system-alerts` | `AdminConsole.tsx` export `SystemAlerts`, admin workspace styles | Verify severity, acknowledgement/resolution actions and distinction from broadcast announcements. |
| Administration `/admin/management` | `AdminConsole.tsx` export `AdminConsole`, admin workspace styles | Verify account/admin management actions and permission boundaries. Route alias is named `AdminManagement` but renders the `AdminConsole` export. |
| Platform analytics `/admin/analytics` | `AdminConsole.tsx` export `Analytics`, admin workspace styles | Verify metrics are live and labelled, loading/empty states, chart readability and responsive grid. |
| Governance modules | `AdminGovernance.tsx`, admin styles | **Verify:** compliance/data management, support/moderation and security/authentication exports are not directly routed in `App.tsx`. Confirm whether intentionally unused. |
| Workspace analytics `/analytics` | `WorkspaceAnalytics.tsx` | **Confirmed High:** coordinator and company-admin navigation links point to `/analytics`, but `App.tsx` has no route for it. The page component exists but is currently unreachable through the router. |

### Integration page

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| Integration Centre | `IntegrationCentre.tsx`, `pages/integration-centre.css` | No direct route or role navigation entry is declared in `App.tsx` / `NAV_BY_ROLE`; verify whether this is intentionally unlinked or should be part of a portal. Verify feature visibility and avoid presenting unimplemented integration controls as active. |

## Shared foundation remediation plan

1. **Done in this branch:** add semantic Navy / Cloud / Lime tokens and keep semantic success, warning and danger states distinct.
2. **Done in this branch:** migrate shared component and workspace layout styles to semantic tokens; legacy page styles still need migration.
3. **Done in this branch:** route both button import paths through one canonical shared component.
4. Unify shell geometry and sidebar footer/navigation styling while retaining role-specific navigation data.
5. Reduce global override dependence: migrate rules into component/page ownership and remove duplicate theme declarations only after visual regression checks.
6. Establish shared responsive rules for shell, page gutters, cards, forms, tables, dialogs and focus states.
7. Migrate portals one at a time only after shared foundation verification.

## Required validation matrix

- Viewports: 360×800, 390×844, 768×1024, 1024×768, 1440×900.
- Roles: student, company admin, site supervisor, faculty supervisor, coordinator, platform admin.
- States: loading, empty, error, success, disabled, validation error, long text, large datasets.
- Interactions: navigation, collapse/expand sidebar, mobile drawer, sign out, notification read actions, table filters, forms, modal focus/escape, pagination.
- Consistency: two accounts of the same role must render the same page structure; only their data may differ.

## Audit status

- Route/component inventory: complete from source.
- Shared stylesheet and component review: complete at static-source level.
- Page-specific visual/workflow audit: pending authenticated browser verification.
- Foundation fixes: shared semantic tokens, shared component/layout token migration, canonical button entry point and stylesheet ownership note are implemented on the audit branch. Remaining work: legacy page-style migration, override reduction and shell markup consolidation.
- Production deployment: not performed.
