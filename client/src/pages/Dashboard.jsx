import { useEffect, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Circle, FilePenLine, FileText, LoaderCircle, Target, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getProgress } from '../services/progressApi';
import { deleteResume } from '../services/resumeApi';

function Dashboard() {
  const { token, user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingResumeId, setDeletingResumeId] = useState('');

  useEffect(() => {
    let active = true;
    getProgress(token).then((result) => {
      if (active) setData(result);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [token]);

  async function handleDeleteResume(resume) {
    const confirmed = window.confirm(`Delete "${resume.title}"? This also deletes its practice sessions and career reports. This cannot be undone.`);
    if (!confirmed) return;

    setDeletingResumeId(resume.id);
    setError('');
    try {
      await deleteResume(resume.id, token);
      setData(await getProgress(token));
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setDeletingResumeId('');
    }
  }

  if (loading) return <div className="grid min-h-72 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>;

  return (
    <main>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Placement workspace</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Welcome{user?.name ? `, ${user.name}` : ''}</h1><p className="mt-2 text-slate-600">Keep your preparation moving with a clear next step.</p></div>
        <Link to="/app/builder/new" className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800">Open resume builder <ArrowRight size={17} /></Link>
      </div>

      {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {data && <>
        <section aria-label="Progress metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard icon={FileText} label="Resumes" value={data.metrics.resumeCount} detail="Uploaded to your workspace" />
          <MetricCard icon={Target} label="Estimated ATS score" value={data.metrics.estimatedAtsScore === null ? '—' : `${data.metrics.estimatedAtsScore}%`} detail="From your latest report" />
          <MetricCard icon={CheckCircle2} label="Practice sessions" value={data.metrics.completedPracticeSessions} detail={data.metrics.averagePracticeScore === null ? 'Complete a practice set to score it' : `Average score ${data.metrics.averagePracticeScore}%`} />
          <MetricCard icon={BriefcaseBusiness} label="Top job match" value={data.metrics.latestJobMatchScore === null ? '—' : `${data.metrics.latestJobMatchScore}%`} detail="Based on your extracted skills" />
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-slate-900">Recent resume edits</h2><p className="mt-1 text-sm text-slate-500">Open any resume to continue editing it.</p></div><Link to="/app/builder/new" className="text-sm font-semibold text-emerald-700 hover:underline">Create resume</Link></div>
          {data.recentResumes?.length ? <ul className="mt-4 divide-y divide-slate-100">{data.recentResumes.map((resume) => <li className="flex flex-wrap items-center justify-between gap-3 py-3" key={resume.id}><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><FilePenLine size={18} /></span><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{resume.title}</p><p className="mt-0.5 text-xs capitalize text-slate-500">{resume.profession || `${resume.template} template`} · edited {new Date(resume.updatedAt).toLocaleDateString()}</p></div></div><div className="flex items-center gap-2"><Link to={`/app/builder/${resume.id}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800">Edit <ArrowRight size={14} /></Link><button type="button" onClick={() => handleDeleteResume(resume)} disabled={Boolean(deletingResumeId)} aria-label={`Delete ${resume.title}`} title="Delete resume" className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60">{deletingResumeId === resume.id ? <LoaderCircle className="animate-spin" size={14} /> : <Trash2 size={14} />}<span className="sr-only sm:not-sr-only">Delete</span></button></div></li>)}</ul> : <p className="mt-4 text-sm text-slate-600">Your edited resumes will appear here after the first save.</p>}
        </section>

        <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <h2 className="text-lg font-semibold text-slate-900">Your readiness progress</h2>
            <p className="mt-1 text-sm text-slate-500">Complete each step to build a stronger application.</p>
            <ol className="mt-5 space-y-4">
              <Milestone done={data.milestones.resumeUploaded} title="Upload a resume" description={data.latestResume?.originalName || 'Add a PDF or DOCX file.'} to="/app/builder/new" />
              <Milestone done={data.milestones.skillsExtracted} title="Extract resume skills" description="Review your skills, education, projects, and experience." to={data.latestResume ? `/app/builder/${data.latestResume.id}` : '/app/builder/new'} />
              <Milestone done={data.milestones.atsAnalyzed} title="Check ATS readiness" description="Compare your resume with a target job description." to={data.latestResume ? `/app/resume/${data.latestResume.id}/ats` : '/app/builder/new'} />
              <Milestone done={data.milestones.practiceCompleted} title="Practice for interviews" description="Answer skill-based aptitude, technical, or coding questions." to="/app/practice" />
              <Milestone done={data.milestones.careerReportGenerated} title="Review your career roadmap" description="Get a plan from the evidence in your workspace." to="/app/report" />
            </ol>
          </section>

          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-900">Top verified job matches</h2><Link className="text-sm font-semibold text-emerald-700 hover:underline" to="/app/jobs">See all</Link></div>
              {data.jobMatches.length ? <ul className="mt-4 space-y-3">{data.jobMatches.map((job) => <li className="rounded-xl bg-slate-50 p-4" key={job.externalId}><div className="flex items-start justify-between gap-3"><div><p className="font-semibold text-slate-900">{job.title}</p><p className="mt-1 text-sm text-slate-600">{job.company}</p></div><span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-800">{job.matchScore}%</span></div><a className="mt-2 inline-block text-sm font-medium text-emerald-800 hover:underline" href={job.applyUrl} target="_blank" rel="noreferrer">Employer posting</a></li>)}</ul> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">Extract skills from a resume to see matches from verified listings.</p>}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-900">Recent practice</h2><Link className="text-sm font-semibold text-emerald-700 hover:underline" to="/app/practice">Practice now</Link></div>
              {data.recentPractice.length ? <ul className="mt-4 divide-y divide-slate-100">{data.recentPractice.map((session) => <li className="flex items-center justify-between gap-3 py-3" key={session.id}><div><p className="font-medium capitalize text-slate-800">{session.category}</p><p className="text-xs text-slate-500">{new Date(session.createdAt).toLocaleDateString()}</p></div><span className="text-sm font-semibold text-slate-700">{session.status === 'evaluated' ? `${session.score}%` : 'In progress'}</span></li>)}</ul> : <p className="mt-4 text-sm text-slate-600">Your evaluated practice sessions will appear here.</p>}
            </section>

            {data.latestReport && <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><h2 className="font-semibold text-emerald-950">Latest roadmap</h2><p className="mt-2 text-sm leading-6 text-emerald-900">{data.latestReport.summary}</p><Link className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-emerald-800 hover:underline" to="/app/report">Open report <ArrowRight size={15} /></Link></section>}
          </div>
        </div>
      </>}
    </main>
  );
}

function MetricCard({ icon: Icon, label, value, detail }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-medium text-slate-600">{label}</p><Icon className="text-emerald-700" size={19} /></div><p className="mt-3 text-3xl font-bold text-slate-950">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>;
}

function Milestone({ done, title, description, to }) {
  const Icon = done ? CheckCircle2 : Circle;
  return <li className="flex gap-3"><Icon className={`mt-0.5 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`} size={20} /><div className="min-w-0 flex-1"><Link className="font-medium text-slate-900 hover:text-emerald-800" to={to}>{title}</Link><p className="mt-1 truncate text-sm text-slate-500">{description}</p></div><span className={`text-xs font-semibold ${done ? 'text-emerald-700' : 'text-slate-400'}`}>{done ? 'Done' : 'Next'}</span></li>;
}

export default Dashboard;
