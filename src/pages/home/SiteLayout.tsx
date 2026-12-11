import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import './home.css'

const siteLinks = [
  { to: '/features', label: 'Features' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/budgeting-guide', label: 'Budgeting guide' },
  { to: '/shared-workspaces', label: 'Shared workspaces' },
  { to: '/about', label: 'About & FAQ' },
]

export default function SiteLayout() {
  const { pathname, hash } = useLocation()
  const contentRef = useRef<HTMLElement>(null)

  useEffect(() => {
    contentRef.current?.focus({ preventScroll: true })
    const anchor = hash ? document.getElementById(hash.slice(1)) : null
    if (anchor) anchor.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="landing">
      <a className="landing-skip" href="#home-content">Skip to content</a>
      <header className="landing-header">
        <nav aria-label="Main navigation" className="landing-container landing-nav">
          <Link to="/" aria-label="Ledger home" className="landing-brand">
            <img className="dark:hidden" src="/logo.png" alt="Ledger" width="118" height="40" />
            <img className="hidden dark:block" src="/logo-dark.png" alt="Ledger" width="118" height="40" />
          </Link>
          <div className="landing-nav-sections">
            {siteLinks.map(({ to, label }) => <NavLink key={to} to={to}>{label}</NavLink>)}
          </div>
          <div className="landing-auth">
            <Link to="/login" className="button button--md button--tertiary">Log in</Link>
            <Link to="/register" className="button button--md button--primary">Sign up <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </nav>
      </header>

      <main id="home-content" tabIndex={-1} ref={contentRef}>
        <Outlet />
        <section className="landing-container landing-cta-wrap" aria-labelledby="home-start">
          <div className="landing-cta">
            <div><p className="landing-eyebrow">Your next chapter starts with clarity</p><h2 id="home-start">Make room for<br />what matters.</h2><p>A clearer view of your finances is a good place to start.</p></div>
            <div className="landing-cta-actions"><Link to="/register" className="button button--lg button--primary">Get started with Ledger <ArrowRight size={18} aria-hidden="true" /></Link><p>Already have an account? <Link to="/login">Log in</Link></p></div>
          </div>
        </section>
      </main>

      <footer className="landing-container landing-footer">
        <div><Link to="/" className="landing-footer-brand">Ledger<span>.</span></Link><p>A clearer view of your finances.</p></div>
        <nav aria-label="Footer navigation">
          <Link to="/">Home</Link>
          {siteLinks.map(({ to, label }) => <Link key={to} to={to}>{label}</Link>)}
          <Link to="/login">Log in</Link><Link to="/register">Sign up</Link>
        </nav>
      </footer>
    </div>
  )
}
