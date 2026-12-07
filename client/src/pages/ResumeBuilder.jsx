import { useState } from "react";
import { Download, FileUp, LoaderCircle, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { processResume, uploadResume } from "../services/resumeApi";

const initialDraft = {
  fullName: "",
  email: "",
  headline: "",
  summary: "",
  skills: "",
  education: "",
  projects: "",
  experience: "",
};

function formatEducation(items = []) {
  return items
    .map((item) =>
      [
        item.degree,
        item.fieldOfStudy,
        item.institution,
        [item.startDate, item.endDate].filter(Boolean).join(" - "),
      ]
        .filter(Boolean)
        .join(" | "),
    )
    .join("\n");
}

function formatProjects(items = []) {
  return items
    .map((item) =>
      [item.name, item.description, item.technologies?.join(", ")]
        .filter(Boolean)
        .join(" - "),
    )
    .join("\n\n");
}

function formatExperience(items = []) {
  return items
    .map((item) =>
      [
        item.title,
        item.company,
        [item.startDate, item.endDate].filter(Boolean).join(" - "),
        item.description,
        ...(item.achievements || []),
      ]
        .filter(Boolean)
        .join(" | "),
    )
    .join("\n\n");
}

function SectionField({ label, name, value, onChange, placeholder, rows = 3 }) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <textarea
        className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 font-normal leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
      />
    </label>
  );
}

function ResumeBuilder() {
  const { user, token } = useAuth();
  const [draft, setDraft] = useState({
    ...initialDraft,
    fullName: user?.name || "",
    email: user?.email || "",
  });
  const [resumeId, setResumeId] = useState("");
  const [fileName, setFileName] = useState("");
  const [busyStep, setBusyStep] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  function updateField(event) {
    setDraft((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setStatus("");
    setFileName(file.name);
    try {
      setBusyStep("Uploading resume…");
      const uploaded = await uploadResume(file, token);
      const id = uploaded.resume._id;
      setResumeId(id);

      setBusyStep("Reading resume text…");
      await processResume(id, "parse", token);

      setBusyStep("Finding your experience and skills…");
      const extracted = await processResume(id, "extract", token);
      const data = extracted.resume.extractedData || {};
      setDraft((current) => ({
        ...current,
        skills: (data.skills || []).join(", "),
        education: formatEducation(data.education),
        projects: formatProjects(data.projects),
        experience: formatExperience(data.experience),
      }));
      setStatus(
        "Resume sections are ready to review. Edit any field and the preview updates as you type.",
      );
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setBusyStep("");
      event.target.value = "";
    }
  }

  const skillList = draft.skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
  const canPrint = Object.values(draft).some((value) => value.trim());

  return (
    <main>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">
            Resume workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">
            Build your resume
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Upload an existing resume to extract a starting point, then edit the
            content and review it live.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
        {resumeId && <Link to={`/app/resume/${resumeId}/ats`} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700">Check ATS match</Link>}
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!canPrint || Boolean(busyStep)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={18} />
          Print / save PDF
        </button>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-emerald-700">
          {busyStep ? (
            <LoaderCircle className="animate-spin" size={18} />
          ) : (
            <FileUp size={18} />
          )}
          {busyStep
            ? "Working..."
            : fileName
              ? "Upload another"
              : "Upload PDF or DOCX"}
          <input
            className="sr-only"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleUpload}
            disabled={Boolean(busyStep)}
          />
        </label>
        </div>
      </div>

      {(busyStep || error || status) && (
        <div
          className={`mb-6 rounded-xl px-4 py-3 text-sm ${error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}
          role={error ? "alert" : "status"}
        >
          {busyStep || error || status}
        </div>
      )}
      {resumeId && (
        <p className="mb-5 text-xs text-slate-500">
          Uploaded resume is ready for editing.
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
              <Sparkles size={19} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Resume details</h2>
              <p className="text-sm text-slate-500">
                Your edits appear in the preview instantly.
              </p>
            </div>
          </div>
          <div className="space-y-5">
            <label className="block text-sm font-medium text-slate-700">
              Full name
              <input
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                name="fullName"
                value={draft.fullName}
                onChange={updateField}
                maxLength={100}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Email
              <input
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                name="email"
                type="email"
                value={draft.email}
                onChange={updateField}
                maxLength={254}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Professional headline
              <input
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                name="headline"
                value={draft.headline}
                onChange={updateField}
                placeholder="e.g. MCA graduate focused on full-stack development"
                maxLength={180}
              />
            </label>
            <SectionField
              label="Professional summary"
              name="summary"
              value={draft.summary}
              onChange={updateField}
              placeholder="A short introduction based on your experience and goals..."
              rows={4}
            />
            <SectionField
              label="Skills (comma separated)"
              name="skills"
              value={draft.skills}
              onChange={updateField}
              placeholder="React, Node.js, MongoDB"
              rows={2}
            />
            <SectionField
              label="Education"
              name="education"
              value={draft.education}
              onChange={updateField}
              placeholder="Degree, institution, dates, and relevant details"
            />
            <SectionField
              label="Projects"
              name="projects"
              value={draft.projects}
              onChange={updateField}
              placeholder="Project name, your contribution, and technologies"
              rows={4}
            />
            <SectionField
              label="Experience"
              name="experience"
              value={draft.experience}
              onChange={updateField}
              placeholder="Role, organization, dates, and achievements"
              rows={4}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-slate-200/60 p-4 sm:p-6 xl:sticky xl:top-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Live preview</h2>
              <p className="text-sm text-slate-500">Updates while you edit</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500">
              Resume
            </span>
          </div>
          <article id="resume-preview" className="min-h-[760px] bg-white px-7 py-9 shadow-md sm:px-10 sm:py-11">
            <header className="border-b-2 border-emerald-600 pb-5">
              <h2 className="break-words text-3xl font-bold text-slate-950">
                {draft.fullName || "Your Name"}
              </h2>
              {draft.headline && (
                <p className="mt-1 text-emerald-700">{draft.headline}</p>
              )}
              {draft.email && (
                <p className="mt-2 text-sm text-slate-500">{draft.email}</p>
              )}
            </header>
            {draft.summary && (
              <PreviewSection title="Profile">
                <p className="whitespace-pre-wrap">{draft.summary}</p>
              </PreviewSection>
            )}
            {skillList.length > 0 && (
              <PreviewSection title="Skills">
                <div className="flex flex-wrap gap-2">
                  {skillList.map((skill, index) => (
                    <span
                      className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
                      key={`${skill}-${index}`}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </PreviewSection>
            )}
            {draft.education && (
              <PreviewSection title="Education">
                <p className="whitespace-pre-wrap">{draft.education}</p>
              </PreviewSection>
            )}
            {draft.projects && (
              <PreviewSection title="Projects">
                <p className="whitespace-pre-wrap">{draft.projects}</p>
              </PreviewSection>
            )}
            {draft.experience && (
              <PreviewSection title="Experience">
                <p className="whitespace-pre-wrap">{draft.experience}</p>
              </PreviewSection>
            )}
            {!draft.summary &&
              !draft.education &&
              !draft.projects &&
              !draft.experience &&
              skillList.length === 0 && (
                <p className="mt-12 text-center text-sm text-slate-400">
                  Your resume preview will take shape as you add details.
                </p>
              )}
          </article>
        </section>
      </div>
    </main>
  );
}

function PreviewSection({ title, children }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-widest text-slate-700">
        {title}
      </h3>
      <div className="text-sm leading-6 text-slate-700">{children}</div>
    </section>
  );
}

export default ResumeBuilder;
