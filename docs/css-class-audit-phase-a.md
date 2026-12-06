# SIMS CSS class-definition audit â€” Phase A4

Branch: `redesign-teal`

Static source audit of className tokens in TSX/JSX against CSS class selectors under apps/web/src. Template literal expressions are listed separately. This does not prove runtime visibility or visual correctness.

## Summary

- JSX/TSX files: **39**
- CSS files: **33**
- Unique static JSX class tokens: **821**
- Used classes defined only in legacy stylesheets: **87**
- JSX class tokens with no matching CSS selector: **59**
- Dynamic class expressions: **1**

Legacy files:
- `apps/web/src/styles/product-overhaul.css`: 365 class selectors
- `apps/web/src/styles/sims-midnight-theme.css`: 218 class selectors
- `apps/web/src/styles/calm-theme.css`: 0 class selectors
- `apps/web/src/styles/pages/calm-theme.css`: 0 class selectors

## A. Legacy-only classes used by JSX

Migrate these selectors to base.css, components.css, or their relevant page stylesheet before deleting their only definitions.

### `apps/web/src/components/integrations/IntegrationServicePanels.tsx` (1)
- `integration-form__wide` â€” `apps/web/src/styles/product-overhaul.css`

### `apps/web/src/pages/AdminGovernance.tsx` (21) â€” split into migration sections

Migrate one section at a time into `apps/web/src/styles/pages/admin-governance.css`. Validate typecheck, production build and `git diff --check` after each section. Do not remove legacy definitions until the full page migration and reference audit are complete.

**Section 1 â€” Page shell¶»§q«^