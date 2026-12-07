import { useEffect, useState } from "react";
import { LoaderCircle, Target } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { analyzeAts, getAtsReports } from "../services/atsApi";

function ScoreGauge({ score }) {
  const degrees = `${score * 3.6}deg`;
  return (
    <div
      className="mx-auto grid size-48 place-items-center rounded-full"
      style={{ background: `conic-gradient(#059669 ${degrees}, #e2e8f0 ${degrees})` }}
      role="progressbar"
      aria-label="Estimated ATS score"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={score}
    >
      <div className="grid size-40 place-content-center rounded-full bg-white text-center">
        <span className="text-5xl font-bold text-slate-950">{score}</span>
        <span className="mt-1 text-xs font-semibold uppercase tracking-widest text-slate-500">Estimated</span>
      </div>
    </div>
  );
}

function ATSReport() {
  const { resumeId } = useParams();
  const { token } = useAuth();
  const [jobDescription, setJobDescription] = useState("");
  const [report, setReport] = useState(null);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAtsReports(resumeId, token)
      .then(({ reports }) => {
        if (!active || !reports?.length) return;
        const latestReport = reports[reports.length - 1];
        setReport(latestReport);
        setJobDescription(latestReport.jobDescription || "");
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoadingSaved(false);
      });
    return () => { active = false; };
  }, [resumeId, token]);

  async function handleAnalyze(event) {
    event.preventDefault();
    setAnalyzing(true);
    setError("");
    try {
      const result = await analyzeAts(resumeId, jobDescription, token);
      setReport(result.report);
    } catch (analysisError) {
      setError(analysisError.message);
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <main>
      <div className="mb-8">
        <Link className="text-sm font-medium text-emerald-700 hover:text-emerald-800" to="/app">Back to dashboard</Link>
        <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-emerald-700">ATS readiness</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Compare your resume with a job</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Paste a job description to get an estimated keyword match and practical resume checks.</p>
      </div>

      {error && <p className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" onSubmit={handleAnalyze}>
          <label className="block text-sm font-semibold text-slate-800" htmlFor="job-description">Job description</label>
          <p className="mt-1 text-sm text-slate-500">Paste the role requirements so the estimate can compare relevant terms.</p>
          <textarea
            className="mt-4 min-h-72 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            id="job-description"
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            placeholder="Paste the responsibilities, qualifications, and skills from the job listing..."
            maxLength={30000}
            required
          />
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500"><span>Up to 30,000 characters</span><span>{jobDescription.length.toLocaleString()} / 30,000</span></div>
          <button className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={analyzing || !jobDescription.trim()}>
            {analyzing ? <LoaderCircle size={18} className="animate-spin" /> : <Target size={18} />}
            {analyzing ? "Analyzing..." : report ? "Analyze again" : "Analyze resume"}
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8" aria-live="polite">
          <div className="mb-5 flex items-center justify-center gap-2 text-emerald-700"><Target size={19} /><h2 className="font-semibold text-slate-900">Estimated ATS score</h2></div>
          {loadingSaved ? <div className="grid min-h-56 place-items-center text-slate-500"><LoaderCircle className="animate-spin" /></div> : report ? <><ScoreGauge score={report.score} /><p className="mx-auto mt-5 max-w-sm text-sm leading-6 text-slate-600">This is an estimate based on keyword coverage and basic text checks. It is not a score from an actual applicant tracking system.</p><div className="mt-6 grid grid-cols-2 gap-3"><Metric label="Keywords found" value={report.keywordsFound?.length || 0} /><Metric label="Missing keywords" value={report.missingKeywords?.length || 0} /></div></> : <div className="grid min-h-56 place-content-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><Target /></span><p className="mt-4 font-medium text-slate-700">Your estimate will appear here</p><p className="mt-1 text-sm text-slate-500">Add a job description and run the analysis.</p></div>}
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }) {
  return <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{label}</p></div>;
}

export default ATSReport;
