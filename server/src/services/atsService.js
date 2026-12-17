const MAX_RESUME_LENGTH = 100_000;
const MAX_JOB_LENGTH = 30_000;

const STOP_WORDS = new Set(`a about an and are as at be by for from in into is it of on or our the their this to we with will you your years year ability candidate experience knowledge looking preferred proficient required responsibilities role skill skills strong developer engineer team work`.split(' '));
const SYNONYMS = [
  [/\bnode(?:\s|\.)?js\b/gi, 'node.js'],
  [/(?<![.\w])(?:js|ecmascript)\b/gi, 'javascript'],
  [/\bts\b/gi, 'typescript'],
  [/\breact(?:\s|\.)?js\b/gi, 'react'],
  [/\bexpress(?:\s|\.)?js\b/gi, 'express'],
  [/\bmongo\s?db\b/gi, 'mongodb'],
  [/\bpostgres(?:ql)?\b/gi, 'postgresql'],
  [/\brestful\b/gi, 'rest'],
  [/\bci\s?cd\b/gi, 'ci/cd'],
  [/\baws\b/gi, 'amazon web services'],
  [/\bk8s\b/gi, 'kubernetes'],
  [/\bobject oriented(?: programming)?\b/gi, 'object-oriented'],
];

const FORMAT_CHECKS = [
  { code: 'missing-email', title: 'Contact email not found', pattern: /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/, fix: 'Add a professional email address to the contact section.' },
  { code: 'missing-phone', title: 'Contact phone not found', pattern: /(?:\+?\d[\d\s().-]{8,}\d)/, fix: 'Add a reachable phone number to your contact section.' },
  { code: 'missing-experience-heading', title: 'Experience heading not found', pattern: /\b(experience|employment|work history|professional history)\b/i, fix: 'Use a clear Experience or Work History heading when listing experience.' },
  { code: 'missing-education-heading', title: 'Education heading not found', pattern: /\beducation\b/i, fix: 'Use a clear Education heading for academic qualifications.' },
  { code: 'missing-skills-heading', title: 'Skills heading not found', pattern: /\b(skills|technical skills|core competencies)\b/i, fix: 'Group relevant abilities under a clear Skills heading.' },
  { code: 'missing-projects-heading', title: 'Projects heading not found', pattern: /\b(projects|selected projects)\b/i, fix: 'Use a Projects heading when the resume includes project work.' },
];

const ACTION_VERBS = new Set(`built created designed developed delivered improved increased reduced automated implemented launched led managed optimized resolved migrated tested coordinated analyzed configured`.split(' '));
const OUTCOME_WORDS = new Set(`improved increased reduced saved grew achieved supported accelerated`.split(' '));
const KEYWORD_LABELS = new Map([
  ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['node.js', 'Node.js'], ['react', 'React'],
  ['express', 'Express'], ['mongodb', 'MongoDB'], ['postgresql', 'PostgreSQL'], ['java', 'Java'],
  ['python', 'Python'], ['html', 'HTML'], ['css', 'CSS'], ['c++', 'C++'], ['c#', 'C#'],
]);

function normalizeText(text) {
  return SYNONYMS.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text.toLowerCase());
}

function extractKeywords(text) {
  const normalizedText = normalizeText(text);
  const matches = normalizedText.match(/\.net|c\+\+|c#|ci\/cd|node\.js|[a-z0-9]+(?:[.#][a-z0-9]+)?/gi) || [];
  const keywords = new Map();

  for (const match of matches) {
    const normalized = match.toLowerCase();
    if ((normalized.length < 3 && !['ai', 'c', 'go', 'ml', 'r', 'ui', 'ux'].includes(normalized)) || STOP_WORDS.has(normalized) || /^\d+$/.test(normalized)) continue;
    if (!keywords.has(normalized)) keywords.set(normalized, KEYWORD_LABELS.get(normalized) || match);
  }

  return keywords;
}

function formattingIssuesFor(text) {
  const issues = FORMAT_CHECKS.filter(({ pattern }) => !pattern.test(text))
    .map(({ code, title, fix }) => ({ code, title, fix }));
  if (!/(?:^|\n)\s*(?:[-*]|\u2022|\u25AA|\d+[.)])\s+/m.test(text)) {
    issues.push({ code: 'no-bullet-points', title: 'No bullet points detected', fix: 'Use concise, consistent bullets for responsibilities and achievements.' });
  }
  if (text.split(/\r?\n/).some((line) => line.trim().length > 500)) {
    issues.push({ code: 'long-line', title: 'A long text line was detected', fix: 'Break long paragraphs into shorter sentences or bullets.' });
  }
  return issues;
}

function impactAnalysis(experience = [], projects = []) {
  const statements = [
    ...experience.flatMap((entry) => [entry.description, ...(entry.achievements || [])]),
    ...projects.map((entry) => entry.description),
  ].filter((entry) => typeof entry === 'string' && entry.trim());
  const chunks = statements.flatMap((statement) => statement.split(/\n|(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean));
  if (!chunks.length) return { score: 0, tips: ['Add experience or project details that describe your contribution and results.'] };

  const actionCount = chunks.filter((chunk) => ACTION_VERBS.has(normalizeText(chunk).match(/[a-z]+/)?.[0])).length;
  const metricCount = chunks.filter((chunk) => /\b\d+(?:\.\d+)?\s?(?:%|percent\b|x\b|k\b|m\b|users?\b|customers?\b|hours?\b|days?\b|weeks?\b|months?\b|years?\b|projects?\b|requests?\b)?/i.test(chunk)).length;
  const outcomeCount = chunks.filter((chunk) => [...OUTCOME_WORDS].some((word) => new RegExp(`\\b${word}\\b`, 'i').test(chunk))).length;
  const score = Math.round(((actionCount / chunks.length) * 0.4 + (metricCount / chunks.length) * 0.4 + (outcomeCount / chunks.length) * 0.2) * 100);
  const tips = [];
  if (actionCount < chunks.length) tips.push('Start each experience or project bullet with a clear action verb.');
  if (metricCount < chunks.length) tips.push('Add truthful numbers, scale, time saved, or outcomes where you can support them.');
  if (!tips.length) tips.push('Your experience statements show clear actions and measurable outcomes.');
  return { score, tips };
}

function textFromResume(resume) {
  const builder = resume.builderData?.toObject?.() || resume.builderData || {};
  const extracted = resume.extractedData?.toObject?.() || resume.extractedData || {};
  const sections = [];
  const personal = { ...(extracted.personalInfo || {}), ...(builder.personalInfo || {}) };
  for (const field of ['fullName', 'email', 'phone', 'location', 'profession', 'linkedin', 'website']) {
    if (!personal[field]) personal[field] = extracted.personalInfo?.[field] || '';
  }
  sections.push(personal.fullName, personal.email, personal.phone, personal.location, personal.profession);

  const summary = builder.summary || '';
  if (summary) sections.push('Professional Summary', summary);
  const skills = [...new Set([...(builder.skills || []), ...(extracted.skills || [])])];
  if (skills.length) sections.push('Skills', skills.join(', '));

  const experience = builder.experience?.length ? builder.experience : extracted.experience || [];
  if (experience.length) sections.push('Professional Experience', ...experience.map((entry) => `- ${entry.title || ''} ${entry.company || ''}\n${entry.description || ''}\n${(entry.achievements || []).join('\n')}`));
  const education = builder.education?.length ? builder.education : extracted.education || [];
  if (education.length) sections.push('Education', ...education.map((entry) => `${entry.degree || ''} ${entry.fieldOfStudy || ''} ${entry.institution || ''} ${entry.details || ''}`));
  const projects = builder.projects?.length ? builder.projects : extracted.projects || [];
  if (projects.length) sections.push('Projects', ...projects.map((entry) => `- ${entry.name || ''}\n${entry.description || ''}\n${(entry.technologies || []).join(', ')}`));

  return [resume.rawText, ...sections].filter((part) => typeof part === 'string' && part.trim()).join('\n');
}

export function analyzeAts({ resumeText, resume, jobDescription }) {
  const sourceText = typeof resumeText === 'string' && resumeText.trim() ? resumeText : resume ? textFromResume(resume) : '';
  if (!sourceText.trim() || sourceText.length > MAX_RESUME_LENGTH) {
    return { success: false, error: `Resume text is required and must be ${MAX_RESUME_LENGTH} characters or less.` };
  }
  if (typeof jobDescription !== 'string' || !jobDescription.trim() || jobDescription.length > MAX_JOB_LENGTH) {
    return { success: false, error: `Job description is required and must be ${MAX_JOB_LENGTH} characters or less.` };
  }

  const jobKeywords = extractKeywords(jobDescription);
  const resumeKeywords = extractKeywords(sourceText);
  const keywordsFound = [];
  const missingKeywords = [];
  for (const [normalized, display] of jobKeywords) {
    (resumeKeywords.has(normalized) ? keywordsFound : missingKeywords).push(display);
  }

  const keywordScore = jobKeywords.size ? Math.round((keywordsFound.length / jobKeywords.size) * 100) : 0;
  const formattingIssues = formattingIssuesFor(sourceText);
  const formattingScore = Math.max(0, 100 - formattingIssues.length * 15);
  const experience = resume?.builderData?.experience?.length ? resume.builderData.experience : resume?.extractedData?.experience || [];
  const projects = resume?.builderData?.projects?.length ? resume.builderData.projects : resume?.extractedData?.projects || [];
  const impact = impactAnalysis(experience, projects);
  const score = Math.round(keywordScore * 0.6 + formattingScore * 0.25 + impact.score * 0.15);
  const fixes = [
    ...missingKeywords.map((keyword) => ({ type: 'keyword', code: `missing-${keyword.toLowerCase()}`, message: `If this skill matches your experience, include "${keyword}" in the relevant section.` })),
    ...formattingIssues.map(({ code, fix }) => ({ type: 'formatting', code, message: fix })),
    ...impact.tips.map((message, index) => ({ type: 'impact', code: `impact-${index + 1}`, message })),
  ];

  return {
    success: true,
    data: {
      score,
      scoreLabel: 'estimated',
      keywordScore,
      formattingScore,
      impactScore: impact.score,
      keywordsFound,
      missingKeywords,
      formattingIssues,
      impactTips: impact.tips,
      fixes,
      ...(jobKeywords.size === 0 && { note: 'No recognizable keywords were found in the job description; this estimate is not meaningful.' }),
    },
    error: null,
  };
}
