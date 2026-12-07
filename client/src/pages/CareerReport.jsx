import { useEffect, useState } from 'react';
import { LoaderCircle, RefreshCw, Route } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { generateCareerReport, getLatestReport } from '../services/reportApi';

function CareerReport() {
  const { token } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getLatestReport(token).then(({ report: latest }) => {
      if (active) setReport(latest);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [token]);

  async function handleGenerate() {
    setGenerating(true);
    setError('');
    try {
      const result = await generateCareerReport(token);
      setReport(result.report);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <main>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Your next steps</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Career readiness report</h1><p className="mt-2 max-w-2xl text-slate-600">A practical plan based on your extracted skills, latest ATS estimate, and completed practice sessions.</p></div>
        <button type="button" onClick={handleGenerate} disabled={generating || loading} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{generating ? <LoaderCircle className="animate-spin" size={18} /> : <RefreshCw size={18} />}{report ? 'Refresh report' : 'Generate report'}</button>
      </div>

      {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}
      {loading ? <div className="grid min-h-48 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>
        : report ? <ReportContent report={report} />
          : <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><Route className="mx-auto text-emerald-700" size={28} /><h2 className="mt-4 font-semibold text-slate-900">Your report is ready to generate</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">Extract skills from a resume to create a roadmap. Completed ATS and practice reports give the coach more evidence to work with.</p></div>}
    </main>
  );
}

function ReportContent({ report }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard title="Resume skills" value={report.inputSummary?.skillCount ?? 0} />
        <SummaryCard title="ATS reports" value={report.inputSummary?.atsReportCount ?? 0} />
        <SummaryCard title="Practice sessions" value={report.inputSummary?.practiceSessionCount ?? 0} />
      </div>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-lg font-semibold text-slate-900">Summary</h2><p className="mt-3 leading-7 text-slate-700">{report.summary}</p></section>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ListCard title="Current strengths" items={report.strengths} tone="green" />
        <ListCard title="Focus areas" items={report.focusAreas} tone="amber" />
      </div>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><div className="flex items-center gap-2"><Route className="text-emerald-700" /><h2 className="text-lg font-semibold text-slate-900">Suggested career roadmap</h2></div><ol className="mt-6 space-y-5">{report.roadmap.map((step, index) => <li key={`${step.timeframe}-${index}`} className="flex gap-4"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-800">{index + 1}</span><div><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">{step.timeframe}</p><p className="mt-1 font-semibold text-slate-900">{step.action}</p>{step.reason && <p className="mt-1 text-sm leading-6 text-slate-600">{step.reason}</p>}</div></li>)}</ol><p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">AI-generated suggestions based only on the available resume and practice evidence. Review them and adapt to your goals.</p></section>
    </>
  );
}

function SummaryCard({ title, value }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p></div>;
}

function ListCard({ title, items, tone }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="font-semibold text-slate-900">{title}</h2>{items?.length ? <ul className="mt-4 space-y-3">{items.map((item) => <li className={`rounded-xl px-4 py-3 text-sm leading-6 ${tone === 'green' ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-950'}`} key={item}>{item}</li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No items were returned for this section.</p>}</section>;
}

export default CareerReport;
