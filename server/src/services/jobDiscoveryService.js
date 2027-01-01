import { requestJsonCompletion } from './llmService.js';

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_CANDIDATES = 24;
const SKILL_ALIASES = new Map([
  ['js', 'javascript'],
  ['nodejs', 'node.js'],
  ['oop', 'object-oriented programming'],
]);

function normalize(value) {
  const cleaned = String(value || '').toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').trim();
  return SKILL_ALIASES.get(cleaned) || cleaned;
}

function cleanDescription(value) {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim().slice(0, 2500);
}

function validWebUrl(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.toString() : '';
  } catch {
    return '';
  }
}

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Job source returned HTTP ${response.status}.`);
  return response.json();
}

async function getPublicListings() {
  const feeds = [
    {
      name: 'Remotive',
      url: 'https://remotive.com/api/remote-jobs?limit=100',
      map(data) {
        return (Array.isArray(data.jobs) ? data.jobs : []).map((job) => ({
          id: `remotive-${job.id}`,
          title: job.title,
          company: job.company_name,
          location: job.candidate_required_location || 'Remote',
          category: job.category,
          type: job.job_type,
          tags: Array.isArray(job.tags) ? job.tags : [],
          description: cleanDescription(job.description),
          applyUrl: validWebUrl(job.url),
          source: 'Remotive',
        }));
      },
    },
    {
      name: 'Arbeitnow',
      url: 'https://www.arbeitnow.com/api/job-board-api',
      map(data) {
        return (Array.isArray(data.data) ? data.data : []).map((job) => ({
          id: `arbeitnow-${job.slug}`,
          title: job.title,
          company: job.company_name,
          location: job.location || 'Not specified',
          category: Array.isArray(job.tags) ? job.tags.join(', ') : '',
          type: Array.isArray(job.job_types) ? job.job_types.join(', ') : '',
          tags: Array.isArray(job.tags) ? job.tags : [],
          description: cleanDescription(job.description),
          applyUrl: validWebUrl(job.url),
          source: 'Arbeitnow',
        }));
      },
    },
  ];

  const results = await Promise.allSettled(feeds.map(async (feed) => ({
    feed,
    data: await fetchJson(feed.url),
  })));
  const listings = [];
  const sources = [];
  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    const { feed, data } = result.value;
    sources.push(feed.name);
    listings.push(...feed.map(data));
  }
  if (!sources.length) {
    const error = new Error('Live job sources could not be reached. Try again shortly.');
    error.statusCode = 503;
    throw error;
  }
  return { listings, sources };
}

function mentionsSkill(text, skill) {
  const source = normalize(text);
  const target = normalize(skill);
  if (!source || !target) return false;
  return (` ${source} `).includes(` ${target} `);
}

export async function findResumeRelevantJobs(candidateSkills) {
  const { listings, sources } = await getPublicListings();
  const safeSkills = [...new Set(candidateSkills.map((skill) => String(skill).trim()).filter(Boolean))].slice(0, 40);
  const candidates = listings.filter((job) => job.title && job.company && job.applyUrl)
    .map((job) => ({
      ...job,
      sourceText: `${job.title} ${job.category} ${job.tags.join(' ')} ${job.description}`.slice(0, 3500),
    }))
    .filter((job) => safeSkills.some((skill) => mentionsSkill(job.sourceText, skill)))
    .slice(0, MAX_CANDIDATES);
  if (!candidates.length) return { matches: [], sources };

  const result = await requestJsonCompletion({
    systemPrompt: 'You rank real job postings against a candidate resume. You may only return IDs present in the supplied jobs. Return JSON with a matches array. For each selected job return id, requiredSkills, and reason. Only include requirements stated in that job title, tags, category, or description. Select only jobs where at least one candidate skill is relevant. Never invent employers, postings, URLs, requirements, or job IDs.',
    userPrompt: JSON.stringify({
      candidateSkills: safeSkills,
      jobs: candidates.map(({ id, title, company, location, category, type, tags, description }) => ({
        id, title, company, location, category, type, tags, description,
      })),
    }),
    temperature: 0,
  });

  if (!result.success || !Array.isArray(result.data?.matches)) {
    const error = new Error('AI could not rank the live job listings. Please try again.');
    error.statusCode = 502;
    throw error;
  }

  const byId = new Map(candidates.map((job) => [job.id, job]));
  const returnedIds = new Set();
  const matches = result.data.matches.flatMap((item) => {
    if (!item || typeof item.id !== 'string' || returnedIds.has(item.id)) return [];
    const job = byId.get(item.id);
    if (!job) return [];
    returnedIds.add(item.id);
    const requiredSkills = Array.isArray(item.requiredSkills)
      ? [...new Set(item.requiredSkills.filter((skill) => typeof skill === 'string' && job.sourceText.toLowerCase().includes(skill.toLowerCase())))]
      : [];
    const matchedSkills = safeSkills.filter((skill) => requiredSkills.some((required) => normalize(required) === normalize(skill)));
    if (!requiredSkills.length || !matchedSkills.length) return [];
    return [{
      job: {
        externalId: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        employmentType: job.type || 'Not specified',
        sourceName: job.source,
        applyUrl: job.applyUrl,
        description: job.description,
        category: job.category,
      },
      requiredSkills,
      matchedSkills,
      missingSkills: requiredSkills.filter((skill) => !matchedSkills.some((matched) => normalize(matched) === normalize(skill))),
      matchScore: Math.round((matchedSkills.length / requiredSkills.length) * 100),
      reason: typeof item.reason === 'string' ? item.reason.slice(0, 300) : '',
    }];
  });

  matches.sort((first, second) => second.matchScore - first.matchScore);
  return { matches, sources };
}
