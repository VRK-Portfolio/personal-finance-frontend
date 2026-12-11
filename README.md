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
row. Desktop navigation and financial behavior are unchanged. Safe-area insets,
the visual viewport, and reduced-motion preferences are respected; sheets are
closed with their controls or backdrop, not a simulated drag gesture.

## Routes

- `/`: Responsive Ledger landing page with a product overview, budgeting,
  finance-record, recurring-contribution, and shared-workspace features, plus
  setup steps and login/sign-up links. The workspace illustration is conceptual,
  not live account data. Page-specific styles live in `src/pages/home/home.css`.
- `/features`: Finance modules, dashboard capabilities, budgeting, recurring
  contributions, and workspace sharing.
- `/how-it-works`: Step-by-step account, workspace, budgeting, record-entry,
  recurring-generation, and review guide.
- `/budgeting-guide`: Budget groups, preset percentages sourced from the app's
  budget rules, custom allocation requirements, and targets versus actuals.
- `/shared-workspaces`: Membership setup, available module permissions,
  dashboard visibility, and recurring-generation access.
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
`/workspace/:workspaceId/finance/recurring`. The dashboard uses the same queried
records, including its yearly chart and date filters; there is no separate
mock dataset. Saves/deletes refresh the corresponding workspace query, and
generation refreshes both records and recurring application history. Loading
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

Recurring generation is a confirmed server request, dated on the cycle's
first day. It applies each active template once per cycle, even after editing
or deleting generated entries. Pausing, editing, or deleting a template does
not rewrite existing entries. Refreshing the page preserves saved records.
EMI is included in essential/Needs expenses, not a separate workspace field.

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
for comparison, never overrides of manually edited targets. Recurring generation
warns against the saved targets; recorded amounts and cash-flow balances remain
based on actual records.
The dashboard's monthly planned surplus is the income target minus saved
targets for the groups in the current rule, including Debt only when enabled.
It is independent of date filters and recorded transactions; a negative result
is labeled a planned shortfall. Like combined balances, it requires View access
to all three finance modules.

The dashboard opens with a cash-flow overview, color-coded module cards, a
yearly comparison, budget-group breakdown, saved-target progress, recent
activity, and a recurring-contributions button beside the heading. The button
shows a pending count and opens a modal with the cycle, pending totals, items,
and generation action. The modal separates cycle selection, per-module totals,
visible pending items, guidance, and a persistent action footer with shared
primary, secondary, and tertiary buttons. Generation still requires a separate confirmation.
Cards, budget rows,
activity, and chart links open the corresponding module. Record links retain
the selected date range; yearly chart bars open their own workspace cycle.
The surplus card opens workspace settings only when settings View is allowed.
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
cover all templates, while generation also requires Add access to every pending
destination module. Phase 1 does not send emails or require acceptance.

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
