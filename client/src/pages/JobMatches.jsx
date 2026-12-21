import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, LoaderCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getJobMatches } from '../services/jobsApi';

function JobMatches() {
  const { token } = useAuth();
  const [matches, setMatches] = useState([]);
  const [jobCount, setJobCount] = useState(null);
  const [search, setSearch] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [skillSearch, setSkillSearch] = useState('');
  const [appliedSkillSearch, setAppliedSkillSearch] = useState('');
  const [requestVersion, setRequestVersion] = useState(0);
  const [minimumScore, setMinimumScore] = useState('0');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getJobMatches(token, undefined, appliedSkillSearch)
      .then((result) => {
        if (active) {
          setMatches(result.matches || []);
          setJobCount(result.jobCount ?? null);
          setSkillSearch((current) => current || (result.skills || []).join(', '));
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [appliedSkillSearch, requestVersion, token]);

  function handleSkillSearch(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setAppliedSkillSearch(skillSearch.trim());
    setRequestVersion((current) => current + 1);
  }

  const filteredMatches = useMemo(() => matches.filter(({ job, matchScore }) => {
    const searchableText = `${job.title} ${job.company} ${job.location}`.toLowerCase();
    return searchableText.includes(search.toLowerCase())
      && job.location.toLowerCase().includes(locationSearch.trim().toLowerCase())
      && matchScore >= Number(minimumScore);
  }), [locationSearch, matches, minimumScore, search]);

  return (
    <main>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Verified roles</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Jobs matched to your skills</h1>
        <p className="mt-2 max-w-2xl text-slate-600">We compare skills from your latest resume, including skills typed in the builder, against curated listings. Apply links open the employer's posting.</p>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950" role="alert">
          <p className="font-semibold">{error}</p>
          {(error.toLowerCase().includes('resume') || error.toLowerCase().includes('skills')) && <Link className="mt-3 inline-block font-semibold text-emerald-800 underline" to="/app/builder/new">Add resume skills</Link>}
        </div>
      )}

      <form onSubmit={handleSkillSearch} className="mb-4 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm font-medium text-slate-700">
          Match skills
          <input className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal" value={skillSearch} onChange={(event) => setSkillSearch(event.target.value)} placeholder="React, JavaScript, Node.js, MongoDB" maxLength={3000} />
          <span className="mt-1 block text-xs font-normal text-slate-500">Enter any skills separated by commas. Leave the field as-is to use skills from your latest resume.</span>
        </label>
        <button type="submit" className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800">Find skill matches</button>
      </form>

      <div className="mb-2 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search jobs</span>
          <Search className="absolute left-3 top-3.5 text-slate-400" size={18} />
          <input className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, company, or location" />
        </label>
        <label className="flex items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700">
          Minimum match
          <select className="bg-transparent py-3 font-semibold outline-none" value={minimumScore} onChange={(event) => setMinimumScore(event.target.value)}>
            <option value="0">Any</option><option value="50">50%+</option><option value="75">75%+</option>
          </select>
        </label>
      </div>
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 sm:w-fit">
          Location
          <input className="min-w-0 flex-1 bg-transparent py-3 text-sm font-normal outline-none sm:w-56" value={locationSearch} onChange={(event) => setLocationSearch(event.target.value)} placeholder="e.g. Bengaluru, Pune" />
        </label>
        {!loading && !error && <p className="text-xs text-slate-500">Showing {filteredMatches.length} of {jobCount ?? matches.length} verified listings</p>}
      </div>

      {loading ? <div className="grid min-h-48 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>
        : filteredMatches.length ? <div className="grid gap-4">{filteredMatches.map((match) => <JobCard key={match.job.externalId} match={match} />)}</div>
          : !error && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><BriefcaseBusiness className="mx-auto text-slate-400" /><p className="mt-3 font-semibold text-slate-800">{jobCount === 0 ? 'No verified job listings are loaded' : 'No matching jobs found'}</p><p className="mt-1 text-sm text-slate-500">{jobCount === 0 ? 'Load the verified listings with npm run seed:jobs from the server folder.' : 'Clear or broaden your search and location filters, or lower the match filter.'}</p></div>}
    </main>
  );
}

function JobCard({ match }) {
  const { job, matchScore, matchedSkills, missingSkills } = match;
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h2 className="text-lg font-semibold text-slate-950">{job.title}</h2><p className="mt-1 text-sm font-medium text-slate-700">{job.company} · {job.location}</p><p className="mt-1 text-xs text-slate-500">Verified {new Date(job.verifiedAt).toLocaleDateString()} · {job.employmentType}</p></div>
        <div className="rounded-xl bg-emerald-50 px-4 py-2 text-center"><p className="text-2xl font-bold text-emerald-800">{matchScore}%</p><p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Skill match</p></div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <SkillList title="Matched skills" skills={matchedSkills} tone="green" />
        <SkillList title="Skills to build" skills={missingSkills} tone="amber" />
      </div>
      <a className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800" href={job.applyUrl} target="_blank" rel="noreferrer">View employer posting <ArrowUpRight size={16} /></a>
    </article>
  );
}

function SkillList({ title, skills, tone }) {
  return <div><h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">{title}</h3>{skills.length ? <ul className="mt-2 flex flex-wrap gap-2">{skills.map((skill) => <li key={skill} className={`rounded-full px-3 py-1 text-xs font-medium ${tone === 'green' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>{skill}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">None</p>}</div>;
}

export default JobMatches;
