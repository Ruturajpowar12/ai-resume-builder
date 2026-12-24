import { useState } from "react";
import { Link } from "react-router-dom";
import ThemeToggle from "../layout/ThemeToggle";
import { useAuth } from "../../context/useAuth";

function AuthForm({ register = false }) {
  const { login, register: createAccount } = useAuth();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (register) await createAccount(values);
      else await login({ email: values.email, password: values.password });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-8 sm:px-5 sm:py-12">
      <a className="skip-link" href="#auth-form-content">Skip to sign-in form</a>
      <section id="auth-form-content" tabIndex="-1" className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-900/5 sm:p-8 md:p-10">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="text-lg font-bold text-slate-950">CareerPilot <span className="text-emerald-600">AI</span></Link>
          <ThemeToggle />
        </div>
        <h1 className="mt-8 text-3xl font-bold text-slate-950">{register ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-slate-600">{register ? "Start preparing for your next career move." : "Sign in to continue your placement preparation."}</p>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {register && <label className="block text-sm font-medium text-slate-700">Full name<input className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" name="name" value={values.name} onChange={updateField} autoComplete="name" minLength={2} maxLength={80} required /></label>}
          <label className="block text-sm font-medium text-slate-700">Email<input className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" name="email" type="email" value={values.email} onChange={updateField} autoComplete="email" maxLength={254} required /></label>
          <label className="block text-sm font-medium text-slate-700">Password<input className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" name="password" type="password" value={values.password} onChange={updateField} autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} maxLength={128} required /></label>
          {!register && <div className="-mt-2 text-right"><Link className="text-sm font-semibold text-emerald-700 hover:text-emerald-800" to="/forgot-password">Forgot password?</Link></div>}
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <button className="w-full rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={submitting}>
            {submitting ? "Please wait…" : register ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">
          {register ? "Already have an account? " : "New to CareerPilot? "}
          <Link className="font-semibold text-emerald-700 hover:text-emerald-800" to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link>
        </p>
      </section>
    </main>
  );
}

export default AuthForm;
