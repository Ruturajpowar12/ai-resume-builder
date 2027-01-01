import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, LoaderCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getJobMatches } from '../services/jobsApi';

function JobMatches() {
  const { token } = useAuth();
  const [matches, setMatches] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJobMatches(token)
      .then((result) => {
        if (active) setMatches(result.matches || []);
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
    return `${job.title} ${job.company}`.toLowerCase().includes(search.trim().toLowerCase());
  }), [matches, search]);

  return (
    <main>
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Live AI job search</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Jobs matched to your resume</h1>
        <p className="mt-2 max-w-2xl text-slate-600">AI checks live job listings against your resume skills and shows only relevant matches. Results are fetched for this page and are not saved in CareerPilot.</p>
      </header>

      {error && <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950" role="alert"><p className="font-semibold">{error}</p>{(error.toLowerCase().includes('resume') || error.toLowerCase().includes('skills')) && <Link className="mt-3 inline-block font-semibold text-emerald-800 underline" to="/app/builder/new">Add resume skills</Link>}</div>}

      {!loading && !error && <label className="relative mb-5 block sm:max-w-md">
        <span className="sr-only">Search matching job title or company</span>
        <Search className="absolute left-3 top-3.5 text-slate-400" size={18} aria-hidden="true" />
        <input className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search matching title or company" />
      </label>}

      {loading ? <div className="grid min-h-48 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>
        : filteredMatches.length ? <div className="grid gap-4">{filteredMatches.map((match) => <JobCard key={match.job.externalId} match={match} />)}</div>
          : !error && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><BriefcaseBusiness className="mx-auto text-slate-400" /><p className="mt-3 font-semibold text-slate-800">No resume-related jobs found</p><p className="mt-1 text-sm text-slate-500">Try adding more skills to your resume or clearing your search. Live job sources are checked when you reload this page.</p></div>}
    </main>
  );
}

function JobCard({ match }) {
  const { job, matchScore, matchedSkills, missingSkills, requiredSkills, reason } = match;
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">{job.employmentType}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">Source: {job.sourceName}</span></div>
        <h2 className="text-lg font-semibold text-slate-950">{job.title}</h2>
        <p className="mt-1 text-sm font-medium text-slate-700">{job.company} · {job.location}</p>
      </div>
      <div className="rounded-xl bg-emerald-50 px-4 py-2 text-center"><p className="text-2xl font-bold text-emerald-800">{matchScore}%</p><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Skill match</p></div>
    </div>
    {reason && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm leading-5 text-emerald-900">{reason}</p>}
    {job.description && <p className="mt-4 max-w-4xl text-sm leading-6 text-slate-600">{job.description}</p>}
    <div className="mt-5">
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">Skills in this listing</h3>
      {requiredSkills?.length ? <ul className="mt-2 flex flex-wrap gap-2">{requiredSkills.map((skill) => {
        const hasSkill = matchedSkills.includes(skill);
        const needsSkill = missingSkills.includes(skill);
        return <li key={skill} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${hasSkill ? 'bg-emerald-50 text-emerald-800' : needsSkill ? 'bg-amber-50 text-amber-900' : 'bg-slate-100 text-slate-700'}`}><Check size={13} aria-hidden="true" />{skill}{hasSkill ? ' · in your resume' : needsSkill ? ' · to build' : ''}</li>;
      })}</ul> : <p className="mt-2 text-sm text-slate-500">The source did not provide structured skills.</p>}
    </div>
    <a className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800" href={job.applyUrl} target="_blank" rel="noreferrer">View source listing <ArrowUpRight size={16} /></a>
  </article>;
}

export default JobMatches;
