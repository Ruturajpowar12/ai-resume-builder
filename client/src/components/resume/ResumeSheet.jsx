import { Globe2, Link2, Mail, MapPin, Phone } from 'lucide-react';

function formatDate(value) {
  if (!value) return '';
  const date = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function ContactItem({ icon: Icon, children }) {
  return <span className="inline-flex min-w-0 items-center gap-1.5 break-all text-xs">{Icon && <Icon className="shrink-0" size={13} />}<span>{children}</span></span>;
}

function ResumeSection({ title, children, minimal, accentColor }) {
  return <section className="mt-6 break-inside-avoid"><h2 className={`mb-2 border-b pb-1 text-xs font-bold uppercase tracking-[0.16em] ${minimal ? 'border-slate-200' : 'border-slate-200'}`} style={{ color: accentColor }}>{title}</h2><div className="text-sm leading-6 text-slate-700">{children}</div></section>;
}

function ResumeSheet({ data }) {
  const { personalInfo, template, accentColor } = data;
  const minimal = template === 'minimal';
  return (
    <article id="resume-preview" className="mx-auto min-h-[780px] max-w-[800px] bg-white px-7 py-9 text-slate-800 shadow-md sm:px-10 sm:py-11" style={{ '--resume-accent': accentColor }}>
      <header className={`${minimal ? 'border-b-2 pb-5' : 'rounded-xl p-6 text-white'}`} style={minimal ? { borderColor: accentColor } : { backgroundColor: accentColor }}>
        <div className={`flex gap-5 ${minimal ? 'items-start' : 'items-center'}`}>
          {personalInfo.photoDataUrl && <img src={personalInfo.photoDataUrl} alt="Profile" className="size-20 shrink-0 rounded-full border-2 border-white/70 object-cover object-[50%_35%]" style={{ backgroundColor: `${accentColor}33` }} />}
          <div className="min-w-0 flex-1">
            <h1 className={`break-words font-bold ${minimal ? 'text-3xl text-slate-950' : 'text-3xl text-white'}`}>{personalInfo.fullName || 'Your Name'}</h1>
            {personalInfo.profession && <p className={`mt-1 font-medium ${minimal ? 'text-sm uppercase tracking-wide' : 'text-white/90'}`} style={minimal ? { color: accentColor } : undefined}>{personalInfo.profession}</p>}
            <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-2 ${minimal ? 'text-slate-600' : 'text-white/95'}`}>
              {personalInfo.email && <ContactItem icon={Mail}>{personalInfo.email}</ContactItem>}
              {personalInfo.phone && <ContactItem icon={Phone}>{personalInfo.phone}</ContactItem>}
              {personalInfo.location && <ContactItem icon={MapPin}>{personalInfo.location}</ContactItem>}
              {personalInfo.linkedin && <a className="inline-flex items-center gap-1.5 break-all text-xs underline" href={personalInfo.linkedin} target="_blank" rel="noreferrer"><Link2 size={13} />LinkedIn</a>}
              {personalInfo.website && <a className="inline-flex items-center gap-1.5 break-all text-xs underline" href={personalInfo.website} target="_blank" rel="noreferrer"><Globe2 size={13} />Website</a>}
            </div>
          </div>
        </div>
      </header>

      <div className={minimal ? 'mt-5' : 'px-1'}>
        {data.summary && <ResumeSection title="Professional Summary" minimal={minimal} accentColor={accentColor}><p className="whitespace-pre-wrap">{data.summary}</p></ResumeSection>}
        {data.experience.length > 0 && <ResumeSection title="Professional Experience" minimal={minimal} accentColor={accentColor}><div className="space-y-4">{data.experience.map((item) => <div className="break-inside-avoid" key={item._id || `${item.company}-${item.title}`}><div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="font-semibold text-slate-900">{item.title || 'Job title'}{item.company && <span className="font-normal text-slate-600"> · {item.company}</span>}</h3><span className="text-xs text-slate-500">{formatDate(item.startDate)}{item.startDate && ' – '}{item.isCurrent ? 'Present' : formatDate(item.endDate)}</span></div>{item.description && <p className="mt-1 whitespace-pre-wrap">{item.description}</p>}</div>)}</div></ResumeSection>}
        {data.education.length > 0 && <ResumeSection title="Education" minimal={minimal} accentColor={accentColor}><div className="space-y-3">{data.education.map((item) => <div key={item._id || `${item.institution}-${item.degree}`}><div className="flex flex-wrap justify-between gap-x-4"><h3 className="font-semibold text-slate-900">{item.degree}{item.fieldOfStudy && ` · ${item.fieldOfStudy}`}</h3><span className="text-xs text-slate-500">{formatDate(item.startDate)}{item.startDate && ' – '}{formatDate(item.endDate)}</span></div>{item.institution && <p>{item.institution}</p>}{item.details && <p className="mt-1 whitespace-pre-wrap">{item.details}</p>}</div>)}</div></ResumeSection>}
        {data.projects.length > 0 && <ResumeSection title="Projects" minimal={minimal} accentColor={accentColor}><div className="space-y-3">{data.projects.map((item) => <div key={item._id || item.name}><div className="flex flex-wrap items-baseline gap-x-2"><h3 className="font-semibold text-slate-900">{item.name || 'Project title'}</h3>{item.type && <span className="text-xs text-slate-500">{item.type}</span>}</div>{item.description && <p className="mt-1 whitespace-pre-wrap">{item.description}</p>}{item.technologies?.length > 0 && <p className="mt-1 text-xs text-slate-500">{item.technologies.join(' · ')}</p>}{item.url && <a className="mt-1 inline-flex items-center gap-1 text-xs underline" style={{ color: accentColor }} href={item.url} target="_blank" rel="noreferrer">Project link</a>}</div>)}</div></ResumeSection>}
        {data.skills.length > 0 && <ResumeSection title="Skills" minimal={minimal} accentColor={accentColor}><div className="flex flex-wrap gap-2">{data.skills.map((skill) => <span key={skill} className={`rounded-full px-3 py-1 text-xs font-medium ${minimal ? 'border' : 'text-white'}`} style={minimal ? { color: accentColor, borderColor: `${accentColor}66` } : { backgroundColor: accentColor }}>{skill}</span>)}</div></ResumeSection>}
        {!data.summary && !data.experience.length && !data.education.length && !data.projects.length && !data.skills.length && <p className="mt-12 text-center text-sm text-slate-400">Your resume preview will take shape as you add details.</p>}
      </div>
    </article>
  );
}

export default ResumeSheet;
