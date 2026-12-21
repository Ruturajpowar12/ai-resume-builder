const MAX_ENTRIES = 25;
const PHOTO_PREFIX = /^data:image\/(?:jpeg|png|webp);base64,/;

function stringField(value, label, maxLength) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return { error: `${label} must be text.` };
  const cleaned = value.trim();
  if (cleaned.length > maxLength) return { error: `${label} must be ${maxLength} characters or less.` };
  return cleaned;
}

function cleanUrl(value, label) {
  const url = stringField(value, label, 500);
  if (typeof url === 'object') return url;
  if (!url) return '';
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `https://${url}`;
  try {
    const parsed = new URL(candidate);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : { error: `${label} must use HTTP or HTTPS.` };
  } catch {
    return { error: `${label} must be a valid URL.` };
  }
}

function cleanEntries(value, label, fields) {
  if (!Array.isArray(value)) return { error: `${label} must be a list.` };
  if (value.length > MAX_ENTRIES) return { error: `${label} supports up to ${MAX_ENTRIES} entries.` };
  const entries = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return { error: `${label} contains an invalid entry.` };
    const entry = {};
    for (const [field, maxLength] of Object.entries(fields)) {
      const result = stringField(item[field], `${label} ${field}`, maxLength);
      if (typeof result === 'object') return result;
      entry[field] = result;
    }
    entries.push(entry);
  }
  return entries;
}

export function validateBuilderData(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { success: false, error: 'Resume data must be an object.' };
  }
  const personal = input.personalInfo;
  if (!personal || typeof personal !== 'object' || Array.isArray(personal)) {
    return { success: false, error: 'Personal information must be an object.' };
  }

  const personalInfo = {};
  for (const [field, maxLength] of Object.entries({ fullName: 100, email: 254, phone: 40, location: 120, profession: 160 })) {
    const result = stringField(personal[field], `Personal ${field}`, maxLength);
    if (typeof result === 'object') return { success: false, error: result.error };
    personalInfo[field] = result;
  }
  if (personalInfo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalInfo.email)) {
    return { success: false, error: 'Personal email must be a valid email address.' };
  }
  for (const field of ['linkedin', 'website']) {
    const result = cleanUrl(personal[field], `Personal ${field}`);
    if (typeof result === 'object') return { success: false, error: result.error };
    personalInfo[field] = result;
  }
  const photo = stringField(personal.photoDataUrl, 'Profile photo', 1_500_000);
  if (typeof photo === 'object') return { success: false, error: photo.error };
  if (photo && !PHOTO_PREFIX.test(photo)) return { success: false, error: 'Profile photo must be a JPEG, PNG, or WebP data URL.' };
  if (photo && Buffer.byteLength(photo, 'utf8') > 1_500_000) return { success: false, error: 'Profile photo must be 1 MB or smaller.' };
  personalInfo.photoDataUrl = photo;

  const summary = stringField(input.summary, 'Professional summary', 5000);
  if (typeof summary === 'object') return { success: false, error: summary.error };
  const sourceExperience = input.experience || [];
  const experience = cleanEntries(sourceExperience, 'Experience', {
    company: 160, title: 160, startDate: 30, endDate: 30, description: 5000,
  });
  if (!Array.isArray(experience)) return { success: false, error: experience.error };
  experience.forEach((entry, index) => {
    entry.isCurrent = sourceExperience[index]?.isCurrent === true;
    if (entry.isCurrent) entry.endDate = '';
  });
  const education = cleanEntries(input.education || [], 'Education', {
    institution: 200, degree: 160, fieldOfStudy: 160, startDate: 30, endDate: 30, details: 2000,
  });
  if (!Array.isArray(education)) return { success: false, error: education.error };
  const sourceProjects = input.projects || [];
  const projects = cleanEntries(sourceProjects, 'Projects', { name: 160, type: 120, description: 5000, url: 500 });
  if (!Array.isArray(projects)) return { success: false, error: projects.error };

  for (const project of projects) {
    const source = sourceProjects[projects.indexOf(project)];
    if (source.url) {
      const url = cleanUrl(source.url, 'Project URL');
      if (typeof url === 'object') return { success: false, error: url.error };
      project.url = url;
    }
    if (!Array.isArray(source.technologies)) return { success: false, error: 'Project technologies must be a list.' };
    project.technologies = source.technologies.slice(0, 30).map((skill) => stringField(skill, 'Project technology', 80));
    if (project.technologies.some((skill) => typeof skill === 'object')) return { success: false, error: 'Project technologies must be short text values.' };
  }

  if (!Array.isArray(input.skills) || input.skills.length > 60) {
    return { success: false, error: 'Skills must be a list with no more than 60 entries.' };
  }
  const skills = [];
  for (const skill of input.skills) {
    const result = stringField(skill, 'Skill', 80);
    if (typeof result === 'object') return { success: false, error: result.error };
    if (result && !skills.some((item) => item.toLowerCase() === result.toLowerCase())) skills.push(result);
  }

  const template = input.template || 'modern';
  if (!['classic', 'modern', 'minimal'].includes(template)) return { success: false, error: 'Choose the Classic, Modern, or Minimal template.' };
  const accentColor = stringField(input.accentColor || '#059669', 'Theme color', 7);
  if (typeof accentColor === 'object' || !/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
    return { success: false, error: 'Theme color must be a 6-digit hex color.' };
  }

  return {
    success: true,
    data: { personalInfo, summary, experience, education, projects, skills, template, accentColor },
    error: null,
  };
}
