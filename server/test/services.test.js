import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { env } from '../src/config/env.js';
import { analyzeAts } from '../src/services/atsService.js';
import { requestChatCompletion } from '../src/services/llmService.js';
import { scoreJobMatch } from '../src/services/jobMatchingService.js';
import { getCareerReportResumeData } from '../src/services/careerReportService.js';
import { extractResumeText } from '../src/services/resumeParsingService.js';
import { improveResumeSection } from '../src/services/sectionImprovementService.js';
import { collectResumeSkills, generatePrepQuestions } from '../src/services/prepService.js';
import { validateBuilderData } from '../src/services/resumeBuilderService.js';
import { validateProfileUpdate } from '../src/services/profileService.js';
import { findResumeRelevantJobs } from '../src/services/jobDiscoveryService.js';

function makeOnePagePdf(text) {
  const stream = `BT /F1 12 Tf 50 250 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
}

async function withTempFile(t, filename, content) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'careerpilot-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = path.join(directory, filename);
  await writeFile(filePath, content);
  return filePath;
}

test('parses readable PDF text', async (t) => {
  const filePath = await withTempFile(t, 'resume.pdf', makeOnePagePdf('Skills React Node.js'));
  const text = await extractResumeText(filePath, 'application/pdf');
  assert.match(text, /React/);
  assert.match(text, /Node\.js/);
});

test('extracts resume text from an uploaded image through the configured vision API', async (t) => {
  const filePath = await withTempFile(t, 'resume.png', Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (_url, options) => {
    const request = JSON.parse(options.body);
    assert.equal(request.messages[0].content[1].image_url.url, `data:image/png;base64,${Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).toString('base64')}`);
    return new Response(JSON.stringify({ choices: [{ message: { content: 'Candidate Name\nSkills\nReact, Node.js' } }] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const text = await extractResumeText(filePath, 'image/png');
  assert.match(text, /Candidate Name/);
  assert.match(text, /React, Node\.js/);
});

test('rejects unsupported resume types with a client-safe error', async (t) => {
  const filePath = await withTempFile(t, 'resume.txt', Buffer.from('resume text'));
  await assert.rejects(
    extractResumeText(filePath, 'text/plain'),
    (error) => error.statusCode === 422 && /PDF, DOCX/.test(error.message),
  );
});

test('matches normalized skills exactly and reports missing requirements', () => {
  assert.deepEqual(scoreJobMatch([' JS ', 'NodeJS', 'Java'], ['JavaScript', 'Node.js', 'Python', 'Java']), {
    matchScore: 75,
    matchedSkills: ['JavaScript', 'Node.js', 'Java'],
    missingSkills: ['Python'],
  });
});

test('job discovery only returns AI-ranked source listings that match resume skills', async (t) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://remotive.com/')) {
      return new Response(JSON.stringify({ jobs: [{
        id: 7001,
        title: 'React Developer',
        company_name: 'Example Hiring',
        candidate_required_location: 'Worldwide',
        category: 'Software Development',
        job_type: 'full_time',
        tags: ['React'],
        description: '<p>Build products with React.</p>',
        url: 'https://remotive.com/remote-jobs/software-dev/react-developer-7001',
      }] }), { status: 200 });
    }
    if (String(url).startsWith('https://www.arbeitnow.com/')) {
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ matches: [{
      id: 'remotive-7001', requiredSkills: ['React'], reason: 'The role directly asks for React.'
    }] }) } }] }), { status: 200 });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const result = await findResumeRelevantJobs(['React', 'Java']);
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].job.externalId, 'remotive-7001');
  assert.deepEqual(result.matches[0].matchedSkills, ['React']);
  assert.equal(result.matches[0].job.sourceName, 'Remotive');
});

test('returns an estimated ATS score and useful missing keywords', () => {
  const result = analyzeAts({
    resumeText: 'jane@example.com\nExperience\nEducation\nSkills\nProjects\n- Built a React app with Node.js.',
    jobDescription: 'React Node.js Java Developer',
  });
  assert.equal(result.success, true);
  assert.equal(result.data.scoreLabel, 'estimated');
  assert.ok(result.data.score >= 0 && result.data.score <= 100);
  assert.ok(result.data.keywordsFound.includes('React'));
  assert.ok(result.data.keywordsFound.includes('Node.js'));
  assert.ok(result.data.missingKeywords.includes('Java'));
});

test('analyzes builder resume data, maps skill synonyms, and scores impact', () => {
  const result = analyzeAts({
    resume: {
      rawText: '',
      extractedData: { personalInfo: { email: 'jane@example.com' } },
      builderData: {
        personalInfo: {},
        skills: ['JavaScript'],
        experience: [{ title: 'Developer', company: 'Example', description: 'Built a JavaScript dashboard and improved response time by 30%.' }],
        education: [{ degree: 'MCA', institution: 'Example University' }],
        projects: [],
      },
    },
    jobDescription: 'JS React developer',
  });

  assert.equal(result.success, true);
  assert.ok(result.data.keywordsFound.includes('JavaScript'));
  assert.ok(result.data.missingKeywords.includes('React'));
  assert.equal(result.data.impactScore, 100);
  assert.ok(result.data.formattingScore > 0);
  assert.equal(result.data.scoreLabel, 'estimated');
});

test('rejects empty ATS input instead of producing a misleading score', () => {
  assert.equal(analyzeAts({ resumeText: '', jobDescription: 'JavaScript developer' }).success, false);
});

test('accepts the Classic resume template', () => {
  const result = validateBuilderData({
    personalInfo: {},
    summary: '',
    experience: [],
    education: [],
    projects: [],
    skills: [],
    template: 'classic',
    accentColor: '#059669',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.template, 'classic');
});

test('adds HTTPS to bare project domains and rejects invalid project URLs', () => {
  const base = {
    personalInfo: {},
    summary: '',
    experience: [],
    education: [],
    projects: [{ name: 'Demo', type: 'Web', description: '', url: 'github.com/example/demo', technologies: [] }],
    skills: [],
    template: 'classic',
    accentColor: '#059669',
  };

  const valid = validateBuilderData(base);
  assert.equal(valid.success, true);
  assert.equal(valid.data.projects[0].url, 'https://github.com/example/demo');

  const invalid = validateBuilderData({
    ...base,
    projects: [{ ...base.projects[0], url: 'not a url' }],
  });
  assert.equal(invalid.success, false);
  assert.equal(invalid.error, 'Project URL must be a valid URL.');
});

test('uses resume context for safe AI skills organization', async (t) => {
  const original = {
    baseUrl: env.llmBaseUrl,
    apiKey: env.llmApiKey,
    model: env.llmModel,
    retries: env.llmMaxRetries,
  };
  let requestBody;
  const provider = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requestBody = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({ improvedContent: 'React, Node.js, MongoDB', suggestions: [], notes: '' }) } }],
    }));
  });
  await new Promise((resolve) => provider.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    env.llmBaseUrl = original.baseUrl;
    env.llmApiKey = original.apiKey;
    env.llmModel = original.model;
    env.llmMaxRetries = original.retries;
    await new Promise((resolve, reject) => provider.close((error) => error ? reject(error) : resolve()));
  });

  env.llmBaseUrl = `http://127.0.0.1:${provider.address().port}/v1`;
  env.llmApiKey = 'test-only-secret';
  env.llmModel = 'test-model';
  env.llmMaxRetries = 0;

  const result = await improveResumeSection('skills', ['React', 'Node.js'], '', {
    profession: 'MERN developer',
    projects: [{ name: 'CareerPilot AI', technologies: ['MongoDB'] }],
  });
  assert.equal(result.success, true);
  assert.equal(result.data.improvedContent, 'React, Node.js, MongoDB');
  assert.match(requestBody.messages[0].content, /comma-separated list/);
  assert.match(requestBody.messages[1].content, /CareerPilot AI/);
});

test('uses typed and extracted resume skills for practice preparation', async () => {
  assert.deepEqual(collectResumeSkills({
    builderData: { skills: ['React', 'Node.js', ''] },
    extractedData: { skills: ['Node.js', 'MongoDB'] },
  }), ['React', 'Node.js', 'MongoDB']);

  const result = await generatePrepQuestions({ category: 'technical', skills: [] });
  assert.equal(result.success, false);
  assert.match(result.error, /Add skills in Resume Builder/);
});

test('generates aptitude practice with 5 reasoning and 5 comprehension questions', async (t) => {
  const original = {
    baseUrl: env.llmBaseUrl,
    apiKey: env.llmApiKey,
    model: env.llmModel,
    retries: env.llmMaxRetries,
  };
  const aptitudeQuestions = Array.from({ length: 10 }, (_, index) => ({
    prompt: index < 5 ? `Reasoning question ${index + 1}` : `Read this short passage and answer question ${index + 1}`,
    answerKey: `Answer ${index + 1}`,
    explanation: 'Practice explanation',
    topic: index < 5 ? 'Logical Reasoning' : 'English Comprehension',
  }));
  const provider = createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({ questions: aptitudeQuestions }) } }],
    }));
  });
  await new Promise((resolve) => provider.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    env.llmBaseUrl = original.baseUrl;
    env.llmApiKey = original.apiKey;
    env.llmModel = original.model;
    env.llmMaxRetries = original.retries;
    await new Promise((resolve, reject) => provider.close((error) => error ? reject(error) : resolve()));
  });

  env.llmBaseUrl = `http://127.0.0.1:${provider.address().port}/v1`;
  env.llmApiKey = 'test-only-secret';
  env.llmModel = 'test-model';
  env.llmMaxRetries = 0;

  const result = await generatePrepQuestions({ category: 'aptitude', skills: [] });
  assert.equal(result.success, true);
  assert.equal(result.data.questions.length, 10);
  assert.equal(result.data.questions.filter((question) => question.topic === 'Logical Reasoning').length, 5);
  assert.equal(result.data.questions.filter((question) => question.topic === 'English Comprehension').length, 5);
});

test('validates editable profile fields and normalizes profile links', () => {
  const result = validateProfileUpdate({
    fullName: 'Riya Sharma',
    email: 'riya@example.com',
    linkedin: 'linkedin.com/in/riya',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.linkedin, 'https://linkedin.com/in/riya');
  assert.equal(validateProfileUpdate({ email: 'invalid-email' }).success, false);
});

test('uses skills and projects from manually built resumes in career reports', () => {
  const result = getCareerReportResumeData({
    extractedData: { skills: ['JavaScript'], projects: [{ name: 'Imported project', technologies: ['React'] }] },
    builderData: {
      skills: ['React', 'JavaScript'],
      projects: [{ name: 'CareerPilot AI', technologies: ['React', 'Express', 'MongoDB'] }],
    },
  });

  assert.deepEqual(result.skills, ['React', 'JavaScript']);
  assert.deepEqual(result.projects, [
    { name: 'Imported project', technologies: ['React'] },
    { name: 'CareerPilot AI', technologies: ['React', 'Express', 'MongoDB'] },
  ]);
});

test('reports a rejected LLM key clearly without exposing it', async (t) => {
  const original = {
    baseUrl: env.llmBaseUrl,
    apiKey: env.llmApiKey,
    model: env.llmModel,
    retries: env.llmMaxRetries,
  };
  const provider = createServer((request, response) => {
    response.writeHead(401, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ error: 'invalid_api_key' }));
  });
  await new Promise((resolve) => provider.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    env.llmBaseUrl = original.baseUrl;
    env.llmApiKey = original.apiKey;
    env.llmModel = original.model;
    env.llmMaxRetries = original.retries;
    await new Promise((resolve, reject) => provider.close((error) => error ? reject(error) : resolve()));
  });

  env.llmBaseUrl = `http://127.0.0.1:${provider.address().port}/v1`;
  env.llmApiKey = 'test-only-secret';
  env.llmModel = 'test-model';
  env.llmMaxRetries = 0;

  await assert.rejects(
    requestChatCompletion({ messages: [{ role: 'user', content: 'hello' }] }),
    (error) => {
      assert.match(error.message, /rejected the API key/);
      assert.doesNotMatch(error.message, /test-only-secret/);
      return true;
    },
  );
});
