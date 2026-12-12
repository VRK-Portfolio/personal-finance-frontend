import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChartNoAxesCombined, Check, Layers3, PieChart, PiggyBank, Repeat2, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { budgetRules } from '../app/workspace/budget-rule'

function PageIntro({ label, title, description }: { label: string; title: string; description: string }) {
  return (
    <header className="landing-container site-intro">
      <nav aria-label="Breadcrumb" className="site-breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{label}</span></nav>
      <p className="landing-eyebrow">Discover Ledger / {label}</p>
      <h1>{title}</h1>
      <p className="site-lead">{description}</p>
      <Link to="/register" className="button button--lg button--primary">Create your account <ArrowRight size={17} aria-hidden="true" /></Link>
    </header>
  )
}

export function Features() {
  return (
    <>
      <title>Features | Ledger</title>
      <PageIntro label="Features" title="Everything connected. Nothing lost in the details." description="From the first income entry to your monthly review, Ledger connects everyday records with the plan behind them." />
      <section className="landing-container site-section" aria-labelledby="feature-modules">
        <div className="site-section-title"><p className="landing-eyebrow">Your financial toolkit</p><h2 id="feature-modules">A home for the whole picture.</h2></div>
        <div className="site-card-grid">
          {[
            { Icon: ArrowDownLeft, title: 'Income, in one place', description: 'Record money coming in and filter by date to understand earnings across your selected workspace cycle.' },
            { Icon: ArrowUpRight, title: 'Expenses with context', description: 'Track spending against Needs, Wants, and Debt where your budget rule includes it. Compare records with your saved targets.' },
            { Icon: PiggyBank, title: 'Savings with purpose', description: 'Keep Financial Goals contributions in Savings, separate from Expenses, so your progress has its own place.' },
            { Icon: PieChart, title: 'A budget that adapts', description: 'Choose a preset or custom percentages, then adjust the saved targets to match the plan you actually want to follow.' },
            { Icon: Repeat2, title: 'Recurring contributions', description: 'Configure paid, partial, or unpaid defaults when creating templates. New cycle allotments start together, with shared API-backed tracking.' },
            { Icon: UsersRound, title: 'Workspaces you can share', description: 'Keep finances organized by workspace and grant registered members specific permissions for each module.' },
          ].map(({ Icon, title, description }) => (
            <article key={title} className="landing-feature"><span className="landing-feature-icon"><Icon size={23} aria-hidden="true" /></span><h3>{title}</h3><p>{description}</p></article>
          ))}
        </div>
      </section>
      <section className="landing-how" aria-labelledby="feature-dashboard">
        <div className="landing-container landing-section site-split">
          <div><p className="landing-eyebrow">From records to perspective</p><h2 id="feature-dashboard">A dashboard that connects the dots.</h2><p className="site-copy">Review cash flow, annual comparisons, spending breakdowns, saved-budget progress, and recent activity. Follow dashboard links to the records behind the picture.</p><Link className="landing-text-link" to="/how-it-works">See how it all works <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <ul className="site-checklist">
            <li><Check aria-hidden="true" /> Compare income, expenses, and savings through the year.</li>
            <li><Check aria-hidden="true" /> Filter records by the dates you want to review.</li>
            <li><Check aria-hidden="true" /> Add finance entries directly from dashboard quick actions.</li>
            <li><Check aria-hidden="true" /> Explore chart data in accessible tables.</li>
            <li><Check aria-hidden="true" /> See modules and actions according to workspace access.</li>
          </ul>
        </div>
      </section>
    </>
  )
}

export function HowItWorks() {
  const walkthrough = [
    { title: 'Create an account and a workspace', description: 'Sign up, log in, and create a workspace for the finances you want to organize. Workspaces keep their own records and budget settings.', tip: 'Start with one workspace. Build a routine before adding more.' },
    { title: 'Set an income plan and budget targets', description: 'Choose a budget rule in workspace settings. Your planned income and rule fill the group targets, which you can then edit to fit your priorities.', tip: 'A percentage split is a starting point, not a requirement to spend that amount.' },
    { title: 'Record what comes in and goes out', description: 'Add income, expense, and savings entries with their amounts and dates. Use the dashboard quick-add actions or the individual finance pages.', tip: 'Financial Goals contributions belong in Savings, not Expenses.' },
    { title: 'Configure once, record actuals immediately', description: 'Set default payment or receipt statuses when creating recurring templates, then initialize cycle allotments together. Paid and partial actuals appear immediately in Income, Expenses, or Savings records.', tip: 'Defaults apply only to new allotments. Unpaid items and remaining amounts stay planned. Only actual paid or received amounts count, without duplicating older generated records.' },
    { title: 'Make time for a regular review', description: 'Use dashboard charts, recent activity, and budget progress to understand the period. Filter dates, open the supporting records, and adjust your future plan.', tip: 'Want another perspective? Share the workspace with a registered member.' },
  ]

  return (
    <>
      <title>How it works | Ledger</title>
      <PageIntro label="How it works" title="A simple rhythm for your finances." description="Set a direction, record the everyday, and come back to the bigger picture. Here is how to get started with Ledger." />
      <section className="landing-container site-section" aria-labelledby="walkthrough-title">
        <div className="site-section-title"><p className="landing-eyebrow">Your first steps</p><h2 id="walkthrough-title">From a blank workspace to a clearer view.</h2></div>
        <ol className="site-walkthrough">
          {walkthrough.map(({ title, description, tip }, index) => (
            <li key={title}><span className="site-walkthrough-number">0{index + 1}</span><div><h3>{title}</h3><p>{description}</p><p className="site-tip">{tip}</p></div></li>
          ))}
        </ol>
      </section>
      <section className="landing-container site-related" aria-labelledby="walkthrough-next">
        <h2 id="walkthrough-next">Take a closer look.</h2>
        <div className="site-card-grid site-card-grid-two">
          <Link className="site-related-card" to="/budgeting-guide"><PieChart aria-hidden="true" /><h3>Find your budgeting approach</h3><p>Understand presets, custom percentages, and the difference between plans and actual records.</p><span className="landing-text-link">Read the budgeting guide <ArrowRight size={16} aria-hidden="true" /></span></Link>
          <Link className="site-related-card" to="/shared-workspaces"><UsersRound aria-hidden="true" /><h3>Bring someone into the picture</h3><p>Learn how membership and module permissions work before sharing a workspace.</p><span className="landing-text-link">Explore shared workspaces <ArrowRight size={16} aria-hidden="true" /></span></Link>
        </div>
      </section>
    </>
  )
}

export function BudgetingGuide() {
  return (
    <>
      <title>Budgeting guide | Ledger</title>
      <PageIntro label="Budgeting guide" title="A plan for today. Room for tomorrow." description="A budget gives your income a direction. Ledger offers preset rules and custom splits, with editable targets so the plan can reflect your life." />
      <section className="landing-container site-section" aria-labelledby="budget-groups">
        <div className="site-section-title"><p className="landing-eyebrow">Know your groups</p><h2 id="budget-groups">Different priorities. One connected plan.</h2></div>
        <div className="landing-feature-grid">
          {[
            { title: 'Needs', description: 'Essential spending such as housing, groceries, and utilities. EMI is included in Needs in Ledger.' },
            { title: 'Wants', description: 'Discretionary spending such as dining out, entertainment, and the extras you choose to make room for.' },
            { title: 'Financial Goals', description: 'Contributions toward savings and future priorities. Record these in Savings, not Expenses.' },
            { title: 'Debt', description: 'A separate allocation available in rules that include Debt. Set custom Debt to 0% to omit the separate group.' },
          ].map(({ title, description }) => <article key={title} className="landing-feature"><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>
      <section className="landing-how" aria-labelledby="budget-presets">
        <div className="landing-container landing-section">
          <div className="site-section-title"><p className="landing-eyebrow">Choose a starting point</p><h2 id="budget-presets">The rules available in Ledger.</h2><p className="site-copy">All values below are percentages of planned income, not account balances or personalized recommendations.</p></div>
          <div className="site-table-scroll" role="region" aria-label="Budget rule comparison" tabIndex={0}>
            <table className="site-table">
              <caption>Preset budget allocations by group</caption>
              <thead><tr><th scope="col">Rule</th><th scope="col">Needs</th><th scope="col">Wants</th><th scope="col">Financial Goals</th><th scope="col">Debt</th></tr></thead>
              <tbody>{Object.entries(budgetRules).map(([id, rule]) => <tr key={id}><th scope="row">{id}{id === '50-30-20' && <span className="site-badge">Default</span>}</th><td>{rule.data.needs}%</td><td>{rule.data.wants}%</td><td>{rule.data.savings}%</td><td>{rule.data.debt === undefined ? 'Not included' : `${rule.data.debt}%`}</td></tr>)}</tbody>
            </table>
          </div>
          <aside className="site-callout"><h3>Prefer your own split?</h3><p>Choose Custom percentages in workspace settings. Needs, Wants, Financial Goals, and optional Debt accept up to two decimal places and must total exactly 100%. The saved split is used throughout the workspace.</p></aside>
        </div>
      </section>
      <section className="landing-container landing-section site-split" aria-labelledby="budget-targets">
        <div><p className="landing-eyebrow">Keep the numbers in perspective</p><h2 id="budget-targets">Your plan is not your balance.</h2><p className="site-copy">Ledger keeps recorded money separate from the targets you set. You can compare the two without confusing what you planned with what actually happened.</p></div>
        <div className="site-explain-list">
          <article><h3>Percentage guides</h3><p>Show how your selected rule divides planned income. Changing income, the rule, or a valid custom split fills the targets again.</p></article>
          <article><h3>Saved targets</h3><p>Can be edited after allocation. Budget progress, remaining amounts, and warnings use these saved amounts, including targets set to zero.</p></article>
          <article><h3>Actual records</h3><p>Canonical API records include paid and partial recurring actuals and determine cash flow and balances. Allotted maximums, remaining balances, and budget targets are plans, not deductions.</p></article>
        </div>
      </section>
      <p className="landing-container site-disclaimer">This guide explains Ledger's budgeting tools. It is not financial, investment, or debt-management advice.</p>
    </>
  )
}

export function SharedWorkspaces() {
  return (
    <>
      <title>Shared workspaces | Ledger</title>
      <PageIntro label="Shared workspaces" title="A shared picture. Access on your terms." description="Organize finances together without giving everyone the same controls. Workspace owners decide what each registered member can see and do." />
      <section className="landing-container site-section" aria-labelledby="sharing-steps">
        <div className="site-section-title"><p className="landing-eyebrow">Invite a new perspective</p><h2 id="sharing-steps">Share in three thoughtful steps.</h2></div>
        <ol className="landing-steps site-sharing-steps">
          <li><span className="landing-step-number">01</span><h3>Find a registered member</h3><p>As the workspace owner, open Members and search using the person's full registered email address.</p></li>
          <li><span className="landing-step-number">02</span><h3>Choose their permissions</h3><p>Set access separately for Income, Expenses, Savings, Recurring, and workspace settings.</p></li>
          <li><span className="landing-step-number">03</span><h3>Keep access up to date</h3><p>Edit permissions or remove a member when things change. Only the owner can manage membership or delete the workspace.</p></li>
        </ol>
        <aside className="site-callout"><h3>Access is granted directly</h3><p>Members must already have a Ledger account. Adding a member grants access immediately; Ledger does not send an invitation email or require an acceptance step.</p></aside>
      </section>
      <section className="landing-how" aria-labelledby="sharing-permissions">
        <div className="landing-container landing-section">
          <div className="site-section-title"><p className="landing-eyebrow">Choose the right level of access</p><h2 id="sharing-permissions">Permissions, module by module.</h2><p className="site-copy">These are the permissions an owner can grant, not automatic permissions for every member.</p></div>
          <div className="site-table-scroll" role="region" aria-label="Available workspace permissions" tabIndex={0}>
            <table className="site-table">
              <caption>Available member permissions</caption>
              <thead><tr><th scope="col">Module</th><th scope="col">View</th><th scope="col">Add</th><th scope="col">Edit</th><th scope="col">Delete</th></tr></thead>
              <tbody>
                {['Income', 'Expenses', 'Savings', 'Recurring'].map(module => <tr key={module}><th scope="row">{module}</th><td>Available</td><td>Available</td><td>Available</td><td>Available</td></tr>)}
                <tr><th scope="row">Workspace settings</th><td>Available</td><td>Not available</td><td>Available</td><td>Owner only</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="landing-container landing-section site-split" aria-labelledby="sharing-details">
        <div><p className="landing-eyebrow">Clear boundaries, fewer surprises</p><h2 id="sharing-details">What sharing means in practice.</h2><Link to="/about#faq" className="landing-text-link">More questions? Visit the FAQ <ArrowRight size={16} aria-hidden="true" /></Link></div>
        <div className="site-explain-list">
          <article><h3>Actions include the ability to view</h3><p>Granting Add, Edit, or Delete also grants View for that module. Clearing View clears its other actions.</p></article>
          <article><h3>Dashboard visibility follows access</h3><p>Members see only permitted finance modules. Combined balances and the yearly comparison require View access to Income, Expenses, and Savings.</p></article>
          <article><h3>Recurring plans and actuals have separate controls</h3><p>Recurring Add creates saved allotments; Recurring Edit saves statuses and confirms paid items. Paid and partial actuals immediately appear in records and totals, while unpaid items remain plans. Authorized members share the same API-backed workspace data.</p></article>
        </div>
      </section>
    </>
  )
}

const faqs = [
  { question: 'What can I track with Ledger?', answer: 'Income, expenses, savings contributions, and recurring templates, organized by workspace. Dashboard charts, date filters, and budget progress help you review those records.' },
  { question: 'Where do I start after signing up?', answer: 'Log in and create a workspace. Choose your budget rule, set planned income and targets, then begin adding income, expense, and savings entries.' },
  { question: 'Can I create my own budget split?', answer: 'Yes. Choose Custom percentages in workspace settings. Allocate exactly 100% across Needs, Wants, Financial Goals, and optional Debt, using up to two decimal places. You can also edit the resulting saved amount targets.' },
  { question: 'Are savings counted as expenses?', answer: 'No. Financial Goals contributions belong in Savings. Expense forms and budgets use Needs, Wants, and Debt where the selected rule includes it.' },
  { question: 'When do recurring allotments count toward totals?', answer: 'Paid and partial actuals count as soon as their status is saved or a cycle is created with those defaults. They appear once in the matching Income, Expenses, or Savings records. Unpaid items and remaining balances stay planned. Confirm paid items optionally confirms full payment without adding amounts again. Values are saved to the shared workspace API; planned maximums do not change.' },
  { question: 'How do I share a workspace?', answer: 'The workspace owner can find an existing user by their full registered email on the Members page and grant access immediately. There is no email invitation or acceptance step. Owners can change permissions or remove members later.' },
  { question: 'Why can two members see different dashboard information?', answer: 'Dashboard modules and actions follow workspace permissions. Combined balances and the yearly comparison need View access to all three finance modules. The owner can review and adjust each member\'s permissions.' },
  { question: 'Do my saved records remain after a refresh?', answer: 'Yes. Workspaces, finance entries, and recurring templates are saved through the connected backend API. The app displays loading and request errors rather than treating failed requests as an empty set of records.' },
  { question: 'Does changing a budget target change my recorded balance?', answer: 'No. Targets describe your plan. Recorded cash flow and balances come from canonical API finance entries, including paid and partial recurring actuals, not allotted maximums. Percentage guides do not replace manually saved targets.' },
]

export function About() {
  return (
    <>
      <title>About & FAQ | Ledger</title>
      <PageIntro label="About & FAQ" title="Built around clarity, not complexity." description="Ledger is a personal finance workspace for understanding the everyday and keeping your goals in view. The idea is simple: connect the records, the plan, and the people involved." />
      <section className="landing-container site-section" aria-labelledby="about-purpose">
        <div className="site-section-title"><p className="landing-eyebrow">The idea behind the project</p><h2 id="about-purpose">Perspective is a useful habit.</h2><p className="site-copy">A list of entries tells only part of the story. Ledger brings those entries into a workspace where you can compare them with your budget and reflect on what comes next.</p></div>
        <div className="site-card-grid">
          <article className="landing-feature"><span className="landing-feature-icon"><Layers3 size={23} aria-hidden="true" /></span><h3>Organized by workspace</h3><p>Keep records and budget settings connected to the right workspace, rather than mixing every plan into one view.</p></article>
          <article className="landing-feature"><span className="landing-feature-icon"><ChartNoAxesCombined size={23} aria-hidden="true" /></span><h3>Grounded in your records</h3><p>Understand actual income, spending, and savings while keeping planned amounts clearly separate.</p></article>
          <article className="landing-feature"><span className="landing-feature-icon"><UsersRound size={23} aria-hidden="true" /></span><h3>Thoughtful about sharing</h3><p>Give registered members a useful role with module-level permissions, instead of an all-or-nothing choice.</p></article>
        </div>
      </section>
      <section id="faq" className="landing-how site-faq-section" aria-labelledby="faq-title">
        <div className="landing-container landing-section site-split">
          <div><p className="landing-eyebrow">A few helpful answers</p><h2 id="faq-title">Good questions.<br />Clear answers.</h2><p className="site-copy">Learn what Ledger does today and how its core features work.</p><Link to="/how-it-works" className="landing-text-link">Follow the getting-started guide <ArrowRight size={16} aria-hidden="true" /></Link></div>
          <div className="site-faq-list">
            {faqs.map(({ question, answer }) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          </div>
        </div>
      </section>
    </>
  )
}
