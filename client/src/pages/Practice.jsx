import { useState } from 'react';
import { ArrowLeft, BrainCircuit, Code2, LoaderCircle, RotateCcw, Send, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { evaluatePrepSession, generatePrepQuestions } from '../services/prepApi';

const categories = [
  { id: 'aptitude', title: 'Aptitude', description: '5 logical reasoning and 5 English comprehension questions', icon: BrainCircuit },
  { id: 'technical', title: 'Technical', description: '10 questions about computer science and your resume skills', icon: Sparkles },
  { id: 'coding', title: 'Coding', description: '10 coding questions based on your resume skills', icon: Code2 },
];

function Practice() {
  const { token } = useAuth();
  const [category, setCategory] = useState('technical');
  const [session, setSession] = useState(null);
  const [answers, setAnswers] = useState({});
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function startPractice() {
    setBusy(true);
    setError('');
    setReport(null);
    try {
      const result = await generatePrepQuestions(category, token);
      setSession(result);
      setAnswers(Object.fromEntries(result.questions.map((question) => [question.id, ''])));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswers(event) {
    event.preventDefault();
    if (!session || session.questions.some((question) => !answers[question.id]?.trim())) return;

    setBusy(true);
    setError('');
    try {
      const result = await evaluatePrepSession(
        session.sessionId,
        session.questions.map((question) => ({ questionId: question.id, answer: answers[question.id] })),
        token,
      );
      setReport(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function resetPractice() {
    setSession(null);
    setAnswers({});
    setReport(null);
    setError('');
  }

  return (
    <main>
      <Link to="/app" className="mb-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"><ArrowLeft size={16} /> Back to dashboard</Link>
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Placement preparation</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Practice with useful feedback</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Each practice set has 10 questions. Aptitude includes logical reasoning and English comprehension. Technical and coding questions use skills saved in your latest resume, whether typed in the builder or extracted from an upload. Coding answers are reviewed by AI and are not executed.</p>
      </div>

      {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}

      {!session && (
        <section>
          <h2 className="mb-4 font-semibold text-slate-900">Choose a practice area</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {categories.map(({ id, title, description, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setCategory(id)} aria-pressed={category === id} className={`rounded-2xl border p-5 text-left transition ${category === id ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-100' : 'border-slate-200 bg-white hover:border-emerald-300'}`}>
                <Icon className="text-emerald-700" size={22} />
                <span className="mt-4 block font-semibold text-slate-900">{title}</span>
                <span className="mt-1 block text-sm leading-5 text-slate-600">{description}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={startPractice} disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
            {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {busy ? 'Preparing questions…' : 'Generate questions'}
          </button>
        </section>
      )}

      {session && !report && (
        <form onSubmit={submitAnswers} className="space-y-4">
          <div className="mb-5 flex items-center justify-between gap-3"><p className="font-semibold capitalize text-slate-800">{category} practice · {session.questions.length} questions</p><button type="button" onClick={resetPractice} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"><ArrowLeft size={16} /> Back to practice areas</button></div>
          {session.questions.map((question, index) => (
            <section key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Question {index + 1} · {question.topic}</p>
              <h2 className="mt-2 font-semibold leading-6 text-slate-900">{question.prompt}</h2>
              {question.choices?.length > 1 ? (
                <fieldset className="mt-4 space-y-2">
                  <legend className="sr-only">Answer options for question {index + 1}</legend>
                  {question.choices.map((choice) => <label key={choice} className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700 hover:bg-slate-50"><input type="radio" name={question.id} value={choice} checked={answers[question.id] === choice} onChange={() => setAnswers((current) => ({ ...current, [question.id]: choice }))} />{choice}</label>)}
                </fieldset>
              ) : (
                <textarea className={`mt-4 min-h-28 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 ${category === 'coding' ? 'font-mono' : ''}`} value={answers[question.id] || ''} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} maxLength={10000} placeholder={category === 'coding' ? 'Write your solution and explain its complexity…' : 'Write your answer and reasoning…'} required />
              )}
            </section>
          ))}
          <button type="submit" disabled={busy || session.questions.some((question) => !answers[question.id]?.trim())} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Send size={17} />}
            {busy ? 'Reviewing answers…' : 'Submit for feedback'}
          </button>
        </form>
      )}

      {report && <EvaluationReport report={report} onPracticeAgain={resetPractice} onBack={resetPractice} />}
    </main>
  );
}

function EvaluationReport({ report, onPracticeAgain, onBack }) {
  return (
    <section aria-live="polite">
      <div className="rounded-2xl bg-emerald-900 p-6 text-white sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-200">Practice report · {report.category}</p>
        <p className="mt-2 text-4xl font-bold">{report.finalScore}%</p>
        <p className="mt-1 text-sm text-emerald-100">Average answer score</p>
      </div>
      {report.weakAreas?.length > 0 && <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-semibold text-amber-950">Focus areas</h2><ul className="mt-2 flex flex-wrap gap-2">{report.weakAreas.map((area) => <li className="rounded-full bg-white px-3 py-1 text-sm text-amber-900" key={area}>{area}</li>)}</ul></div>}
      <div className="mt-5 space-y-4">{report.evaluations.map((item, index) => <article key={item.questionId} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Question {index + 1}</p><h3 className="mt-2 font-semibold leading-6 text-slate-900">{item.prompt}</h3></div><span className="rounded-lg bg-emerald-50 px-3 py-1 font-bold text-emerald-800">{item.score}%</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600"><span className="font-semibold text-slate-800">Your answer: </span>{item.userAnswer}</p><p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{item.feedback}</p></article>)}</div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"><ArrowLeft size={16} /> Back to practice areas</button>
        <button type="button" onClick={onPracticeAgain} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"><RotateCcw size={16} /> Practice again</button>
      </div>
    </section>
  );
}

export default Practice;
