import { buildJsonMessages } from './promptService.js';
import { parseJsonSafely, requestChatCompletion } from './llmService.js';

const SECTION_GUIDANCE = {
  summary: 'Make the professional summary concise and specific to the candidate.',
  skills: 'Organize the candidate\'s existing skills clearly without adding skills.',
  education: 'Present the candidate\'s education clearly and preserve every stated fact.',
  projects: 'Improve project descriptions by emphasizing the candidate\'s stated work and technologies.',
  experience: 'Rewrite experience bullets with clear action and impact, using only stated outcomes.',
};

const MAX_CONTENT_LENGTH = 20_000;
const MAX_CONTEXT_LENGTH = 30_000;
const MAX_JOB_DESCRIPTION_LENGTH = 10_000;

function failure(error) {
  return { success: false, data: null, error };
}

function serializeContent(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content) || (content && typeof content === 'object')) {
    return JSON.stringify(content);
  }
  return '';
}

function normalizeResult(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  if (typeof value.improvedContent !== 'string' || !value.improvedContent.trim()) return null;
  if (value.suggestions !== undefined && !Array.isArray(value.suggestions)) return null;

  return {
    improvedContent: value.improvedContent.trim().slice(0, MAX_CONTENT_LENGTH),
    suggestions: (value.suggestions || [])
      .filter((suggestion) => typeof suggestion === 'string' && suggestion.trim())
      .slice(0, 10)
      .map((suggestion) => suggestion.trim().slice(0, 500)),
    notes: typeof value.notes === 'string' ? value.notes.trim().slice(0, 1000) : '',
  };
}

export async function improveResumeSection(section, content, jobDescription = '', resumeContext = {}) {
  if (!Object.hasOwn(SECTION_GUIDANCE, section)) {
    return failure('Choose a supported resume section to improve.');
  }

  const sourceContent = serializeContent(content);
  if (!sourceContent) return failure('Add content to this resume section first.');
  if (sourceContent.length > MAX_CONTENT_LENGTH) {
    return failure(`Resume section content must be ${MAX_CONTENT_LENGTH} characters or less.`);
  }
  const sourceContext = serializeContent(resumeContext);
  if (sourceContext.length > MAX_CONTEXT_LENGTH) {
    return failure(`Resume context must be ${MAX_CONTEXT_LENGTH} characters or less.`);
  }
  if (typeof jobDescription !== 'string' || jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH) {
    return failure(`Job description must be ${MAX_JOB_DESCRIPTION_LENGTH} characters or less.`);
  }

  const systemInstructions = `You are helping improve a candidate's resume. ${SECTION_GUIDANCE[section]}
The current content can be either prose to rewrite or structured resume facts to draft from. When drafting from facts, write only what those facts support; use neutral wording and never infer responsibilities, courses, features, metrics, or outcomes.
Use the supplied resume context to make the selected section relevant to the candidate's other stated information. For the skills section, return a concise comma-separated list using only supplied skills.
Do not invent employers, education, dates, technologies, responsibilities, metrics, or achievements.
Keep the candidate's original meaning. If a fact is unclear, preserve it as written and mention the uncertainty in notes.
Return JSON with improvedContent (string), suggestions (array of strings), and notes (string).`;
  const userInput = {
    section,
    currentContent: sourceContent,
    resumeContext: sourceContext,
    targetJobDescription: jobDescription.trim(),
  };
  const response = await requestChatCompletion({
    messages: buildJsonMessages(systemInstructions, userInput),
    temperature: 0.2,
    jsonMode: true,
  });
  const parsed = parseJsonSafely(response);

  if (!parsed.success) return failure('AI returned unreadable JSON. Try improving this section again.');

  const data = normalizeResult(parsed.data);
  if (!data) return failure('AI returned an incomplete section improvement. Try again.');

  return { success: true, data, error: null };
}
