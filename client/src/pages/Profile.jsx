import { useEffect, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getProfile, updateProfile } from '../services/profileApi';

const FIELDS = [
  ['fullName', 'Full name', 'text'],
  ['email', 'Resume contact email', 'email'],
  ['phone', 'Phone', 'tel'],
  ['location', 'Location', 'text'],
  ['profession', 'Profession', 'text'],
  ['linkedin', 'LinkedIn URL', 'url'],
  ['website', 'Portfolio or website', 'url'],
];

function Profile() {
  const { token, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    getProfile(token).then((result) => {
      if (active) setProfile(result.profile);
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [token]);

  function change(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setStatus('');
    try {
      const result = await updateProfile(profile, token);
      setProfile(result.profile);
      updateUser(result.user);
      setStatus('Profile saved.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="grid min-h-72 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>;
  if (!profile) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error || 'Could not load your profile.'}</p>;

  return (
    <main className="mx-auto max-w-3xl">
      <div className="mb-6"><p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Your account</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Profile</h1><p className="mt-2 text-slate-600">Contact details extracted from an imported resume appear here. Review and edit them before using them in a resume.</p></div>
      {error && <p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
      {status && <p className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800" role="status">{status}</p>}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="mb-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">Sign-in email: <strong className="font-semibold text-slate-800">{profile.accountEmail || profile.email}</strong></p>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([field, label, type]) => <label className="block text-sm font-medium text-slate-700" key={field}>{label}<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" type={type} value={profile[field] || ''} onChange={(event) => change(field, event.target.value)} maxLength={field === 'email' ? 254 : 500} /></label>)}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><Link to="/app" className="text-sm font-semibold text-slate-600 hover:text-emerald-700">Back to dashboard</Link><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"><Save size={16} />{saving ? 'Saving...' : 'Save profile'}</button></div>
      </form>
    </main>
  );
}

export default Profile;
