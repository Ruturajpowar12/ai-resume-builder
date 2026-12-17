import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, CircleAlert, LoaderCircle, Sparkles, Target } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { analyzeAts, getAtsReports } from '../services/atsApi';
import { getBuilderResume, saveBuilderResume } from '../services/resumeApi';
import { getProgress } from '../services/progressApi';

function toBuilderData(resume) {
  const current = resume?.builderData?.toObject?.() || resume?.builderData || {};
  const extracted = resume?.extractedData?.toObject?.() || resume?.extractedData || {};
  const personalInfo = { ...(extracted.personalInfo || {}), ...(current.personalInfo?.toObject?.() || current.personalInfo || {}) };
  return {
    personalInfo: { fullName: '', email: '', phone: '', location: '', profession: '', linkedin: '', website: '', photoDataUrl: '', ...personalInfo },
    summary: current.summary || '',
    experience: current.experience?.length ? current.experience.map((entry) => ({ ...entry })) : (extracted.experience || []).map((entry) => ({ ...entry, isCurrent: String(entry.endDate || '').toLowerCase() === 'present' })),
    education: current.education?.length ? current.education.map((entry) => ({ ...entry })) : (extracted.education || []).map((entry) => ({ ...entry })),
    projects: current.projects?.length ? current.projects.map((entry) => ({ ...entry, technologies: entry.technologies || [], url: entry.url || entry.link || '' })) : (extracted.projects || []).map((entry) => ({ ...entry, type: entry.type || 'Project', technologies: entry.technologies || [], url: entry.url || entry.link || '' })),
    skills: [...new Set([...(extracted.skills || []), ...(current.skills || [])])],
    template: current.template || 'modern',
    accentColor: current.accentColor || '#059669',
  };
}

function resumeText(resume) {
  if (!resume) return '';
  const data = toBuilderData(resume);
  const lines = [
    data.personalInfo.fullName,
    data.personalInfo.profession,
    data.personalInfo.email,
    data.personalInfo.phone,
    data.personalInfo.location,
    data.personalInfo.linkedin,
    data.personalInfo.website,
  ].filter(Boolean);
  if (data.summary) lines.push('Professional Summary', data.summary);
  if (data.experience.length) lines.push('Professional Experience', ...data.experience.map((entry) => `${entry.title || ''} ${entry.company || ''}\n${entry.description || ''}`));
  if (data.education.length) lines.push('Education', ...data.education.map((entry) => `${entry.degree || ''} ${entry.fieldOfStudy || ''} ${entry.institution || ''}\n${entry.details || ''}`));
  if (data.projects.length) lines.push('Projects', ...data.projects.map((entry) => `${entry.name || ''}\n${entry.description || ''} ${(entry.technologies || []).join(', ')}`));
  if (data.skills.length) lines.push('Skills', data.skills.join(', '));
  return [resume.rawText, lines.join('\n')].filter(Boolean).join('\n\n').trim();
}

function ScoreGauge({ score }) {
  const degrees = `${score * 3.6}deg`;
  return <div className="mx-auto grid size-44 place-items-center rounded-full" style={{ background: `conic-gradient(#059669 ${degrees}, #e2e8f0 ${degrees})` }} role="progressbar" aria-label="Estimated ATS score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
    <div className="grid size-36 place-content-center rounded-full bg-white text-center"><span className="text-5xl font-bold text-slate-950">{score}</span><span className="mt-1 text-xs font-semibold uppercase tracking-widest text-slate-500">Estimated</span></div>
  </div>;
}

function MetricBar({ label, score }) {
  const safeScore = Number.isFinite(score) ? score : 0;
  return <div><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium text-slate-700">{label}</span><span className="font-semibold text-slate-900">{safeScore}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-[width]" style={{ width: `${safeScore}%` }} /></div></div>;
}

function ATSReport() {
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [resumes, setResumes] = useState([]);
  const [resume, setResume] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [report, setReport] = useState(null);
  const [loadedResumeId, setLoadedResumeId] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [syncingKeyword, setSyncingKeyword] = useState('');
  const [syncStatus, setSyncStatus] = useState('Loading resume data…');
  const [error, setError] = useState('');

  const runAnalysis = useCallback(async (description = jobDescription, role = targetRole) => {
    if (!description.trim()) throw new Error('Paste a job description before running the check.');
    const result = await analyzeAts(resumeId, description, token, role);
    setReport(result.report);
    setSyncStatus(`Synced ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`);
    return result.report;
  }, [jobDescription, resumeId, targetRole, token]);

  useEffect(() => {
    let active = true;
    Promise.all([getProgress(token), getBuilderResume(resumeId, token), getAtsReports(resumeId, token)])
      .then(([progress, result, reportResult]) => {
        if (!active) return;
        setError('');
        const recent = progress.recentResumes || [];
        if (!recent.some((item) => item.id === resumeId)) recent.unshift({ id: resumeId, title: 'Current resume', template: 'modern' });
        setResumes(recent);
        setResume(result.resume);
        const last = reportResult.reports?.at(-1);
        if (last) {
          setReport(last);
          setJobDescription(last.jobDescription || '');
          setTargetRole(last.targetRole || '');
          setSyncStatus('Saved report loaded');
        } else setSyncStatus('Resume data synced');
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
          setSyncStatus('Resume data could not be loaded');
        }
      })
      .finally(() => { if (active) setLoadedResumeId(resumeId); });
    return () => { active = false; };
  }, [resumeId, token]);

  async function handleAnalyze(event) {
    event.preventDefault();
    setAnalyzing(true);
    setError('');
    try { await runAnalysis(); }
    catch (analysisError) { setError(analysisError.message); }
    finally { setAnalyzing(false); }
  }

  async function addMissingSkill(skill) {
    if (!resume || !skill) return;
    setSyncingKeyword(skill);
    setError('');
    setSyncStatus('Saving skill to resume…');
    try {
      const data = toBuilderData(resume);
      if (!data.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) data.skills = [...data.skills, skill].slice(0, 60);
      const saved = await saveBuilderResume(resumeId, data, resume.visibility || 'private', token);
      setResume({ ...resume, builderData: saved.resume.builderData });
      setSyncStatus('Skill saved. Rechecking ATS…');
      await runAnalysis();
    } catch (saveError) {
      setError(saveError.message);
      setSyncStatus('Could not sync resume');
    } finally { setSyncingKeyword(''); }
  }

  const data = toBuilderData(resume || {});
  const content = resumeText(resume);
  const loading = loadedResumeId !== resumeId;

  return <main>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><Link className="text-sm font-medium text-emerald-700 hover:text-emerald-800" to="/app">Back to dashboard</Link><p className="mt-4 text-sm font-semibold uppercase tracking-wider text-emerald-700">ATS readiness</p><h1 className="mt-1 text-3xl font-bold text-slate-950">Resume match analysis</h1></div><p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-medium text-slate-600" role="status">{loading || analyzing || syncingKeyword ? <LoaderCircle className="animate-spin" size={14} /> : <Check size={14} className="text-emerald-700" />}{syncStatus}</p></div>

    {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

    <form onSubmit={handleAnalyze}>
      <section className="mb-5 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Resume<select value={resumeId} onChange={(event) => navigate(`/app/resume/${event.target.value}/ats`)} className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium normal-case text-slate-800"><option value={resumeId}>{resumes.find((item) => item.id === resumeId)?.title || 'Current resume'}</option>{resumes.filter((item) => item.id !== resumeId).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Target role<input value={targetRole} onChange={(event) => setTargetRole(event.target.value)} maxLength={160} placeholder="e.g. Junior React Developer" className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal normal-case text-slate-800" /></label>
        <button type="submit" disabled={loading || analyzing || !jobDescription.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"><Target size={16} />{analyzing ? 'Checking…' : 'Run Check'}</button>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><label htmlFor="job-description" className="text-sm font-semibold text-slate-900">Job description</label><p className="mt-1 text-sm text-slate-500">Paste the role requirements to compare them with your resume.</p><textarea id="job-description" value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} placeholder="Paste responsibilities, qualifications, and required skills…" maxLength={30000} required rows={9} className="mt-4 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /><div className="mt-1 text-right text-xs text-slate-500">{jobDescription.length.toLocaleString()} / 30,000</div></section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-sm font-semibold text-slate-900">Resume content loaded</h2><Link className="text-xs font-semibold text-emerald-700 hover:underline" to={`/app/builder/${resumeId}`}>Edit resume <ArrowRight size={13} className="inline" /></Link></div><p className="mt-1 text-xs text-slate-500">Uses your saved builder data and imported resume text.</p><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-600">{content || 'No resume content found. Add details to your resume before running the check.'}</pre></section>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-live="polite"><div className="mb-5 flex items-center gap-2"><Target size={18} className="text-emerald-700" /><h2 className="font-semibold text-slate-900">Analysis</h2></div>{loading ? <div className="grid min-h-56 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div> : report ? <><ScoreGauge score={report.score} /><p className="mb-5 mt-4 text-center text-xs leading-5 text-slate-500">Estimated guidance based on resume text and the target job description. This is not an employer ATS score.</p><div className="space-y-4 border-t border-slate-100 pt-5"><MetricBar label="Keywords" score={report.keywordScore} /><MetricBar label="Format" score={report.formattingScore} /><MetricBar label="Impact" score={report.impactScore} /></div></> : <div className="grid min-h-56 place-content-center text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Target /></span><p className="mt-4 font-medium text-slate-700">Your estimate will appear here</p><p className="mt-1 text-sm text-slate-500">Paste a job description and run the check.</p></div>}</section>
      </div>
    </form>

    {report && <section className="mt-6"><div className="mb-3"><h2 className="text-lg font-semibold text-slate-900">Recommendations</h2><p className="mt-1 text-sm text-slate-500">Add skills only when they accurately reflect your experience.</p></div><div className="grid gap-4 sm:grid-cols-2">
      <KeywordCard title="Missing keywords" icon={<CircleAlert size={17} />} tone="amber">{report.missingKeywords?.length ? <ul className="mt-3 space-y-2">{report.missingKeywords.map((skill) => <li key={skill} className="flex items-center justify-between gap-2 rounded-lg bg-white p-2.5"><span className="text-sm text-slate-800">{skill}</span><button type="button" onClick={() => addMissingSkill(skill)} disabled={Boolean(syncingKeyword) || data.skills.length >= 60} className="shrink-0 rounded-lg border border-amber-300 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-50 disabled:opacity-50">{syncingKeyword === skill ? 'Saving…' : '+ Add to Skills'}</button></li>)}</ul> : <EmptyText>No missing keywords were found.</EmptyText>}</KeywordCard>
      <KeywordCard title="Found keywords" icon={<Check size={17} />} tone="green">{report.keywordsFound?.length ? <KeywordPills items={report.keywordsFound} /> : <EmptyText>No job description keywords were found in this resume.</EmptyText>}</KeywordCard>
      <KeywordCard title="Formatting" icon={<Target size={17} />} tone="blue">{report.formattingIssues?.length ? <ul className="mt-3 space-y-3">{report.formattingIssues.map((issue) => <li key={issue.code}><p className="text-sm font-semibold text-slate-800">{issue.title}</p><p className="mt-1 text-sm leading-5 text-slate-600">{issue.fix}</p></li>)}</ul> : <EmptyText>No basic formatting issues were detected.</EmptyText>}</KeywordCard>
      <KeywordCard title="Impact tips" icon={<Sparkles size={17} />} tone="violet">{report.impactTips?.length ? <ul className="mt-3 space-y-2">{report.impactTips.map((tip) => <li className="text-sm leading-5 text-slate-700" key={tip}>• {tip}</li>)}</ul> : <EmptyText>Keep experience bullets specific and measurable.</EmptyText>}</KeywordCard>
    </div></section>}
  </main>;
}

function KeywordCard({ title, icon, tone, children }) {
  const colors = { amber: 'bg-amber-50 text-amber-900', green: 'bg-emerald-50 text-emerald-900', blue: 'bg-blue-50 text-blue-900', violet: 'bg-violet-50 text-violet-900' };
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h3 className="flex items-center gap-2 font-semibold text-slate-900"><span className={`grid size-8 place-items-center rounded-lg ${colors[tone]}`}>{icon}</span>{title}</h3>{children}</section>;
}

function KeywordPills({ items }) {
  return <ul className="mt-3 flex flex-wrap gap-2">{items.map((item) => <li className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800" key={item}>{item}</li>)}</ul>;
}

function EmptyText({ children }) {
  return <p className="mt-3 text-sm text-slate-500">{children}</p>;
}

export default ATSReport;
