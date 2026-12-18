# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Styling

Tailwind CSS v4 is processed by the `@tailwindcss/vite` plugin in `vite.config.ts`.
`src/index.css` imports Tailwind before HeroUI styles so HeroUI's `@apply`
directives generate component spacing and other utility styles.
Keep the plugin enabled for both development and production builds.
Authentication forms use `public/logo.png` in light mode and
`public/logo-dark.png` in dark mode. The dark authentication sidebar always uses
the light-on-dark logo.
Inputs and input groups in `src/styles/input.css` use light/dark gray borders.
Invalid input groups use HeroUI's danger color for the border to match the
validation outline and focus ring. HeroUI continues to handle disabled states.
Shared button styling lives in `src/styles/button.css`: use `primary` for the
main action, `secondary` for outlined supporting or cancel actions, `tertiary`
for low-emphasis actions, and `danger` for destructive actions. Keep HeroUI's
hover, focus, pending, and disabled behavior; use `size` and `isIconOnly` rather
than local sizing overrides. Navigation styled as a button can use the same
`button button--md button--tertiary` classes on a router link.
Recurring templates use an auto-fill card grid that reserves empty columns on
wider screens instead of stretching a small number of items across the row.

Shared page styling lives in `src/styles/pages.css`. Finance, recurring,
workspace, members, and profile pages use the shared `PageHeader`, bordered
panels, compact labels, quiet notices, and responsive form/action layouts.
Cards, inputs, selects, and modals share rounded corners and light/dark borders.
Keep validation, disabled states, permissions, and financial calculations
independent of these presentation classes. Authentication pages use the same
form styling and a shared responsive split layout; the welcome page provides
sign-in and registration links without demo controls or fabricated balances.
On phones, the app uses a workspace-first safe-area-aware app bar, a compact
bottom tab bar with active indicators, and bottom-sheet forms and navigation.
Destructive confirmations remain centered. Shared buttons and form controls use 44px touch targets,
and text inputs use 16px type to avoid automatic mobile-browser zoom. Finance
pages show records before budget details on phones, with compact summary cards;
the dashboard keeps its quick-add forms in place and uses a three-tile action
row. Desktop navigation supports expanded and icon-only layouts without changing
financial behavior. Safe-area insets,
the visual viewport, and reduced-motion preferences are respected; sheets are
closed with their controls or backdrop, not a simulated drag gesture.

The desktop sidebar's **Collapse sidebar / Expand sidebar** control switches
between labeled navigation and a compact icon rail, giving the main content
the freed space. Icon links keep accessible names and hover titles. The state
is retained while navigating within the app, including Profile, and resets
when the layout is remounted. Mobile bottom navigation is unchanged.
Run sidebar rendering and permission regression tests with
`node --experimental-strip-types --test src/components/app/admin-sidebar/admin-sidebar.test.mjs`.

API-backed app screens use design-matched HeroUI shimmer placeholders while
initial requests are pending: dashboard cards/charts, finance summaries/records,
recurring cards, workspace forms/allocation, member panels, and profile details.
The app's initial authentication/workspace load uses the matching route layout;
recurring cycle loads and member searches shimmer only their affected section.
Cached data stays visible during background refreshes. Errors, empty results,
permissions, and existing form submission feedback remain unchanged. Shimmers
are decorative, have a single accessible loading status per region, support
light/dark themes, and stop animating with reduced motion. Static public pages
and login/register forms do not have artificial loading placeholders.
Run loading-state regression tests with
`node --experimental-strip-types --test src/components/app/app-loading/app-loading.test.mjs`.

## Basic PWA setup

Production builds generate a web app manifest, install icons, and a service
worker with `vite-plugin-pwa`. Ledger launches at `/app/dashboard` in standalone
mode; the normal authentication check still applies. Install it using the
browser's Install app option, or Safari's Share > Add to Home Screen on iOS.
Installation requires HTTPS (localhost is supported for testing).

Only built JavaScript, CSS, HTML, fonts, and explicitly listed branding assets
are precached. Financial records and authenticated API responses are never
cached by the service worker. Authentication and finance operations still
require an internet connection; offline financial access and synchronization
are not part of this basic setup.

Updates wait until all app tabs/windows are closed and reopened, rather than
forcing a reload while a form is being edited. Service worker registration is
disabled during `npm run dev`. Test a production build with `npm run build`
and `npm run preview`; Vercel serves the worker and registration script with
revalidation headers.

Icons were generated from `public/5-icon-light.svg` using
`npm exec --yes --package=@vite-pwa/assets-generator -- pwa-assets-generator --preset minimal --override=false public/5-icon-light.svg`.

## Routes

- `/app/salary`: Authenticated India FY 2026–27 in-hand salary calculator,
  available from desktop navigation, mobile More, and the account menu without
  requiring a workspace. Enter annual cash gross salary excluding employer
  contributions and AIP from the statement's **Total Salary & Allowances**.
  **Total Target Cash (incl. AIP)** is salary plus the annual AIP target, not
  the salary input. Percentage AIP uses the salary input and assumes the
  statement's **Total Base Pay** equals Salary & Allowances; when they differ,
  enter the annual AIP amount calculated from Total Base Pay instead.
  Compensation-statement Total Base Pay is not necessarily PF basic + DA.
  Estimates assume full-year eligibility and 100% target achievement; effective
  dates do not trigger proration. Personal compensation values are never
  embedded in source-code defaults.
  Select the old or new tax
  regime. Variable pay accepts an annual amount or a percentage of gross,
  added on top; switching modes converts the current valid value (percentage
  rounded to two decimals). PF defaults to 12% of the entered monthly basic
  salary + DA, rounded to whole rupees; no basic-to-gross ratio is assumed.
  Choose full wages, a ₹15,000 capped wage basis, actual payslip PF, or no EPF
  membership. Karnataka professional tax defaults to ₹2,500/year for fixed
  monthly gross of at least ₹25,000 (₹200 for eleven months, ₹300 in February),
  and zero below the threshold or from age 60. Override for other exemptions,
  partial-year employment, or bonus-only threshold crossings. Insurance, ESPP
  and unverified tax-saving investments default to zero, not legal maxima.
  See [EPF contribution guidance](https://pib.gov.in/PressReleasePage.aspx?PRID=1942083)
  and [Karnataka professional-tax portal](https://ptax.karnataka.gov.in/).
  The page prioritizes one monthly take-home figure beside two numbered input
  sections: fixed salary/tax source, then employee PF and ESPP.
  The monthly result comes first on small screens; detailed estimates follow
  the form. Choose
  **Estimate my tax** or **Use payslip TDS** using the labeled radio cards.
  Expand professional tax and other payroll deductions, bonus/AIP, or tax
  settings only when needed. Old-regime inputs accept approved HRA, other 80C
  investments (PF is included automatically, combined cap ₹1.5 lakh), and other
  approved deductions with their individual legal limits already applied.
  Insurance is not automatically a tax deduction. ESPP uses gross excluding
  bonus and never reduces taxable salary. Tax calculations include standard
  deductions, resident rebates, marginal relief, surcharge and 4% cess.
  A server-provided slab table shows each progressive rate, income allocated to
  that slab, slab tax and income remaining after slab tax, like a spreadsheet.
  It uses taxable income after deductions, rounded to the nearest ₹10, and
  includes zero-income slabs. Its after-tax column is not take-home salary:
  rebates, surcharge, cess and payroll deductions are applied separately.
  Both API result objects must include `slabs`; deploy the matching backend
  update before this frontend.
  Monthly results show gross minus total deductions, then itemized deductions;
  zero-value ESPP, insurance and other payroll rows are omitted. Annual/bonus
  estimates and annual tax workings are separate, initially collapsed sections.
  The tax section retains the slab table, professional-tax explanation, cess
  breakdown and alternative-regime annual tax comparison. Cess is 4% of income tax after rebates,
  marginal relief and surcharge, not salary, and is already included in income
  tax. Monthly professional tax is shown as an annualized average; Karnataka's
  actual February deduction differs. Annual in-hand explicitly reconciles total
  target cash less total deductions; no cess or professional tax is counted twice.
  Annual incentive plans support one annual payout or four equal quarterly
  payouts within the same tax year. The input always represents the full annual
  incentive, not one quarter's amount. Net incentive subtracts incremental tax:
  annual tax with incentive minus tax on fixed salary alone, using the same
  deductions, rebates, marginal relief, surcharge and cess. Frequency changes
  payout size, not annual tax. Extra PF/ESPP is not applied to the incentive.
  Regular monthly take-home now spreads only fixed-salary tax over 12 months;
  incentive tax is allocated to incentive payouts to avoid double-counting.
  Choose **Use payslip TDS** to replace that monthly tax estimate
  with the payslip's total income-tax withholding, already including cess.
  The server returns the applied `monthlyTds` and uses it only for monthly
  take-home; annual tax, annual in-hand, annual monthly average and AIP estimates
  remain unchanged. Actual TDS can reflect prior tax paid and remaining payroll
  months, so actual monthly in-hand multiplied by 12 need not reconcile to
  estimated annual in-hand. Gross is still annual fixed salary divided by 12,
  and professional tax remains an annualized monthly average. Old saved settings
  retain estimated mode. Actual TDS defaults to zero, never a personal payslip value.
  Annual in-hand and the monthly average still include the incentive and all
  annual tax. Rounding may adjust the last quarterly payout. Actual employer
  TDS timing may differ. Negative net incentive impacts are shown, not clamped.
  This salary-only resident estimate excludes stock perquisites, capital gains,
  other income and employer NPS deductions.
  Estimates now come from authenticated `POST /salary/calculate` requests,
  debounced by 300ms. The backend is the only tax-calculation implementation;
  the frontend validates inputs and API response shapes, with no local fallback.
  `GET /salary/preferences` loads the signed-in user's settings before editing.
  **Save settings** sends `PUT /salary/preferences` and persists them privately,
  outside workspaces. Nothing is auto-saved. **Reset** clears only the current
  form; it does not delete saved settings. Loading, calculation and save errors
  are explicit, and stale estimates are hidden when inputs change. These APIs
  send `Cache-Control: no-store` and remain excluded from PWA response caching.
  Apply `src/database/salary-preferences.sql` in the personal-audit backend
  before using persistence on an existing production database. Actual payslip
  history is not saved; estimates do not replace the employer's payslip/TDS.
  Rules: [Income Tax Department, tax year 2026–27](https://wm.incometaxindia.gov.in/w/%E2%80%8Btax-rates-2).
  Run calculation tests with
  `node --experimental-strip-types --test src/libs/salary-calculator.test.mjs`.

- `/`: Responsive Ledger landing page with a product overview, budgeting,
  finance-record, recurring-contribution, and shared-workspace features, plus
  setup steps and login/sign-up links. The workspace illustration is conceptual,
  not live account data. Page-specific styles live in `src/pages/home/home.css`.
- `/features`: Finance modules, dashboard capabilities, budgeting, recurring
  contributions, and workspace sharing.
- `/how-it-works`: Step-by-step account, workspace, budgeting, record-entry,
  recurring-allotment, and review guide.
- `/budgeting-guide`: Budget groups, preset percentages sourced from the app's
  budget rules, custom allocation requirements, and targets versus actuals.
- `/shared-workspaces`: Membership setup, available module permissions,
  dashboard visibility, and recurring-allotment access.
- `/about`: Project purpose and expandable frequently asked questions.
  `/about#faq` links directly to the questions.

These public pages share `src/pages/home/SiteLayout.tsx`, responsive navigation,
active-page indicators, a footer, and login/sign-up calls to action. They do not
require authentication or fetch private workspace data. Public route changes
reset scroll and focus to the content; in-page hash links retain their anchors.

- `/login`: Login form using React Hook Form's `register` (without `Controller`)
  and `zodResolver`. The schema and inferred values type live in
  `src/@types/login.type.ts`. Zod errors drive HeroUI's invalid state and
  field messages; native validation is disabled so it cannot bypass the resolver.
  `useLoginSubmit` in `src/pages/login/login.logic.ts` initializes the mutation
  hook during component rendering, then submits validated values from its handler.
  `src/main.tsx` provides a shared Query Client. Login disables submission while
  pending and displays a message if the request fails.
- `/register`: Uses `registerSchema` in `src/@types/register.type.ts` through
  `zodResolver` and `handleSubmit`, without `Controller`. The HeroUI Form uses
  `validationBehavior="aria"` to disable native submission blocking. Each
  TextField receives its Zod invalid state and message, including password
  confirmation errors. Valid values reach `useRegister`; request failures
  appear in an alert and submission is disabled while pending.

Phase 1 finance records and recurring contributions use budget groups from the
workspace's budget rule, rather than custom categories. The expense breakdown
chart uses these budget groups; category management is not included in Phase 1.
Financial Goals contributions belong to Savings, never Expenses. Expense forms,
budgets, and breakdowns use Needs, Wants, and Debt where included in the rule.
Recurring contributions follow the same split. Existing preview records and
templates entered as Financial Goals expenses in the old in-memory preview do
not persist across reloads. New Financial Goals records are saved as Savings.

## API integration

Set `VITE_API_URL` to the backend origin (for example `http://localhost:8000`).
Local development uses `.env`; production builds (`npm run build`) use
`.env.production`, configured for `https://auditapi.vijayrameshkumar.dev`.
Vite embeds this value at build time, so rebuild and redeploy after changing it.
An environment variable supplied by the build host overrides these files.
Axios includes the HttpOnly authentication cookie. The backend must allow the
frontend origin with credentials.

Workspaces, income, expenses, savings, and recurring templates are saved by the
API. Finance routes use `/workspace/:workspaceId/finance/entries` and
`/workspace/:workspaceId/finance/recurring`. The dashboard and finance pages use
canonical API records, including paid and partial recurring actuals, for totals,
yearly charts, and date filters; there is no client-only finance projection or
mock dataset. Saves/deletes refresh the
corresponding workspace query. Loading
and request failures are displayed rather than presented as empty results.
Authentication changes clear cached workspace and finance data so it cannot be
carried into another account's session.
Protected API requests returning HTTP 401 also clear the shared Query Client
and replace the current app location with `/login`, with a session-expired
message. Login, registration, logout, and the route guard handle their own
authentication responses; 403, 404, network, and server failures do not silently
log users out. The existing workspace refresh checks active sessions through
API requests every 30 seconds and on focus.
Logout validates the server response, clears cached account data, and replaces
the current location with `/login`. A logout response of 401 means the session
has already ended and completes the same local logout. Other logout failures
remain visible through the account menu's error toast.
The `/app` index and stale `/app/*` paths redirect through the dashboard and its
authentication guard instead of displaying a router 404.

Run the focused session-interceptor tests with
`node --experimental-strip-types --test src/libs/auth-session.test.mjs`.

Recurring now separates **allotments** (planned cycle amounts) from **actuals**
(total amounts paid or received). The dashboard's Recurring button opens the
same workflow as the Recurring page: select a cycle, confirm creating missing
allotments from active templates. Set **Paid**, **Partial** with an amount, or
**Yet to pay** while creating or editing each template. These defaults initialize
every newly created cycle together, so large lists do not require opening a
status modal for each item. Update individual cycle statuses only for exceptions.
Income uses the corresponding receipt labels. Paid and partial actuals count
immediately when saved or initialized by cycle creation. The modal's
**Confirm paid items** button optionally confirms fully paid/received items;
confirmation never adds the amount again or controls financial totals.
After allotments exist, it remains enabled for members with Recurring Edit
access when data is available and no submission is running. If nothing needs
confirmation, it explains this without changing recorded amounts.
Template forms label their amount as an allotment, not an actual. Paid defaults
start with the full allotted maximum, Partial with its configured amount, and
Yet to pay with zero. Creating a template alone never creates an actual record;
creating its cycle allotment records any positive configured actual amount.
The frontend no longer calls the recurring `/generate` endpoint.
Template CRUD still uses the existing API. Previously generated finance entries
are preserved; the new workflow neither deletes nor modifies them.

Allotments, actual statuses, and paid confirmations are **saved by the API** and
shared with authorized workspace members across browsers and devices. Income,
Expenses, and Savings show paid/partial actuals in their ordinary records list,
with status, allotted maximum, and remaining balance. Only unpaid allotments
remain in the separate plans section, avoiding duplicate display.

Actual amounts contribute immediately to totals, dashboard balances, budget
progress, and yearly charts. A 2,000 allotment with 500 paid records and counts
500; the remaining 1,500 stays planned. Changing Paid to Partial replaces the
recorded amount with the new actual; changing to Unpaid removes it from records
and totals, preserving the allotment. The maximum is never counted as an actual.
Individual payment dates are not tracked: recurring actuals use the cycle's first
day and follow selected record-date filters.

The canonical `/entries` endpoint excludes older generated records matching
a saved allotment and returns its positive actual once, regardless of paid
confirmation. These records have `isRecurringAllotment: true`, `recurringStatus`,
and `recurringAllottedAmount`. They are read-only in ordinary entry CRUD; status
changes use the recurring API. Finance-only viewers receive their permitted
actuals without Recurring View. Original generated rows remain stored, not deleted.
An allotment keeps a snapshot of its name, type, budget group, notes,
and amount; later template edits, pausing, or deletion do not change that cycle.
Repeat creation only adds missing active templates and never resets actuals.
Editing defaults affects only newly created allotments, not existing cycles.
Paid defaults follow the template's latest maximum; partial defaults must be
positive, below that maximum, and use at most two decimal places. Old templates
default to Yet to pay until explicitly configured.
For a 2,000 allotment, recording 500 actual leaves 1,500 remaining. Statuses are
Yet to pay, Partially paid, and Paid; income uses receipt labels. Partial actuals
support two decimal places. Cycle status updates also accept actuals above the
allotted amount and retain the full amount in records and totals. The status-form
preview shows the calculated current status, remaining balance, and any excess;
actuals at or above the allotment are Paid (Received for income). Paid actuals
remain editable without resetting excess amounts to the allotment. Template
partial defaults must still be below the allotted amount.
Balances use cents. Previous browser-only storage is left untouched but is
neither read as a fallback nor automatically uploaded or merged into shared
workspace data. Existing browser-only values are not automatically imported.

The backend isolates allotments by workspace, template ID, and cycle. Workspace
access is derived from the authenticated HttpOnly cookie, not client account IDs.
Recurring Add permission creates allotments; Recurring Edit saves statuses and
confirms paid items. The original planned maximum remains unchanged.
API failures are shown explicitly with Retry, never hidden by local data.
The old browser-storage reset controls are removed to avoid deleting shared data.
Finance and recurring queries refresh on focus and every 30 seconds; mutations refresh the
cycle, finance records, and recurring overview caches.
EMI remains in Needs; Financial Goals contributions remain Savings.

Recurring APIs under `/workspace/:workspaceId/finance`:

The dashboard's **Recorded balance** and recurring-cycle **Cycle balance** include
carry-forward directly, using `closingBalance` from
`GET /balance?start=YYYY-MM-DD&end=YYYY-MM-DD`. No separate opening balance is
displayed. Earlier recorded income minus expenses and savings, including negative
balances, is added to the selected period's net movement. With no earlier records,
carry-forward is zero; older accumulated balances persist through empty months.
Carry-forward is automatic across empty months
and year boundaries, recalculates after historical changes, and never creates
income records or changes budget targets. Combined balances require View access
to Income, Expenses, and Savings. This is recorded cash flow, not a bank balance.

Recurring cycles also show **Overall recurring amounts & unpaid history**, from
`GET /recurring/history?cycleStart=YYYY-MM-DD`: this cycle's actual, overall actual
and allotment through this cycle, plus earlier outstanding amounts. Each unpaid
or partial earlier cycle stays separate; excess payments never offset another
cycle's unpaid plan or increase a new allotment. **Review cycle** opens the
original cycle, where **Update status** settles it and recalculates later history
and balances. History includes paused/deleted templates with saved snapshots.
Future cycles are excluded. Both new summaries refresh after saves and every
30 seconds, show explicit loading/error states with Retry, and use API data only.
Deploy both apps together; carry-forward itself requires no new SQL migration.

| Method | Path | Payload / query |
| --- | --- | --- |
| GET | `/recurring/allotments` | Optional `cycleStart` query; otherwise all cycles |
| POST | `/recurring/allotments` | `{ cycleStart }`; snapshots active server templates |
| PATCH | `/recurring/allotments/:templateId` | `{ cycleStart, actualAmount }` |
| POST | `/recurring/allotments/apply` | `{ cycleStart }`; confirms paid items idempotently |

Before deploying the backend, apply its
`src/database/recurring-allotments.sql` after the existing finance schema.
Then apply `src/database/recurring-template-defaults.sql` to add template defaults.
Deploy the updated backend before the frontend. Development TypeORM
synchronization also creates the new table.

Run recurring contracts, API-hook, and legacy-data helper tests with
`node --experimental-strip-types --test src/libs/recurring-payments.test.mjs`.

Phase 1 has no separate Transactions page. Mobile navigation provides Home,
Income, a central Add button, Expenses, and More. Add offers Income, Expense,
and Savings and opens the corresponding page's entry form. Savings, Recurring,
and Workspaces remain available under More.

Workspace settings also offer **Custom percentages** alongside the presets.
Needs, Wants, Financial Goals, and optional Debt accept up to two decimal places
and must total exactly 100%. Use 0% Debt to omit its separate budget group.
The custom split is saved as `budgetRule: "custom"` plus
`customBudgetPercentages: { needs, wants, savings, debt }`. The backend must apply
`src/database/custom-budget-rules.sql` before deployment. Settings previews,
Income, Expenses, Savings, recurring items, and dashboard rule guides all use
the saved split. Switching to a preset clears the saved custom percentages.
Changing income, the selected rule, or a valid custom split automatically fills
the workspace's Needs, Wants, Financial Goals, and Debt targets. Calculations
round to two decimal places while keeping the total equal to income. Targets
remain manually editable; loading a workspace preserves its saved amounts.
New workspaces initialize targets from income using the default rule.
The income plan, Expenses, Savings, and dashboard group budgets use saved
workspace amounts for Needs, Wants, Financial Goals, and Debt. Monthly expense
budgets sum the saved expense-group targets included in the rule. Remaining
amounts, progress meters, and warnings also use these targets, including an
explicit zero. Separately labeled rule guides show percentage-based allocations
for comparison, never overrides of manually edited targets. Local recurring
maximums are excluded; recorded amounts and cash-flow balances
use canonical API finance entries, including paid and partial recurring actuals,
without double counting.
The dashboard's monthly planned surplus is the income target minus saved
targets for the groups in the current rule, including Debt only when enabled.
It is independent of date filters and recorded transactions; a negative result
is labeled a planned shortfall. Like combined balances, it requires View access
to all three finance modules.

The dashboard opens with a cash-flow overview, color-coded module cards, a
yearly comparison, budget-group breakdown, saved-target progress, recent
activity, and a recurring-contributions button beside the heading. The button
shows how many active templates have not yet been allotted for the cycle and opens
a modal with cycle selection, allotments, actual amounts, and remaining balances.
Creating server allotments requires confirmation and initializes new items from
template defaults. Positive actual amounts count immediately; only the maximum
and remaining amount stay planned.
Cards, budget rows,
activity, and chart links open the corresponding module. Record links retain
the selected date range; yearly chart bars open their own workspace cycle.
The surplus card opens workspace settings only when settings View is allowed.
The shared recorded-date filter shows a compact, locale-formatted date range
and its active selection. This cycle, Last cycle, and Today shortcuts are
available directly in the toolbar, including on mobile. The date button opens
the existing single-day/range calendar with explicit Apply and Cancel actions;
custom changes are not applied until confirmed. Both endpoints are inclusive,
and cycle shortcuts respect the workspace's configured start day. Date filters
do not change monthly targets or the independent yearly chart.
Dashboard quick-add buttons open the shared income, expense, or savings form
in a dashboard modal without navigating away. Saving refreshes dashboard
records, totals, charts, and budgets. The default entry date is today when
within the selected range, otherwise the range's first day. These buttons
require the destination module's Add permission; other module links still
navigate to their records pages.
Dashboard analytics use aligned panels with annual module totals, a spending
breakdown, compact saved-budget progress rows, and a recent-activity ledger.
Rule guides and explanatory budget notes are expandable below the budget plan.
Chart data remains available in an expandable accessible table. Panel footers
and navigation use the same shared button hierarchy as the rest of the app.

The **Members** page (desktop sidebar or mobile More) lets workspace owners
search registered users by full email, grant immediate access, edit permissions,
or remove members. Income, Expenses, Savings, and Recurring have independent
View/Add/Edit/Delete permissions; workspace settings has View/Edit. Granting
an action also grants View; clearing View clears that module's other actions.
Only owners can manage members or delete a workspace. Recurring permissions
cover all templates. Allotments require Recurring Add; actual
updates require Recurring Edit, not finance-module Add permissions.
Phase 1 does not send emails or require acceptance.

The backend must apply `src/database/workspace-members.sql` and return workspace
`access` metadata. Navigation and actions fail closed without this metadata;
the backend independently enforces permissions. Workspace access refreshes every
30 seconds and on focus. Dashboard cards show only permitted modules; combined
balances and the yearly chart require all three finance View permissions.
Settings data remains available to finance pages for budget calculations.

The account menu's **Profile** link opens `/app/profile`, a read-only page backed
by the existing `/users/me` query. It shows full name, email, optional phone
number, and user ID, with loading and retryable error states. It is accessible
even without a workspace. Credentials are never displayed; account timestamps
are not returned by the current API.

Routing uses React Router with `BrowserRouter` in `src/main.tsx`.
Define paths and page components in `src/routes.ts`; `src/App.tsx` renders
that configuration using `useRoutes`. Keep page UI in `src/pages/`.
Production hosting must serve `index.html` for client-side routes such as
`/login`, `/features`, `/budgeting-guide`, and `/about`.
Vercel uses the root `vercel.json` SPA rewrite to serve that entry point for
direct links and reloads, including `/register` and `/app/dashboard`.
Use the Vite framework preset, `npm run build`, and the `dist` output directory.
Redeploy the Vercel project after adding or changing this configuration; an
existing deployment will continue returning host-level 404s until redeployed.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
