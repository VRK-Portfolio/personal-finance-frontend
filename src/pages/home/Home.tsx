import { ArrowRight, ChartNoAxesCombined, PiggyBank, UsersRound } from 'lucide-react'
import { Link } from 'react-router'

function Home() {
  return (
    <div className="min-h-dvh bg-gray-50 text-gray-950 dark:bg-gray-950 dark:text-gray-50">
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <Link to="/" aria-label="Ledger home">
            <img className="w-28 dark:hidden" src="/logo.png" alt="Ledger" />
            <img className="hidden w-28 dark:block" src="/logo-dark.png" alt="Ledger" />
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/login" className="button button--sm button--tertiary">Sign in</Link>
            <Link to="/register" className="button button--sm button--primary">Get started</Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-8 sm:px-8 sm:py-12">
        <section className="rounded-3xl bg-slate-950 px-6 py-12 text-white sm:px-12 sm:py-16">
          <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-300">Your personal finance workspace</p>
          <h1 className="m-0 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">See the bigger picture.<br /><span className="text-slate-400">Make room for your goals.</span></h1>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">Bring your income, expenses, and savings into one clear view. Plan your budget, track your progress, and share a workspace on your terms.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="button button--md button--primary">Create your account<ArrowRight size={16} aria-hidden="true" /></Link>
            <Link to="/login" className="button button--md button--secondary">Sign in to Ledger</Link>
          </div>
        </section>
        <section aria-labelledby="home-features">
          <div className="mb-5"><p className="app-eyebrow">Built for everyday clarity</p><h2 id="home-features" className="m-0 text-xl font-semibold tracking-tight">One place for your financial picture</h2></div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { Icon: ChartNoAxesCombined, title: "Understand your cash flow", description: "Track earnings and spending, explore your records, and see how your money moves." },
              { Icon: PiggyBank, title: "Plan with purpose", description: "Choose your budget rule, set monthly targets, and track savings toward Financial Goals." },
              { Icon: UsersRound, title: "Share with confidence", description: "Invite registered members and choose exactly what they can view, add, edit, or delete." },
            ].map(({ Icon, title, description }) => <article key={title} className="app-panel">
              <div className="mb-5 flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Icon size={20} aria-hidden="true" /></div>
              <h3 className="app-panel-title">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-gray-500 dark:text-gray-400">{description}</p>
            </article>)}
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-7xl px-5 pb-8 text-xs text-gray-500 dark:text-gray-400 sm:px-8">Ledger &middot; A clearer view of your finances.</footer>
    </div>
  )
}

export default Home
