import { Link } from "react-router-dom";

function NotFound() {
  return (
    <main className="grid min-h-screen place-content-center px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">404</p>
      <h1 className="mt-3 text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">That page is not part of your CareerPilot workspace.</p>
      <Link className="mt-6 font-semibold text-emerald-700" to="/">Return home</Link>
    </main>
  );
}

export default NotFound;
