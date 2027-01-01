import { ArrowRight, BrainCircuit, BriefcaseBusiness, FileText, Target } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "../layout/Navbar";

const features = [
  { icon: FileText, title: "Build your resume", text: "Create a clear, focused resume you can improve over time." },
  { icon: Target, title: "Check ATS readiness", text: "Review job keyword coverage and get practical fixes." },
  { icon: BriefcaseBusiness, title: "Find relevant roles", text: "Search live listings and match them to your resume skills." },
  { icon: BrainCircuit, title: "Practice with purpose", text: "Prepare for aptitude, technical, and coding rounds." },
];

function Hero() {
  return (
    <>
      <Navbar />
      <section id="main-content" tabIndex="-1" className="mx-auto grid max-w-6xl min-w-0 gap-10 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[1.1fr_0.9fr] md:items-center lg:px-8 lg:py-24">
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">From resume to ready</p>
          <h1 className="max-w-2xl break-words text-4xl font-bold leading-tight text-slate-950 sm:text-5xl md:text-6xl">
            Make your next career move with <span className="text-emerald-600">confidence.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Build a stronger resume, understand your job fit, and practice the skills employers ask for in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700">
              Get started <ArrowRight size={18} />
            </Link>
            <Link to="/login" className="rounded-full border border-slate-300 px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-50">
              Sign in
            </Link>
          </div>
        </div>
        <div id="features" className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-900/5">
          <div className="mb-6 flex items-center justify-between">
            <div><p className="text-sm text-slate-500">Your placement toolkit</p><p className="mt-1 text-xl font-semibold text-slate-900">One step at a time</p></div>
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700"><BrainCircuit /></div>
          </div>
          <div className="space-y-3">
            {features.map(({ icon: Icon, title, text }, index) => (
              <div key={title} className="flex gap-4 rounded-2xl bg-slate-50 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700 shadow-sm"><Icon size={20} /></span>
                <div><p className="font-semibold text-slate-900">{index + 1}. {title}</p><p className="mt-1 text-sm leading-5 text-slate-600">{text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default Hero;
