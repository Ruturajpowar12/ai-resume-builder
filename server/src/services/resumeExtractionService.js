import { buildJsonMessages } from './promptService.js';
import { parseJsonSafely, requestChatCompletion } from './llmService.js';

const MAX_SOURCE_LENGTH = 100_000;
const EMPTY_RESUME = Object.freeze({
  personalInfo: Object.freeze({ fullName: '', email: '', phone: '', location: '', profession: '', linkedin: '', website: '' }),
  skills: [],
  education: [],
  projects: [],
  experience: [],
});

const EXTRACTION_INSTRUCTIONS = `Extract resume facts into personalInfo and four sections: skills, education, projects, and experience.
Use only information stated in the resume. Never invent names, dates, employers, degrees, metrics, or skills.
Use an empty string when a text field is not stated and an empty array when a list is not stated.
personalInfo uses fullName, email, phone, location, profession, linkedin, and website. Use only contact details explicitly present in the resume.
Each education item uses institution, degree, fieldOfStudy, startDate, endDate, details.
Each project item uses name, description, technologies (array of strings), link.
Each experience item uses company, title, startDate, endDate, description, achievements (array of strings).
Return a JSON object with personalInfo (object), skills (array), education (array), projects (array), and experience (array).`;

function cleanText(value, maxLength = 2000) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function cleanTextList(value, maxItems = 30) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;
  return value
    .slice(0, maxItems)
    .map((item) => cleanText(typeof item === 'string' ? item : item?.name, 120))
    .filter(Boolean);
}

function normalizeRecords(value, fields, maxItems = 20) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return null;

  return value.slice(0, maxItems).flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const record = {};
    for (const field of fields) {
      record[field] = field === 'technologies' || field === 'achievements'
        ? cleanTextList(item[field], 20) ?? []
        : cleanText(item[field]);
    }
    return Object.values(record).some((field) => Array.isArray(field) ? field.length > 0 : Boolean(field))
      ? [record]
      : [];
  });
}

function failedExtraction(message) {
  return { success: false, data: { ...EMPTY_RESUME }, error: message };
}

function normalizeResume(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const sourcePersonal = value.personalInfo && typeof value.personalInfo === 'object' && !Array.isArray(value.personalInfo)
    ? value.personalInfo
    : {};
  const personalLimits = { fullName: 80, email: 254, phone: 40, location: 120, profession: 160, linkedin: 500, website: 500 };
  const personalInfo = {};
  for (const field of ['fullName', 'email', 'phone', 'location', 'profession', 'linkedin', 'website']) {
    personalInfo[field] = cleanText(sourcePersonal[field], personalLimits[field]);
  }
  if (personalInfo.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalInfo.email)) personalInfo.email = '';
  for (const field of ['linkedin', 'website']) {
    if (!personalInfo[field]) continue;
    const candidate = /^https?:\/\//i.test(personalInfo[field]) ? personalInfo[field] : `https://${personalInfo[field]}`;
    try {
      const url = new URL(candidate);
      personalInfo[field] = ['http:', 'https:'].includes(url.protocol) ? url.toString() : '';
    } catch {
      personalInfo[field] = '';
    }
  }

  const skills = cleanTextList(value.skills);
  const education = normalizeRecords(value.education, [
    'institution', 'degree', 'fieldOfStudy', 'startDate', 'endDate', 'details',
  ]);
  const projects = normalizeRecords(value.projects, ['name', 'description', 'technologies', 'link']);
  const experience = normalizeRecords(value.experience, [
    'company', 'title', 'startDate', 'endDate', 'description', 'achievements',
  ]);

  if ([skills, education, projects, experience].some((section) => section === null)) return null;

  const uniqueSkills = [];
  const seenSkills = new Set();
  for (const skill of skills) {
    const key = skill.toLowerCase();
    if (!seenSkills.has(key)) {
      seenSkills.add(key);
      uniqueSkills.push(skill);
    }
  }

  return {
    personalInfo,
    skills: uniqueSkills,
    education,
    projects,
    experience,
  };
}

export async function extractResumeData(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return failedExtraction('Parse the resume text before requesting AI extraction.');
  }

  const messages = buildJsonMessages(EXTRACTION_INSTRUCTIONS, rawText.slice(0, MAX_SOURCE_LENGTH));
  const response = await requestChatCompletion({ messages, temperature: 0, jsonMode: true });
  const parsed = parseJsonSafely(response);

  if (!parsed.success) {
    return failedExtraction('AI returned unreadable JSON. Try extracting the resume again.');
  }

  const data = normalizeResume(parsed.data);
  if (!data) {
    return failedExtraction('AI returned resume sections in an unexpected format. Try again.');
  }

  return { success: true, data, error: null };
}
