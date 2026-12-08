# SIMS Production Frontend Audit

**Audit target:** production source at `main` commit `4418ba9109befd0a276269defafff8645b84defc`  
**Scope:** static review of React routes, page components, shared components, and imported CSS.  
**Not included:** authenticated browser testing, real account workflows, live API behavior, or device screenshots. Those require test accounts and an interactive browser; no such visual test is claimed here.

## Executive findings

1. **Shared theme is split across generations (High).** `tokens.css` defines Navy / Cloud / Lime, but `index.css` still calls teal authoritative and `components.css` uses teal/yellow aliases for primary buttons, focus, inputs, badges, icons and links. `sims-midnight-theme.css` then re-overrides many of those selectors with high-specificity rules and `!important`. The rendered result depends on import order and specificity rather than one source of truth.
2. **Duplicate button systems (High).** `components/ui.tsx` exports the app-wide `Button` with class-based variants, while `components/ui/Button.tsx` defines a separate Tailwind-style button with different variant colours and sizing. They can drift and are not interchangeable without checking call sites.
3. **Shared shell is not actually shared for all roles (Medium).** `Layout.tsx` branches to a separate `AdminSidebar` markup tree for platform admins and a different `SidebarContent` tree for other roles. This creates two places to maintain navigation, account footer, responsive behavior and sign-out.
4. **CSS ownership/precedence is difficult to maintain (High).** The entry imports base, components, layout, admin, page styles, shared package settings, mobile overrides, and a 37KB midnight override file. Legacy admin polish and older page-specific rules remain alongside the new theme. This increases regression risk when fixing one portal.
5. **Notification page retains generated legacy utility naming (Low).** `Notifications.tsx` uses generated classes named `notifications-bg-indigo-*`; its page stylesheet remaps these classes to the neutral/navy SIMS palette. This is not currently a confirmed colour defect, but semantic class names would reduce confusion during theme migration.
6. **Route access needs a role-by-role review (High, verify before changing).** `/postings`, `/postings/:id`, `/profile`, `/settings`, and `/notifications` are under authentication but not a role allow-list. Workflow routes have explicit allow-lists. Confirm intended visibility, especially student access to company-only listing/management data, before tightening route guards.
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

### Integration page

| Page / route | Component and stylesheet | Audit record |
|---|---|---|
| Integration Centre | `IntegrationCentre.tsx`, `pages/integration-centre.css` | No direct route is declared in `App.tsx`; verify whether this is embedded in the admin console or currently unreachable. Verify feature visibility and avoid presenting unimplemented integration controls as active. |

## Shared foundation remediation plan

1. Make `tokens.css` the single source of truth for the Navy / Cloud / Lime palette and semantic states.
2. Replace legacy teal/yellow component references with semantic aliases that resolve to Navy / Cloud / Lime; preserve distinct semantic success, warning and danger states.
3. Consolidate button variants into one exported component and remove/retire the competing implementation after checking imports.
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
- Foundation fixes: partial changes applied on the audit branch — canonical button entry point, shared control palette corrections and stylesheet ownership note. Full shell/CSS consolidation remains pending.
- Production deployment: not performed.
