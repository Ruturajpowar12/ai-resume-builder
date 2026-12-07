import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

function Navbar({ app = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const linkClass = ({ isActive }) => `font-medium transition hover:text-emerald-700 ${isActive ? "text-emerald-700" : "text-slate-600"}`;

  return (
    <header className="border-b border-slate-100 bg-white/90">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 md:px-10" aria-label="Main navigation">
        <Link to="/" className="text-xl font-bold tracking-tight text-slate-950">CareerPilot <span className="text-emerald-600">AI</span></Link>
        <div className="hidden items-center gap-7 md:flex">
          {app ? <><NavLink end to="/app" className={linkClass}>Dashboard</NavLink><NavLink to="/app/builder/new" className={linkClass}>Resume builder</NavLink><NavLink to="/app/jobs" className={linkClass}>Job matches</NavLink><NavLink to="/app/practice" className={linkClass}>Practice</NavLink><NavLink to="/app/report" className={linkClass}>Career report</NavLink><span className="text-sm text-slate-500">{user?.name}</span><button onClick={logout} className="font-medium text-slate-600 hover:text-emerald-700">Sign out</button></> : <><a className="font-medium text-slate-600 hover:text-emerald-700" href="#features">How it works</a><Link className="font-medium text-slate-600 hover:text-emerald-700" to="/login">Sign in</Link><Link className="rounded-full bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700" to="/register">Create account</Link></>}
        </div>
        <button className="rounded-lg p-2 text-slate-700 md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
          {menuOpen ? <X /> : <Menu />}
        </button>
      </nav>
      {menuOpen && <div className="flex flex-col gap-4 border-t border-slate-100 px-6 py-5 md:hidden">{app ? <><Link to="/app" onClick={() => setMenuOpen(false)}>Dashboard</Link><Link to="/app/builder/new" onClick={() => setMenuOpen(false)}>Resume builder</Link><Link to="/app/jobs" onClick={() => setMenuOpen(false)}>Job matches</Link><Link to="/app/practice" onClick={() => setMenuOpen(false)}>Practice</Link><Link to="/app/report" onClick={() => setMenuOpen(false)}>Career report</Link><span className="text-sm text-slate-500">{user?.name}</span><button className="self-start" onClick={logout}>Sign out</button></> : <><a href="#features" onClick={() => setMenuOpen(false)}>How it works</a><Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link><Link to="/register" onClick={() => setMenuOpen(false)}>Create account</Link></>}</div>}
    </header>
  );
}

export default Navbar;
