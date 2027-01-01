import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, Download, FilePlus2, FileUp, ImagePlus, LoaderCircle, Plus, Save, Sparkles, Trash2 } from 'lucide-react';
import ResumeSheet from '../components/resume/ResumeSheet';
import { useAuth } from '../context/useAuth';
import { createBuilderResume, enhanceResumeSection, getBuilderResume, processResume, saveBuilderResume, updateResumeVisibility, uploadResume } from '../services/resumeApi';
import { processProfilePhoto } from '../services/photoService';
import { getProgress } from '../services/progressApi';

const emptyData = (user) => ({
  personalInfo: {
    fullName: user?.profile?.fullName || user?.name || '',
    email: user?.profile?.email || user?.email || '',
    phone: user?.profile?.phone || '',
    location: user?.profile?.location || '',
    profession: user?.profile?.profession || '',
    linkedin: user?.profile?.linkedin || '',
    website: user?.profile?.website || '',
    photoDataUrl: '',
  },
  summary: '', experience: [], education: [], projects: [], skills: [], template: 'modern', accentColor: '#059669',
});

function makeKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}

function migrateExtractedResume(resume, user) {
  const current = resume.builderData?.toObject?.() || resume.builderData || {};
  const extracted = resume.extractedData || {};
  const defaultPersonal = emptyData(user).personalInfo;
  const extractedPersonal = extracted.personalInfo || {};
  const currentPersonal = current.personalInfo || {};
  const personalInfo = { ...defaultPersonal };
  for (const field of Object.keys(defaultPersonal)) {
    personalInfo[field] = currentPersonal[field] || extractedPersonal[field] || defaultPersonal[field];
  }
  return {
    ...current,
    summary: current.summary || '',
    skills: current.skills?.length ? current.skills : extracted.skills || [],
    education: current.education?.length ? current.education : (extracted.education || []).map((item) => ({ ...item, _key: makeKey() })),
    projects: current.projects?.length ? current.projects : (extracted.projects || []).map((item) => ({ ...item, type: 'Personal project', url: item.link || '', _key: makeKey() })),
    experience: current.experience?.length ? current.experience : (extracted.experience || []).map((item) => ({ ...item, isCurrent: item.endDate?.toLowerCase() === 'present', _key: makeKey() })),
    personalInfo,
  };
}

function normalizeData(value, user) {
  const fallback = emptyData(user);
  return {
    ...fallback,
    ...(value || {}),
    personalInfo: { ...fallback.personalInfo, ...(value?.personalInfo || {}) },
    experience: (value?.experience || []).map((item) => ({ ...item, _key: item._id || item._key || makeKey() })),
    education: (value?.education || []).map((item) => ({ ...item, _key: item._id || item._key || makeKey() })),
    projects: (value?.projects || []).map((item) => ({ ...item, technologies: item.technologies || [], _key: item._id || item._key || makeKey() })),
    skills: value?.skills || [],
  };
}

function readLocalDraft(key) {
  try {
    const draft = JSON.parse(window.localStorage.getItem(key) || 'null');
    return draft?.data && typeof draft.data === 'object' ? draft : null;
  } catch {
    return null;
  }
}

function clearLocalDraftIfUnchanged(key, snapshot) {
  try {
    if (window.localStorage.getItem(key) === snapshot) window.localStorage.removeItem(key);
  } catch {
    // A successful server save should not be reported as failed if browser storage is unavailable.
  }
}

function hasSummaryContext(data) {
  return Boolean(data.personalInfo.profession || data.skills.length || data.experience.length || data.education.length || data.projects.length);
}

function getSummaryContext(data) {
  return { profession: data.personalInfo.profession, skills: data.skills, experience: data.experience, education: data.education, projects: data.projects };
}

function hasEntryContext(item, fields) {
  return fields.some((field) => Array.isArray(item[field]) ? item[field].length > 0 : Boolean(String(item[field] || '').trim()));
}

function ResumeBuilder() {
  const { resumeId: routeResumeId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const createPromise = useRef(null);
  const saveQueue = useRef(Promise.resolve());
  const autoSaveTimer = useRef(null);
  const [resumeId, setResumeId] = useState(routeResumeId === 'new' ? '' : routeResumeId);
  const [data, setData] = useState(() => emptyData(user));
  const [skillsInput, setSkillsInput] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [shareId, setShareId] = useState('');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (routeResumeId === 'new') {
          if (!createPromise.current) {
            createPromise.current = (async () => {
              const progress = await getProgress(token);
              const latestResume = progress.recentResumes?.[0];
              if (latestResume) return { resume: { _id: latestResume.id } };
              return createBuilderResume(token);
            })();
          }
          const result = await createPromise.current;
          if (!active) return;
          createPromise.current = null;
          setResumeId(result.resume._id);
          navigate(`/app/builder/${result.resume._id}`, { replace: true });
          return;
        }
        const result = await getBuilderResume(routeResumeId, token);
        if (!active) return;
        const draftKey = `careerpilot:resume-draft:${user?._id || user?.id || 'user'}:${routeResumeId}`;
        const localDraft = readLocalDraft(draftKey);
        const source = migrateExtractedResume(result.resume, user);
        const loadedData = normalizeData(localDraft?.data || source, user);
        setData(loadedData);
        setSkillsInput(loadedData.skills.join(', '));
        setVisibility(result.resume.visibility || 'private');
        setShareId(result.resume.publicShareId || '');
        if (localDraft) setStatus('Recovered your latest changes from this browser. Saving them now…');
        setResumeId(routeResumeId);
        setReady(true);
      } catch (loadError) {
        if (active) setError(loadError.message);
        createPromise.current = null;
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [navigate, routeResumeId, token, user]);

  useEffect(() => {
    if (!ready || !resumeId) return undefined;
    const draftKey = `careerpilot:resume-draft:${user?._id || user?.id || 'user'}:${resumeId}`;
    const snapshot = JSON.stringify({ data, visibility });
    let draftStored = true;
    try {
      window.localStorage.setItem(draftKey, snapshot);
    } catch {
      draftStored = false;
    }

    autoSaveTimer.current = window.setTimeout(async () => {
      autoSaveTimer.current = null;
      if (!draftStored) setError('Browser recovery storage is full. Your latest changes may not recover if you leave before saving.');
      setSaving(true);
      try {
        const saveTask = saveQueue.current.catch(() => {}).then(() => saveBuilderResume(resumeId, data, visibility, token));
        saveQueue.current = saveTask;
        const result = await saveTask;
        clearLocalDraftIfUnchanged(draftKey, snapshot);
        setShareId(result.shareId || '');
        setStatus('All changes saved.');
        setError('');
      } catch (saveError) {
        setError(saveError.message);
      } finally {
        setSaving(false);
      }
    }, 750);
    return () => {
      if (autoSaveTimer.current !== null) window.clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = null;
    };
  }, [data, ready, resumeId, token, user, visibility]);

  function updatePersonal(field, value) {
    setData((current) => ({ ...current, personalInfo: { ...current.personalInfo, [field]: value } }));
  }

  function updateEntry(section, index, field, value) {
    setData((current) => ({
      ...current,
      [section]: current[section].map((item, itemIndex) => itemIndex === index
        ? { ...item, [field]: value, ...(field === 'isCurrent' && value ? { endDate: '' } : {}) }
        : item),
    }));
  }

  function addEntry(section, fields) {
    setData((current) => ({ ...current, [section]: [...current[section], { ...fields, _key: makeKey() }] }));
  }

  function removeEntry(section, index) {
    setData((current) => ({ ...current, [section]: current[section].filter((_item, itemIndex) => itemIndex !== index) }));
  }

  async function saveNow(nextVisibility = visibility) {
    if (!resumeId) return null;
    if (autoSaveTimer.current !== null) window.clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = null;
    setSaving(true);
    setError('');
    try {
      const saveTask = saveQueue.current.catch(() => {}).then(() => saveBuilderResume(resumeId, data, nextVisibility, token));
      saveQueue.current = saveTask;
      const result = await saveTask;
      setVisibility(nextVisibility);
      setShareId(result.shareId || '');
      setStatus('All changes saved.');
      return result;
    } catch (saveError) {
      setError(saveError.message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function toggleSharing() {
    const nextVisibility = visibility === 'public' ? 'private' : 'public';
    if (!resumeId) return;
    if (autoSaveTimer.current !== null) window.clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = null;
    setSaving(true);
    setError('');
    try {
      await saveQueue.current.catch(() => {});
      const result = await updateResumeVisibility(resumeId, nextVisibility, token);
      setVisibility(result.visibility);
      setShareId(result.shareId || '');
      setStatus(nextVisibility === 'public'
        ? 'Your resume is public. Copy the share link below.'
        : 'Your resume is private. The old public link has been revoked.');
    } catch (sharingError) {
      setError(sharingError.message);
    } finally {
      setSaving(false);
    }
  }

  async function createAnotherResume() {
    if (busyAction || saving) return;
    setBusyAction('create');
    setError('');
    try {
      const saved = await saveNow();
      if (!saved) return;
      const result = await createBuilderResume(token);
      navigate(`/app/builder/${result.resume._id}`);
    } catch (createError) {
      setError(createError.message);
    } finally {
      setBusyAction('');
    }
  }

  async function handleEnhance(section, content, entryIndex = null, field = 'summary') {
    if (!content || (typeof content === 'string' && !content.trim())) return;
    const actionKey = entryIndex === null ? section : `${section}-${entryIndex}`;
    setBusyAction(actionKey);
    setError('');
    try {
      const resumeContext = {
        profession: data.personalInfo.profession,
        summary: data.summary,
        skills: data.skills,
        experience: data.experience,
        education: data.education,
        projects: data.projects,
      };
      const result = await enhanceResumeSection(resumeId, section, content, token, resumeContext);
      if (section === 'summary') setData((current) => ({ ...current, summary: result.improvement.improvedContent }));
      else if (section === 'skills') {
        const skills = result.improvement.improvedContent.split(/[,\n]/).map((skill) => skill.trim()).filter(Boolean);
        setData((current) => ({ ...current, skills }));
        setSkillsInput(skills.join(', '));
      } else updateEntry(section, entryIndex, field, result.improvement.improvedContent);
      setStatus('AI improvement added. Review it before sharing your resume.');
    } catch (enhanceError) {
      setError(enhanceError.message);
    } finally {
      setBusyAction('');
    }
  }

  async function handlePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusyAction('photo');
    setError('');
    try {
      const result = await processProfilePhoto(file);
      updatePersonal('photoDataUrl', result.dataUrl);
      setStatus(result.backgroundRemoved
        ? 'Photo centered and plain background made transparent.'
        : 'Photo centered. Transparent PNG/WebP backgrounds are preserved.');
    } catch (photoError) {
      setError(photoError.message);
    } finally {
      setBusyAction('');
      event.target.value = '';
    }
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusyAction('import');
    setError('');
    try {
      const uploaded = await uploadResume(file, token);
      const id = uploaded.resume._id;
      await processResume(id, 'parse', token);
      await processResume(id, 'extract', token);
      navigate(`/app/builder/${id}`);
    } catch (importError) {
      setError(importError.message);
    } finally {
      setBusyAction('');
      event.target.value = '';
    }
  }

  async function copyShareLink() {
    if (!shareId) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/share/${shareId}`);
      setStatus('Public link copied.');
    } catch {
      setError('Could not copy the link. Select and copy it from the field.');
    }
  }

  if (loading) return <div className="grid min-h-72 place-items-center text-emerald-700"><LoaderCircle className="animate-spin" /></div>;
  if (error && !ready) return <div className="rounded-xl bg-red-50 p-5 text-sm text-red-800" role="alert">{error}</div>;

  const sharingUrl = shareId ? `${window.location.origin}/share/${shareId}` : '';

  return (
    <main>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Resume workspace</p><h1 className="mt-2 text-3xl font-bold text-slate-950">Build your resume</h1><p className="mt-2 max-w-2xl text-slate-600">Edit structured sections and watch the preview update. Changes save automatically.</p></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => saveNow()} disabled={!resumeId || Boolean(busyAction) || saving} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50">{saving ? <LoaderCircle className="animate-spin" size={16} /> : <Save size={16} />}Save now</button>
          <button type="button" onClick={createAnotherResume} disabled={Boolean(busyAction) || saving} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"><FilePlus2 size={16} />New resume</button>
          <LinkButton href={resumeId ? `/app/resume/${resumeId}/ats` : undefined} disabled={!resumeId} label="Check ATS" />
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={16} /> Download / print</button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"><FileUp size={16} />Import resume<input type="file" className="sr-only" accept=".pdf,.docx,.jpg,.jpeg,.png,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png,image/webp" onChange={handleImport} disabled={Boolean(busyAction)} /></label>
        </div>
      </div>

      {(busyAction || error || status || saving) && <div className={`mb-5 rounded-xl px-4 py-3 text-sm ${error ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'}`} role={error ? 'alert' : 'status'}>{error || (busyAction === 'photo' ? 'Centering and processing photo…' : busyAction === 'import' ? 'Reading and extracting resume…' : busyAction === 'create' ? 'Saving this resume and creating another…' : saving ? 'Saving changes…' : status)}</div>}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div><p className="font-semibold text-slate-900">Live sharing</p><p className="mt-1 text-xs text-slate-500">Your resume is private until you turn public sharing on.</p></div>
        <button type="button" role="switch" aria-checked={visibility === 'public'} onClick={toggleSharing} disabled={saving} className={`rounded-full px-4 py-2 text-sm font-semibold ${visibility === 'public' ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{visibility === 'public' ? 'Public · turn off' : 'Private · make public'}</button>
        {sharingUrl && <div className="flex w-full gap-2"><input className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-600" aria-label="Public resume URL" readOnly value={sharingUrl} /><button type="button" onClick={copyShareLink} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"><Copy size={14} />Copy</button></div>}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-5">
          <Panel title="Personal information" description="Use links that employers can open.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Full name" value={data.personalInfo.fullName} onChange={(value) => updatePersonal('fullName', value)} maxLength={100} />
              <TextInput label="Email" type="email" value={data.personalInfo.email} onChange={(value) => updatePersonal('email', value)} maxLength={254} />
              <TextInput label="Phone" value={data.personalInfo.phone} onChange={(value) => updatePersonal('phone', value)} maxLength={40} />
              <TextInput label="Location" value={data.personalInfo.location} onChange={(value) => updatePersonal('location', value)} maxLength={120} />
              <TextInput label="Profession" value={data.personalInfo.profession} onChange={(value) => updatePersonal('profession', value)} maxLength={160} placeholder="MCA graduate · Full-stack developer" />
              <TextInput label="LinkedIn URL" type="url" value={data.personalInfo.linkedin} onChange={(value) => updatePersonal('linkedin', value)} maxLength={500} />
              <TextInput label="Website URL" type="url" value={data.personalInfo.website} onChange={(value) => updatePersonal('website', value)} maxLength={500} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              {data.personalInfo.photoDataUrl && <img className="size-16 rounded-full border border-slate-200 object-cover object-[50%_35%]" style={{ background: `${data.accentColor}33` }} src={data.personalInfo.photoDataUrl} alt="Profile preview" />}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><ImagePlus size={16} />{data.personalInfo.photoDataUrl ? 'Replace photo' : 'Add photo'}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} disabled={Boolean(busyAction)} /></label>
              {data.personalInfo.photoDataUrl && <button type="button" className="text-sm text-slate-500 underline" onClick={() => updatePersonal('photoDataUrl', '')}>Remove photo</button>}
              <p className="max-w-xs text-xs leading-5 text-slate-500">Square center crop; plain-color edge backgrounds are removed in your browser. Transparent PNG/WebP stays transparent.</p>
            </div>
          </Panel>

          <Panel title="Professional summary" description="A short overview of your focus and experience.">
            <TextArea value={data.summary} onChange={(value) => setData((current) => ({ ...current, summary: value }))} rows={4} maxLength={5000} placeholder="Summarize your experience, strengths, and goals." />
            <EnhanceButton busy={busyAction === 'summary'} disabled={Boolean(busyAction) || (!data.summary.trim() && !hasSummaryContext(data))} onClick={() => handleEnhance('summary', data.summary.trim() ? data.summary : getSummaryContext(data))} label={data.summary.trim() ? 'AI Enhance' : 'Generate with AI'} />
          </Panel>

          <Panel title="Professional experience" description="Add multiple roles and mark your current position.">
            <div className="space-y-4">{data.experience.map((item, index) => <div key={item._id || item._key} className="rounded-xl border border-slate-200 p-4"><EntryHeader title={`Role ${index + 1}`} onRemove={() => removeEntry('experience', index)} /><div className="grid gap-3 sm:grid-cols-2"><TextInput label="Company" value={item.company} onChange={(value) => updateEntry('experience', index, 'company', value)} /><TextInput label="Job title" value={item.title} onChange={(value) => updateEntry('experience', index, 'title', value)} /><TextInput label="Start date" placeholder="e.g., Jul 2023" value={item.startDate} onChange={(value) => updateEntry('experience', index, 'startDate', value)} /><TextInput label="End date" placeholder="e.g., Mar 2026" value={item.endDate} onChange={(value) => updateEntry('experience', index, 'endDate', value)} disabled={item.isCurrent} /></div><label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={item.isCurrent} onChange={(event) => updateEntry('experience', index, 'isCurrent', event.target.checked)} />I currently work here</label><TextArea className="mt-3" label="Job description and achievements" value={item.description} onChange={(value) => updateEntry('experience', index, 'description', value)} rows={4} maxLength={5000} /><EnhanceButton busy={busyAction === `experience-${index}`} disabled={Boolean(busyAction) || (!item.description.trim() && !hasEntryContext(item, ['company', 'title', 'startDate', 'endDate']))} onClick={() => handleEnhance('experience', item.description.trim() ? item.description : item, index, 'description')} label={item.description.trim() ? 'Enhance with AI' : 'Generate with AI'} /></div>)}</div>
            <AddButton onClick={() => addEntry('experience', { company: '', title: '', startDate: '', endDate: '', isCurrent: false, description: '' })} label="Add experience" />
          </Panel>

          <Panel title="Education" description="Include your degree, institute, and dates.">
            <div className="space-y-4">{data.education.map((item, index) => <div key={item._id || item._key} className="rounded-xl border border-slate-200 p-4"><EntryHeader title={`Education ${index + 1}`} onRemove={() => removeEntry('education', index)} /><div className="grid gap-3 sm:grid-cols-2"><TextInput label="Institute" value={item.institution} onChange={(value) => updateEntry('education', index, 'institution', value)} /><TextInput label="Degree" value={item.degree} onChange={(value) => updateEntry('education', index, 'degree', value)} /><TextInput label="Field of study" value={item.fieldOfStudy} onChange={(value) => updateEntry('education', index, 'fieldOfStudy', value)} /><TextInput label="Start date" placeholder="e.g., Jun 2020" value={item.startDate} onChange={(value) => updateEntry('education', index, 'startDate', value)} /><TextInput label="End date" placeholder="e.g., Mar 2023" value={item.endDate} onChange={(value) => updateEntry('education', index, 'endDate', value)} /></div><TextArea className="mt-3" label="Academic details" value={item.details} onChange={(value) => updateEntry('education', index, 'details', value)} rows={2} maxLength={2000} /><EnhanceButton busy={busyAction === `education-${index}`} disabled={Boolean(busyAction) || (!item.details.trim() && !hasEntryContext(item, ['institution', 'degree', 'fieldOfStudy', 'startDate', 'endDate']))} onClick={() => handleEnhance('education', item.details.trim() ? item.details : item, index, 'details')} label={item.details.trim() ? 'Enhance with AI' : 'Generate with AI'} /></div>)}</div>
            <AddButton onClick={() => addEntry('education', { institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', details: '' })} label="Add education" />
          </Panel>

          <Panel title="Projects" description="Describe your contribution, project type, and technologies.">
            <div className="space-y-4">{data.projects.map((item, index) => <div key={item._id || item._key} className="rounded-xl border border-slate-200 p-4"><EntryHeader title={`Project ${index + 1}`} onRemove={() => removeEntry('projects', index)} /><div className="grid gap-3 sm:grid-cols-2"><TextInput label="Project title" value={item.name} onChange={(value) => updateEntry('projects', index, 'name', value)} /><TextInput label="Project type" value={item.type} onChange={(value) => updateEntry('projects', index, 'type', value)} placeholder="Academic, personal, open source" /><TextInput label="Project URL" type="url" value={item.url} onChange={(value) => updateEntry('projects', index, 'url', value)} placeholder="https://github.com/you/project" /><TextInput label="Technologies (comma separated)" value={(item.technologies || []).join(', ')} onChange={(value) => updateEntry('projects', index, 'technologies', value.split(',').map((part) => part.trim()).filter(Boolean))} /></div><TextArea className="mt-3" label="Project description" value={item.description} onChange={(value) => updateEntry('projects', index, 'description', value)} rows={3} maxLength={5000} /><EnhanceButton busy={busyAction === `projects-${index}`} disabled={Boolean(busyAction) || (!item.description.trim() && !hasEntryContext(item, ['name', 'type', 'technologies']))} onClick={() => handleEnhance('projects', item.description.trim() ? item.description : item, index, 'description')} label={item.description.trim() ? 'Enhance with AI' : 'Generate with AI'} /></div>)}</div>
            <AddButton onClick={() => addEntry('projects', { name: '', type: '', description: '', technologies: [], url: '' })} label="Add project" />
          </Panel>

          <Panel title="Skills" description="List technical and professional skills, separated by commas.">
            <TextInput label="Skills" value={skillsInput} onChange={(value) => {
              setSkillsInput(value);
              setData((current) => ({ ...current, skills: [...new Set(value.split(',').map((skill) => skill.trim()).filter(Boolean))].slice(0, 60) }));
            }} placeholder="React, Node.js, communication" />
            <p className="mt-2 text-xs text-slate-500">Enter any skills you want, separated by commas. This is free text and has no preset skill catalog.</p>
            <EnhanceButton busy={busyAction === 'skills'} disabled={Boolean(busyAction) || !data.skills.length} onClick={() => handleEnhance('skills', data.skills)} label="Organize skills with AI" />
          </Panel>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-slate-200/60 p-4 sm:p-6 xl:sticky xl:top-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">Live preview</h2><p className="text-sm text-slate-500">Changes appear as you type</p></div><span className="rounded-full bg-white px-3 py-1 text-xs font-medium capitalize text-slate-600">{data.template}</span></div>
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-white p-3">
            <label className="text-xs font-semibold text-slate-600">Layout<select className="ml-2 rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-slate-800" value={data.template} onChange={(event) => setData((current) => ({ ...current, template: event.target.value }))}><option value="classic">Classic</option><option value="modern">Modern</option><option value="minimal">Minimal</option></select></label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">Theme<input className="size-8 cursor-pointer rounded border-0 p-0" type="color" aria-label="Accent color" value={data.accentColor} onChange={(event) => setData((current) => ({ ...current, accentColor: event.target.value }))} /></label>
            {['#059669', '#2563eb', '#7c3aed', '#be123c', '#0f172a'].map((color) => <button type="button" key={color} aria-label={`Set theme ${color}`} onClick={() => setData((current) => ({ ...current, accentColor: color }))} className="size-6 rounded-full border-2 border-white shadow" style={{ backgroundColor: color }} />)}
          </div>
          <ResumeSheet data={data} />
        </section>
      </div>
    </main>
  );
}

function Panel({ title, description, children }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4"><h2 className="font-semibold text-slate-900">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>{children}</section>;
}

function TextInput({ label, value, onChange, type = 'text', maxLength = 500, placeholder, disabled = false }) {
  return <label className="block text-xs font-medium text-slate-700">{label}<input className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-100" type={type} value={value || ''} onChange={(event) => onChange(event.target.value)} maxLength={maxLength} placeholder={placeholder} disabled={disabled} /></label>;
}

function TextArea({ label, value, onChange, rows = 3, maxLength = 5000, placeholder, className = '' }) {
  return <label className={`block text-xs font-medium text-slate-700 ${className}`}>{label && <span className="mb-1.5 block">{label}</span>}<textarea className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal leading-6 text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" value={value || ''} onChange={(event) => onChange(event.target.value)} rows={rows} maxLength={maxLength} placeholder={placeholder} /></label>;
}

function EntryHeader({ title, onRemove }) {
  return <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold text-slate-800">{title}</h3><button type="button" onClick={onRemove} aria-label={`Remove ${title}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 size={16} /></button></div>;
}

function AddButton({ onClick, label }) {
  return <button type="button" onClick={onClick} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"><Plus size={16} />{label}</button>;
}

function EnhanceButton({ onClick, disabled, busy, label }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin" size={14} /> : <Sparkles size={14} />}{busy ? 'Enhancing…' : label}</button>;
}

function LinkButton({ href, disabled, label }) {
  return <a aria-disabled={disabled} className={`inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ${disabled ? 'pointer-events-none opacity-50' : 'hover:bg-slate-50'}`} href={href}>{label}</a>;
}

export default ResumeBuilder;
