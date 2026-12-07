const MAX_RESUME_LENGTH = 100_000;
const MAX_JOB_LENGTH = 30_000;
const SHORT_KEYWORDS = new Set(['ai', 'c', 'c#', 'c++', 'go', 'ml', 'r', 'ui', 'ux']);
const STOP_WORDS = new Set([
  'a', 'about', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'in',
  'into', 'is', 'it', 'of', 'on', 'or', 'our', 'the', 'their', 'this', 'to', 'we',
  'with', 'will', 'you', 'your', 'years', 'year', 'ability', 'candidate', 'experience',
  'knowledge', 'looking', 'preferred', 'proficient', 'required', 'responsibilities',
  'role', 'skill', 'skills', 'strong',
]);

const FORMATTING_CHECKS = [
  {
    code: 'missing-email',
    title: 'Contact email not found',
    pattern: /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/,
    fix: 'Add a professional email address to the contact section.',
  },
  {
    code: 'missing-experience-heading',
    title: 'Experience heading not found',
    pattern: /\b(experience|employment|work history|professional history)\b/i,
    fix: 'Use a clear Experience or Work History heading if the resume includes work experience.',
  },
  {
    code: 'missing-education-heading',
    title: 'Education heading not found',
    pattern: /\beducation\b/i,
    fix: 'Use a clear Education heading for academic qualifications.',
  },
  {
    code: 'missing-skills-heading',
    title: 'Skills heading not found',
    pattern: /\b(skills|technical skills|core competencies)\b/i,
    fix: 'Group relevant abilities under a clear Skills heading.',
  },
  {
    code: 'missing-projects-heading',
    title: 'Projects heading not found',
    pattern: /\b(projects|selected projects)\b/i,
    fix: 'Use a Projects heading when the resume includes project work.',
  },
];

function extractKeywords(text) {
  const matches = text.match(/\.net|c\+\+|c#|node\.js|[a-z0-9]+(?:[.#][a-z0-9]+)?/gi) || [];
  const keywords = new Map();

  for (const match of matches) {
    const normalized = match.toLowerCase();
    if ((normalized.length < 3 && !SHORT_KEYWORDS.has(normalized)) || STOP_WORDS.has(normalized) || /^\d+$/.test(normalized)) {
      continue;
    }
    if (!keywords.has(normalized)) keywords.set(normalized, match);
  }

  return keywords;
}

function getFormattingIssues(resumeText) {
  const issues = FORMATTING_CHECKS
    .filter(({ pattern }) => !pattern.test(resumeText))
    .map(({ code, title, fix }) => ({ code, title, fix }));
  const bulletPattern = /(?:^|\n)\s*(?:[-*]|\u2022|\u25AA|\d+[.)])\s+/;

  if (!bulletPattern.test(resumeText)) {
    issues.push({
      code: 'no-bullet-points',
      title: 'No bullet points detected',
      fix: 'Use consistent bullet points for responsibilities and achievements.',
    });
  }

  const hasLongLine = resumeText.split(/\r?\n/).some((line) => line.trim().length > 500);
  if (hasLongLine) {
    issues.push({
      code: 'long-line',
      title: 'A long text line was detected',
      fix: 'Break long paragraphs into short sentences or bullets for easier scanning.',
    });
  }

  return issues;
}

export function analyzeAts({ resumeText, jobDescription }) {
  if (typeof resumeText !== 'string' || !resumeText.trim() || resumeText.length > MAX_RESUME_LENGTH) {
    return { success: false, error: `Resume text is required and must be ${MAX_RESUME_LENGTH} characters or less.` };
  }
  if (typeof jobDescription !== 'string' || !jobDescription.trim() || jobDescription.length > MAX_JOB_LENGTH) {
    return { success: false, error: `Job description is required and must be ${MAX_JOB_LENGTH} characters or less.` };
  }

  const jobKeywords = extractKeywords(jobDescription);
  const resumeKeywords = extractKeywords(resumeText);
  const keywordsFound = [];
  const missingKeywords = [];

  for (const [normalized, display] of jobKeywords) {
    (resumeKeywords.has(normalized) ? keywordsFound : missingKeywords).push(display);
  }

  const formattingIssues = getFormattingIssues(resumeText);
  const keywordCoverage = jobKeywords.size ? keywordsFound.length / jobKeywords.size : 0;
  const formattingReadiness = Math.max(0, 1 - formattingIssues.length * 0.15);
  const score = Math.round(keywordCoverage * 70 + formattingReadiness * 30);
  const fixes = [
    ...missingKeywords.map((keyword) => ({
      type: 'keyword',
      message: `If this skill matches your experience, include the keyword "${keyword}" in the relevant section.`,
    })),
    ...formattingIssues.map(({ code, fix }) => ({ type: 'formatting', code, message: fix })),
  ];

  return {
    success: true,
    data: {
      score,
      scoreLabel: 'estimated',
      keywordsFound,
      missingKeywords,
      formattingIssues,
      fixes,
      ...(jobKeywords.size === 0 && { note: 'No recognizable keywords were found in the job description; this estimate is not meaningful.' }),
    },
    error: null,
  };
}
