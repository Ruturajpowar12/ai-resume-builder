import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, Code2, LoaderCircle, Search, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getJobMatches } from '../services/jobsApi';

const filters = [
  { id: 'all', label: 'All roles', icon: BriefcaseBusiness },
  { id: 'technical', label: 'Technical', icon: Code2 },
  { id: 'non-technical', label: 'Non-technical', icon: UsersRound },
];

function JobMatches() {
  const { token } = useAuth();
  const [matches, setMatches] = useState([]);
  const [jobCount, setJobCount] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJobMatches(token)
      .then((result) => {
        if (active) {
          setMatches(result.matches || []);
          setJobCount(result.jobCount ?? null);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token]);

  const filteredMatches = useMemo(() => matches.filter(({ job }) => {
    const searchableText = `${job.title} ${job.company}`.toLowerCase();
    return (category === 'all' || (job.category || 'technical') === category)
      && searchableText.includes(search.trim().toLowerCase());
  }), [category, matches, search]);

  const categoryCounts = useMemo(() => matches.reduce((counts, match) => {
    counts[match.job.category || 'technical'] += 1;
    return counts;
  }, { technical: 0, 'non-technical': 0 }), [matches]);

  return (
    <main>
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Verified roles</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Jobs matched to your skills</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Compare your resume skills with technical and non-technical roles. Each match shows the employer’s listed requirements and the skills you already have.</p>
      </header>

      {error && <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950" role="alert">
        <p className="font-semibold">{error}</p>
        {(error.toLowerCase().includes('resume') || error.toLowerCase().includes('skills')) && <Link className="mt-3 inline-block font-semibold text-emerald-800 underline" to="/app/builder/new">Add resume skills</Link>}
      </div>}

      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block sm:max-w-md sm:flex-1">
          <span className="sr-only">Search job title or company</span>
          <Search className="absolute left-3 top-3.5 text-slate-400" size={18} aria-hidden="true" />
          <input className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or company" />
        </label>
        {!loading && !error && <p className="text-sm text-slate-500">Showing {filteredMatches.length} of {jobCount ?? matches.length} verified listings</p>}
      </div>

      <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter job type">
        {filters.map(({ id, label, icon: Icon }) => {
          const count = id === 'all' ? matches.length : categoryCounts[id];
          return <button key={id} type="button" onClick={() => setCategory(id)} aria-pressed={category === id} className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${category === id ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400'}`}>
            <Icon size={16} aria-hidden="true" />{label}<span className={`rounded-full px-2 py-0.5 text-xs ${category === id ? 'bg-white/20' : 'bg-slate-100 text-slate-600'}`}>{count}</span>
          </button>;
        })}
      </div>

      {loading ? <div className="grid min-h-48 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>
        : filteredMatches.length ? <div className="grid gap-4">{filteredMatches.map((match) => <JobCard key={match.job.externalId} match={match} />)}</div>
          : !error && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><BriefcaseBusiness className="mx-auto text-slate-400" /><p className="mt-3 font-semibold text-slate-800">{jobCount === 0 ? 'No verified job listings are loaded' : category !== 'all' && !categoryCounts[category] ? `No verified ${category} roles are loaded yet` : 'No matching jobs found'}</p><p className="mt-1 text-sm text-slate-500">{jobCount === 0 ? 'Load verified listings with npm run seed:jobs from the server folder.' : 'Clear your search or view all role types.'}</p></div>}
    </main>
  );
}

function JobCard({ match }) {
  const { job, matchScore, matchedSkills, missingSkills } = match;
  const category = job.category || 'technical';
  const requiredSkills = [...matchedSkills, ...missingSkills];
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category === 'technical' ? 'bg-blue-50 text-blue-800' : 'bg-violet-50 text-violet-800'}`}>{category === 'technical' ? 'Technical' : 'Non-technical'}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{job.employmentType}</span></div>
          <h2 className="text-lg font-semibold text-slate-950">{job.title}</h2>
          <p className="mt-1 text-sm font-medium text-slate-700">{job.company} · {job.location}</p>
          <p className="mt-1 text-xs text-slate-500">Verified {new Date(job.verifiedAt).toLocaleDateString()} · Source: {job.sourceName}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 px-4 py-2 text-center"><p className="text-2xl font-bold text-emerald-800">{matchScore}%</p><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Skill match</p></div>
      </div>
      {job.description && <p className="mt-4 max-w-4xl text-sm leading-6 text-slate-600">{job.description}</p>}
      <div className="mt-5">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Required skills ({requiredSkills.length})</h3>
        {requiredSkills.length ? <ul className="mt-2 flex flex-wrap gap-2">{requiredSkills.map((skill) => {
          const hasSkill = matchedSkills.includes(skill);
          return <li key={skill} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${hasSkill ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}><Check size={13} aria-hidden="true" />{skill}{hasSkill ? ' · in your resume' : ' · to build'}</li>;
        })}</ul> : <p className="mt-2 text-sm text-slate-500">The listing does not provide a structured skill list.</p>}
      </div>
      <a className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800" href={job.applyUrl} target="_blank" rel="noreferrer">View employer posting <ArrowUpRight size={16} /></a>
    </article>
  );
}

export default JobMatches;
