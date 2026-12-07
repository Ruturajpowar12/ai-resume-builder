import { Globe2, Link2, Mail, MapPin, Phone } from 'lucide-react';

function formatDate(value) {
  if (!value) return '';
  const date = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function ContactDetails({ personalInfo, modern = false }) {
  const contacts = [
    [Mail, personalInfo.email],
    [Phone, personalInfo.phone],
    [MapPin, personalInfo.location],
    [Link2, personalInfo.linkedin, 'LinkedIn'],
    [Globe2, personalInfo.website, 'Portfolio'],
  ];

  return (
    <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-2 ${modern ? 'text-white/95' : 'text-slate-600'}`}>
      {contacts.map(([Icon, value, label]) => value && (
        <span key={label || value} className="inline-flex min-w-0 items-center gap-1.5 break-all text-xs">
          <Icon className="shrink-0" size={13} />
          {label ? <a className="underline" href={value} target="_blank" rel="noreferrer">{label}</a> : value}
        </span>
      ))}
    </div>
  );
}

function ResumeSection({ title, children, accentColor, template }) {
  const sectionTitle = template === 'modern'
    ? 'mb-3 border-l-4 pl-3 text-sm font-bold uppercase tracking-[0.12em]'
    : template === 'classic'
      ? 'mb-3 border-b pb-1 text-sm font-bold uppercase tracking-[0.12em]'
      : 'mb-4 text-xs font-semibold uppercase tracking-[0.2em]';

  return (
    <section className={`break-inside-avoid ${template === 'minimal' ? 'mt-8' : 'mt-6'}`}>
      <h2 className={sectionTitle} style={{ color: accentColor, borderColor: accentColor }}>{title}</h2>
      <div className="text-sm leading-6 text-slate-700">{children}</div>
    </section>
  );
}

function ExperienceEntries({ entries, template }) {
  return <div className={template === 'modern' ? 'space-y-4' : 'space-y-3'}>
    {entries.map((item, index) => (
      <div className={`break-inside-avoid ${template === 'modern' ? 'rounded-lg border border-slate-200 p-4' : ''}`} key={item._id || `${item.company}-${item.title}-${index}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h3 className="font-semibold text-slate-900">{item.title || 'Job title'}{item.company && <span className="font-normal text-slate-600"> · {item.company}</span>}</h3>
          <span className="text-xs text-slate-500">{formatDate(item.startDate)}{item.startDate && ' – '}{item.isCurrent ? 'Present' : formatDate(item.endDate)}</span>
        </div>
        {item.description && <p className="mt-1 whitespace-pre-wrap">{item.description}</p>}
      </div>
    ))}
  </div>;
}

function ProjectEntries({ entries, template, accentColor }) {
  return <div className={template === 'modern' ? 'space-y-4' : 'space-y-3'}>
    {entries.map((item, index) => (
      <div className={`break-inside-avoid ${template === 'modern' ? 'rounded-lg border border-slate-200 p-4' : ''}`} key={item._id || `${item.name}-${index}`}>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="font-semibold text-slate-900">{item.name || 'Project title'}</h3>
          {item.type && <span className="text-xs text-slate-500">{item.type}</span>}
        </div>
        {item.description && <p className="mt-1 whitespace-pre-wrap">{item.description}</p>}
        {item.technologies?.length > 0 && <p className="mt-1 text-xs text-slate-500">{item.technologies.join(' · ')}</p>}
        {item.url && <a className="mt-1 inline-flex text-xs underline" style={{ color: accentColor }} href={item.url} target="_blank" rel="noreferrer">Project link</a>}
      </div>
    ))}
  </div>;
}

function EducationEntries({ entries }) {
  return <div className="space-y-3">
    {entries.map((item, index) => (
      <div key={item._id || `${item.institution}-${item.degree}-${index}`}>
        <div className="flex flex-wrap justify-between gap-x-4">
          <h3 className="font-semibold text-slate-900">{item.degree}{item.fieldOfStudy && ` · ${item.fieldOfStudy}`}</h3>
          <span className="text-xs text-slate-500">{formatDate(item.startDate)}{item.startDate && ' – '}{formatDate(item.endDate)}</span>
        </div>
        {item.institution && <p>{item.institution}</p>}
        {item.details && <p className="mt-1 whitespace-pre-wrap">{item.details}</p>}
      </div>
    ))}
  </div>;
}

function SkillsList({ skills, template, accentColor }) {
  return <div className={template === 'classic' ? 'flex flex-wrap gap-x-2 gap-y-1' : 'flex flex-wrap gap-2'}>
    {skills.map((skill) => template === 'classic'
      ? <span key={skill}>{skill}</span>
      : <span key={skill} className={`rounded-full px-3 py-1 text-xs font-medium ${template === 'minimal' ? 'border' : 'text-white'}`} style={template === 'minimal' ? { color: accentColor, borderColor: `${accentColor}66` } : { backgroundColor: accentColor }}>{skill}</span>)}
  </div>;
}

function ResumeSheet({ data }) {
  const personalInfo = data.personalInfo || {};
  const template = ['classic', 'modern', 'minimal'].includes(data.template) ? data.template : 'modern';
  const accentColor = data.accentColor || '#059669';
  const experience = data.experience || [];
  const education = data.education || [];
  const projects = data.projects || [];
  const skills = data.skills || [];
  const isEmpty = !data.summary && !experience.length && !education.length && !projects.length && !skills.length;

  return (
    <article id="resume-preview" className={`mx-auto min-h-[780px] max-w-[800px] bg-white text-slate-800 shadow-md ${template === 'minimal' ? 'px-9 py-12 sm:px-14' : 'px-7 py-9 sm:px-10 sm:py-11'}`}>
      {template === 'modern' ? (
        <header className="rounded-xl p-6 text-white" style={{ backgroundColor: accentColor }}>
          <h1 className="break-words text-3xl font-bold">{personalInfo.fullName || 'Your Name'}</h1>
          <p className="mt-1 text-lg font-medium text-white/90">{personalInfo.profession || 'Professional title'}</p>
          <ContactDetails personalInfo={personalInfo} modern />
        </header>
      ) : template === 'classic' ? (
        <header className="border-b-2 pb-5 text-center" style={{ borderColor: accentColor }}>
          <h1 className="break-words text-3xl font-bold" style={{ color: accentColor }}>{personalInfo.fullName || 'Your Name'}</h1>
          {personalInfo.profession && <p className="mt-1 text-base font-medium text-slate-700">{personalInfo.profession}</p>}
          <ContactDetails personalInfo={personalInfo} />
        </header>
      ) : (
        <header className="flex items-center gap-5 border-b pb-6" style={{ borderColor: `${accentColor}55` }}>
          {personalInfo.photoDataUrl && <img src={personalInfo.photoDataUrl} alt="Profile" className="size-24 shrink-0 rounded-full border object-cover object-[50%_35%]" style={{ backgroundColor: `${accentColor}33`, borderColor: `${accentColor}66` }} />}
          <div className="min-w-0">
            <h1 className="break-words text-3xl font-bold text-slate-950">{personalInfo.fullName || 'Your Name'}</h1>
            {personalInfo.profession && <p className="mt-1 text-sm font-medium uppercase tracking-wide" style={{ color: accentColor }}>{personalInfo.profession}</p>}
            <ContactDetails personalInfo={personalInfo} />
          </div>
        </header>
      )}

      <div className={template === 'minimal' ? 'mt-2' : ''}>
        {data.summary && <ResumeSection title={template === 'modern' ? 'Career Summary' : 'Professional Summary'} accentColor={accentColor} template={template}><p className="whitespace-pre-wrap">{data.summary}</p></ResumeSection>}
        {experience.length > 0 && <ResumeSection title="Professional Experience" accentColor={accentColor} template={template}><ExperienceEntries entries={experience} template={template} /></ResumeSection>}
        {projects.length > 0 && <ResumeSection title="Projects" accentColor={accentColor} template={template}><ProjectEntries entries={projects} template={template} accentColor={accentColor} /></ResumeSection>}

        {template === 'modern' ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {education.length > 0 && <ResumeSection title="Education" accentColor={accentColor} template={template}><EducationEntries entries={education} /></ResumeSection>}
            {skills.length > 0 && <ResumeSection title="Core Skills" accentColor={accentColor} template={template}><SkillsList skills={skills} template={template} accentColor={accentColor} /></ResumeSection>}
          </div>
        ) : (
          <>
            {education.length > 0 && <ResumeSection title="Education" accentColor={accentColor} template={template}><EducationEntries entries={education} /></ResumeSection>}
            {skills.length > 0 && <ResumeSection title="Skills" accentColor={accentColor} template={template}><SkillsList skills={skills} template={template} accentColor={accentColor} /></ResumeSection>}
          </>
        )}
        {isEmpty && <p className="mt-12 text-center text-sm text-slate-400">Your resume preview will take shape as you add details.</p>}
      </div>
    </article>
  );
}

export default ResumeSheet;
