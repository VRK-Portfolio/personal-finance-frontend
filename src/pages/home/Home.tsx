import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChartNoAxesCombined, Check, CircleCheck, Layers3, PieChart, PiggyBank, Repeat2, SlidersHorizontal, UsersRound, Wallet } from 'lucide-react'
import { Link } from 'react-router'

const features = [
  { Icon: ChartNoAxesCombined, title: 'Make sense of your cash flow', description: 'Bring income, expenses, and savings together. Explore your records and see where your money goes.', label: 'Income & expenses', to: '/features' },
  { Icon: PieChart, title: 'Give every goal a plan', description: 'Choose a budget rule or create your own split. Set monthly targets for needs, wants, savings, and debt.', label: 'Flexible budgets', to: '/budgeting-guide' },
  { Icon: Repeat2, title: 'Make the everyday easier', description: 'Set default payment statuses once and create cycle allotments together. Paid and partial actuals appear immediately in the matching records.', label: 'Recurring contributions', to: '/how-it-works' },
  { Icon: UsersRound, title: 'Get on the same page', description: 'Share a workspace with registered members and choose who can view, add, edit, or delete records.', label: 'Shared workspaces', to: '/shared-workspaces' },
]

const steps = [
  { title: 'Create your workspace', description: 'Give your finances a home with a workspace and your preferred budget rule.' },
  { title: 'Bring your money into view', description: 'Record your income, expenses, and savings. Set targets that fit your priorities.' },
  { title: 'Reflect. Adjust. Keep going.', description: 'Review your dashboard, compare your progress, and make your next move with clarity.' },
]

function Home() {
  return (
    <>
      <title>Ledger | A clearer view of your finances</title>
        <section className="landing-container landing-hero" aria-labelledby="home-title">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow"><span /> A little clarity. A better relationship with money.</p>
            <h1 id="home-title">Your money.<br />Your goals.<br /><span>A clearer picture.</span></h1>
            <p className="landing-intro">Meet Ledger, your personal finance workspace. Understand your spending, build a budget that fits, and make room for what matters.</p>
            <div className="landing-hero-actions">
              <Link to="/register" className="button button--lg button--primary">Create your account <ArrowRight size={18} aria-hidden="true" /></Link>
              <Link to="/features" className="button button--lg button--secondary">Explore Ledger</Link>
            </div>
            <p className="landing-hero-note"><Check size={15} aria-hidden="true" /> Your finances, organized at your pace.</p>
          </div>

          <div className="landing-visual" role="img" aria-label="Ledger brings income, expenses, and savings into one workspace with a monthly plan and shared access. Conceptual product illustration.">
            <div className="landing-visual-orbit" />
            <div className="landing-preview">
              <div className="landing-preview-top"><span className="landing-preview-mark"><Layers3 size={18} /> My workspace</span><span className="landing-preview-status">A fresh perspective</span></div>
              <div className="landing-preview-heading"><span>THE BIG PICTURE</span><strong>More clarity.<br />Less guesswork.</strong></div>
              <div className="landing-money-flow">
                <div><span className="landing-icon landing-icon-green"><ArrowDownLeft size={20} /></span><strong>Income</strong><span>What comes in</span></div>
                <div><span className="landing-icon landing-icon-orange"><ArrowUpRight size={20} /></span><strong>Expenses</strong><span>What goes out</span></div>
                <div><span className="landing-icon landing-icon-blue"><PiggyBank size={20} /></span><strong>Savings</strong><span>What comes next</span></div>
              </div>
              <div className="landing-plan">
                <div className="landing-plan-heading"><span><PieChart size={17} /> A plan with purpose</span><SlidersHorizontal size={16} /></div>
                <div className="landing-plan-bar"><span /><span /><span /><span /></div>
                <div className="landing-plan-legend"><span>Needs</span><span>Wants</span><span>Goals</span><span>Debt</span></div>
                <p>A budget that fits your priorities.</p>
              </div>
              <div className="landing-preview-bottom"><CircleCheck size={16} /><span>One workspace. Your whole financial picture.</span></div>
            </div>
            <div className="landing-floating-note"><span className="landing-icon landing-icon-blue"><UsersRound size={20} /></span><div><strong>Better, together.</strong><span>Shared space. Thoughtful permissions.</span></div></div>
            <span className="landing-illustration-label">A little look at the idea behind Ledger</span>
          </div>
        </section>

        <section className="landing-pillars" aria-label="Your financial essentials">
          <div className="landing-container">
            <p>Less scattered.<br /><strong>More connected.</strong></p>
            <span><Wallet aria-hidden="true" size={20} /> Everyday records</span>
            <span><PieChart aria-hidden="true" size={20} /> Intentional budgets</span>
            <span><PiggyBank aria-hidden="true" size={20} /> Meaningful goals</span>
            <span><UsersRound aria-hidden="true" size={20} /> Shared perspective</span>
          </div>
        </section>

        <section id="features" className="landing-container landing-section" aria-labelledby="home-features">
          <div className="landing-section-heading">
            <div><p className="landing-eyebrow">A place for every part of your finances</p><h2 id="home-features">Big-picture thinking.<br />Everyday tools.</h2></div>
            <p>No more piecing it all together. Keep your records, plans, and progress connected in one workspace.</p>
          </div>
          <div className="landing-feature-grid">
            {features.map(({ Icon, title, description, label, to }) => (
              <article className="landing-feature" key={title}>
                <span className="landing-feature-icon"><Icon size={23} aria-hidden="true" /></span>
                <p className="landing-feature-label">{label}</p>
                <h3>{title}</h3>
                <p>{description}</p>
                <Link className="landing-text-link" to={to}>Explore {label.toLowerCase()} <ArrowRight size={15} aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="landing-how" aria-labelledby="home-how">
          <div className="landing-container landing-section">
            <div className="landing-how-heading"><p className="landing-eyebrow">Small steps. A clearer direction.</p><h2 id="home-how">Start where you are.</h2><p>You don't need a perfect plan. Just a place to begin.</p></div>
            <ol className="landing-steps">
              {steps.map(({ title, description }, index) => (
                <li key={title}><span className="landing-step-number">0{index + 1}</span><h3>{title}</h3><p>{description}</p></li>
              ))}
            </ol>
            <Link className="landing-text-link landing-centered-link" to="/how-it-works">See the full walkthrough <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </section>

    </>
  )
}

export default Home
