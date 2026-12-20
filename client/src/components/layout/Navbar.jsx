import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import ThemeToggle from './ThemeToggle';
import { useAuth } from "../../context/useAuth";

function Navbar({ app = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const linkClass = ({ isActive }) => `font-medium transition hover:text-emerald-700 ${isActive ? "text-emerald-700" : "text-slate-600"}`;

  return (
    <>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="border-b border-slate-100 bg-white/90">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4 lg:px-8" aria-label="Main navigation">
        <Link to="/" className="text-xl font-bold tracking-tight text-slate-950">CareerPilot <span className="text-emerald-600">AI</span></Link>
        <div className="hidden items-center gap-4 xl:flex">
          {app ? <><NavLink end to="/app" className={linkClass}>Dashboard</NavLink><NavLink to="/app/builder/new" className={linkClass}>Resume builder</NavLink><NavLink to="/app/jobs" className={linkClass}>Job matches</NavLink><NavLink to="/app/practice" className={linkClass}>Practice</NavLink><NavLink to="/app/report" className={linkClass}>Career report</NavLink><NavLink to="/app/profile" className={linkClass} title={user?.name || 'Profile'}>Profile</NavLink><button type="button" onClick={logout} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700">Sign out</button></> : <><a className="font-medium text-slate-600 hover:text-emerald-700" href="#features">How it works</a><Link className="font-medium text-slate-600 hover:text-emerald-700" to="/login">Sign in</Link><Link className="rounded-full bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700" to="/register">Create account</Link></>}
          <ThemeToggle />
        </div>
        <div className="flex items-center gap-2 xl:hidden">
          <ThemeToggle compact />
          <button type="button" className="grid size-11 place-items-center rounded-lg text-slate-700 hover:bg-slate-100" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation">
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </nav>
      <div id="mobile-navigation" className={`${menuOpen ? 'flex' : 'hidden'} max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-t border-slate-100 px-4 py-4 sm:px-6 xl:hidden`}>
        {app ? <><NavLink end to="/app" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">Dashboard</NavLink><NavLink to="/app/builder/new" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">Resume builder</NavLink><NavLink to="/app/jobs" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">Job matches</NavLink><NavLink to="/app/practice" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">Practice</NavLink><NavLink to="/app/report" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">Career report</NavLink><NavLink to="/app/profile" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50">Profile</NavLink><button type="button" className="mt-2 self-start rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700" onClick={logout}>Sign out</button></> : <><a className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50" href="#features" onClick={() => setMenuOpen(false)}>How it works</a><Link className="rounded-lg px-3 py-3 font-medium text-slate-700 hover:bg-slate-50" to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link><Link className="rounded-lg bg-emerald-600 px-4 py-3 text-center font-semibold text-white hover:bg-emerald-700" to="/register" onClick={() => setMenuOpen(false)}>Create account</Link></>}
      </div>
    </header>
    </>
  );
}

export default Navbar;
