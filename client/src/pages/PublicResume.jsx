import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import ThemeToggle from '../components/layout/ThemeToggle';
import ResumeSheet from '../components/resume/ResumeSheet';
import { getPublicResume } from '../services/resumeApi';

function PublicResume() {
  const { shareId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublicResume(shareId).then((result) => {
      if (active) setData(result.resume.builderData);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [shareId]);

  if (loading) return <div className="grid min-h-screen place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>;
  if (error || !data) return <main className="grid min-h-screen place-content-center px-5 text-center"><h1 className="text-2xl font-bold text-slate-900">Resume unavailable</h1><p className="mt-2 text-slate-600">{error || 'This resume is private or the link has expired.'}</p><Link className="mt-5 font-semibold text-emerald-700 hover:underline" to="/">Go to CareerPilot AI</Link></main>;

  return <main className="min-h-screen bg-slate-100 px-3 py-6 sm:px-6"><div className="mx-auto mb-4 flex max-w-[800px] flex-wrap items-center justify-between gap-3"><Link className="text-sm font-bold text-slate-700" to="/">CareerPilot <span className="text-emerald-700">AI</span></Link><div className="flex items-center gap-2"><ThemeToggle compact /><button type="button" onClick={() => window.print()} className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">Print resume</button></div></div><ResumeSheet data={{ ...data, personalInfo: { ...data.personalInfo }, experience: data.experience || [], education: data.education || [], projects: data.projects || [], skills: data.skills || [], template: data.template || 'modern', accentColor: data.accentColor || '#059669' }} /></main>;
}

export default PublicResume;
