import assert from 'node:assert/strict';
import { createServer } from 'node:http';

let modelOutput = '';
const mockProvider = createServer(async (request, response) => {
  for await (const _chunk of request) { /* Read the request body before replying. */ }
  response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
    choices: [{ message: { content: modelOutput } }],
  }));
});
await new Promise((resolve) => mockProvider.listen(0, resolve));

process.env.JWT_SECRET = 'resume-extract-route-test-secret';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/careerpilot_extract_route_test';
process.env.LLM_BASE_URL = `http://127.0.0.1:${mockProvider.address().port}/v1`;
process.env.LLM_API_KEY = 'extract-test-key';
process.env.LLM_MODEL = 'extract-test-model';

const mongoose = (await import('mongoose')).default;
const jwt = (await import('jsonwebtoken')).default;
const { default: User } = await import('./src/models/User.js');
const { default: Resume } = await import('./src/models/Resume.js');
const { default: app } = await import('./src/app.js');

await mongoose.connect(process.env.MONGODB_URI);
await User.init();
await Resume.init();
const owner = await User.create({ name: 'Extract Route Test', email: `extract-${Date.now()}@example.test`, password: 'test-password-hash' });
const blankResume = await Resume.create({ userId: owner.id, originalName: 'blank.pdf', storedName: `blank-${Date.now()}.pdf`, mimeType: 'application/pdf', fileSize: 1, rawText: '' });
const resume = await Resume.create({ userId: owner.id, originalName: 'resume.pdf', storedName: `resume-${Date.now()}.pdf`, mimeType: 'application/pdf', fileSize: 1, rawText: 'Candidate is proficient in Java and completed an MCA.' });
const token = jwt.sign({ sub: owner.id }, process.env.JWT_SECRET);
const server = app.listen(0);
const endpoint = `http://127.0.0.1:${server.address().port}/api/resumes/${resume.id}/extract`;

try {
  const unauthorized = await fetch(endpoint, { method: 'POST' });
  assert.equal(unauthorized.status, 401);

  const blankResponse = await fetch(`http://127.0.0.1:${server.address().port}/api/resumes/${blankResume.id}/extract`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  assert.equal(blankResponse.status, 400);

  modelOutput = '{"skills":["Java"],"education":[{"degree":"MCA"}],"projects":[],"experience":[]}';
  const successResponse = await fetch(endpoint, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  const success = await successResponse.json();
  assert.equal(successResponse.status, 200);
  assert.deepEqual(success.resume.extractedData.skills, ['Java']);
  assert.equal((await Resume.findById(resume.id)).extractedData.education[0].degree, 'MCA');

  modelOutput = 'broken model response';
  const invalidResponse = await fetch(endpoint, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  assert.equal(invalidResponse.status, 502);
  console.log('Resume extraction route checks passed: auth, empty text validation, persistence, malformed LLM output');
} finally {
  server.close();
  mockProvider.close();
  await Resume.deleteMany({ userId: owner.id });
  await User.deleteOne({ _id: owner.id });
  await mongoose.disconnect();
}
