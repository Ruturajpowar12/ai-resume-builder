import { useMemo, useState } from 'react';
import { ArrowLeft, BrainCircuit, Check, ChevronLeft, ChevronRight, Code2, LoaderCircle, RotateCcw, Send, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { evaluatePrepSession, generatePrepQuestions } from '../services/prepApi';

const categories = [
  { id: 'aptitude', title: 'Aptitude', description: 'Logical reasoning and English comprehension', detail: '5 reasoning + 5 comprehension', icon: BrainCircuit },
  { id: 'technical', title: 'Technical', description: 'Computer science and your resume skills', detail: '10 skill-based questions', icon: Sparkles },
  { id: 'coding', title: 'Coding', description: 'Programming problems based on your skills', detail: '10 coding questions', icon: Code2 },
];

function Practice() {
  const { token } = useAuth();
  const [category, setCategory] = useState('technical');
  const [session, setSession] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const answeredCount = useMemo(() => Object.values(answers).filter((answer) => answer.trim()).length, [answers]);
  const activeQuestion = session?.questions[currentQuestion];
  const allAnswered = Boolean(session) && answeredCount === session.questions.length;

  async function startPractice() {
    setBusy(true);
    setError('');
    setReport(null);
    try {
      const result = await generatePrepQuestions(category, token);
      setSession(result);
      setAnswers(Object.fromEntries(result.questions.map((question) => [question.id, ''])));
      setCurrentQuestion(0);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswers() {
    if (!session || !allAnswered) return;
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
    setCurrentQuestion(0);
  }

  function goToQuestion(index) {
    setCurrentQuestion(Math.max(0, Math.min(index, (session?.questions.length || 1) - 1)));
  }

  return (
    <main>
      <Link to="/app" className="mb-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"><ArrowLeft size={16} /> Back to dashboard</Link>
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Placement preparation</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Practice with useful feedback</h1>
        <p className="mt-2 max-w-2xl text-slate-600">Work through one question at a time, track your progress, and review feedback after you submit. Coding answers are reviewed by AI and are not executed.</p>
      </header>

      {error && <p className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}

      {!session && !report && <section>
        <h2 className="mb-4 font-semibold text-slate-900">Choose a practice area</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {categories.map(({ id, title, description, detail, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setCategory(id)} aria-pressed={category === id} className={`rounded-2xl border p-5 text-left transition ${category === id ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-100' : 'border-slate-200 bg-white hover:border-emerald-300'}`}>
              <Icon className="text-emerald-700" size={22} aria-hidden="true" />
              <span className="mt-4 block font-semibold text-slate-900">{title}</span>
              <span className="mt-1 block text-sm leading-5 text-slate-600">{description}</span>
              <span className="mt-3 block text-xs font-semibold uppercase tracking-wide text-emerald-800">{detail}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={startPractice} disabled={busy} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
          {busy ? <LoaderCircle className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {busy ? 'Preparing questions...' : 'Start practice'}
        </button>
      </section>}

      {session && !report && activeQuestion && <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-semibold capitalize text-slate-800">{category} practice</p><p className="mt-1 text-sm text-slate-600">{answeredCount} of {session.questions.length} answered</p></div>
          <button type="button" onClick={resetPractice} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"><ArrowLeft size={16} /> Exit practice</button>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax={session.questions.length} aria-valuenow={answeredCount}>
          <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(answeredCount / session.questions.length) * 100}%` }} />
        </div>
        <nav aria-label="Question navigation" className="flex flex-wrap gap-2">
          {session.questions.map((question, index) => {
            const isAnswered = Boolean(answers[question.id]?.trim());
            const isCurrent = currentQuestion === index;
            return <button key={question.id} type="button" onClick={() => goToQuestion(index)} aria-label={`Question ${index + 1}${isAnswered ? ', answered' : ', unanswered'}`} aria-current={isCurrent ? 'step' : undefined} className={`grid size-10 place-items-center rounded-xl border text-sm font-semibold transition ${isCurrent ? 'border-emerald-700 bg-emerald-700 text-white' : isAnswered ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-300 bg-white text-slate-600 hover:border-emerald-400'}`}>
              {isAnswered && !isCurrent ? <Check size={17} aria-hidden="true" /> : index + 1}
            </button>;
          })}
        </nav>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Question {currentQuestion + 1} of {session.questions.length} | {activeQuestion.topic}</p>
          <h2 className="mt-3 text-lg font-semibold leading-7 text-slate-900">{activeQuestion.prompt}</h2>
          {activeQuestion.choices?.length > 1 ? <fieldset className="mt-5 space-y-2">
            <legend className="sr-only">Answer options</legend>
            {activeQuestion.choices.map((choice) => <label key={choice} className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm transition ${answers[activeQuestion.id] === choice ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}><input type="radio" name={activeQuestion.id} value={choice} checked={answers[activeQuestion.id] === choice} onChange={() => setAnswers((current) => ({ ...current, [activeQuestion.id]: choice }))} />{choice}</label>)}
          </fieldset> : <label className="mt-5 block text-sm font-medium text-slate-700">Your answer<textarea className={`mt-2 min-h-40 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 ${category === 'coding' ? 'font-mono' : ''}`} value={answers[activeQuestion.id] || ''} onChange={(event) => setAnswers((current) => ({ ...current, [activeQuestion.id]: event.target.value }))} maxLength={10000} placeholder={category === 'coding' ? 'Write your solution and explain its complexity...' : 'Write your answer and reasoning...'} /></label>}
        </article>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => goToQuestion(currentQuestion - 1)} disabled={currentQuestion === 0} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft size={18} /> Previous</button>
          {currentQuestion < session.questions.length - 1 ? <button type="button" onClick={() => goToQuestion(currentQuestion + 1)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800">Next question <ChevronRight size={18} /></button> : <button type="button" onClick={submitAnswers} disabled={busy || !allAnswered} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">{busy ? <LoaderCircle className="animate-spin" size={18} /> : <Send size={17} />}{busy ? 'Reviewing answers...' : 'Submit for feedback'}</button>}
        </div>
        {!allAnswered && currentQuestion === session.questions.length - 1 && <p className="text-right text-sm text-slate-600">Answer all {session.questions.length} questions to get your report.</p>}
      </section>}

      {report && <EvaluationReport report={report} onPracticeAgain={resetPractice} onBack={resetPractice} />}
    </main>
  );
}

function EvaluationReport({ report, onPracticeAgain, onBack }) {
  return <section aria-live="polite">
    <div className="rounded-2xl bg-emerald-900 p-6 text-white sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-200">Practice report | {report.category}</p>
      <p className="mt-2 text-4xl font-bold">{report.finalScore}%</p>
      <p className="mt-1 text-sm text-emerald-100">Average answer score</p>
    </div>
    {report.weakAreas?.length > 0 && <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-semibold text-amber-950">Focus areas</h2><ul className="mt-2 flex flex-wrap gap-2">{report.weakAreas.map((area) => <li className="rounded-full bg-white px-3 py-1 text-sm text-amber-900" key={area}>{area}</li>)}</ul></div>}
    <div className="mt-5 space-y-4">{report.evaluations.map((item, index) => <article key={item.questionId} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Question {index + 1}</p><h3 className="mt-2 font-semibold leading-6 text-slate-900">{item.prompt}</h3></div><span className={`rounded-lg px-3 py-1 font-bold ${item.score >= 70 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>{item.score}%</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600"><span className="font-semibold text-slate-800">Your answer: </span>{item.userAnswer}</p><p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{item.feedback}</p></article>)}</div>
    <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"><ArrowLeft size={16} /> Back to practice areas</button><button type="button" onClick={onPracticeAgain} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"><RotateCcw size={16} /> Practice again</button></div>
  </section>;
}

export default Practice;
