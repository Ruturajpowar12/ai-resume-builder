import test from 'node:test';
import assert from 'node:assert/strict';

import { applyVisibility } from '../src/controllers/resumeBuilderController.js';

test('public sharing creates a stable share ID and turning it off revokes it', () => {
  const resume = { visibility: 'private' };

  applyVisibility(resume, 'public');
  const firstShareId = resume.publicShareId;
  assert.equal(resume.visibility, 'public');
  assert.match(firstShareId, /^[a-f0-9]{48}$/);

  applyVisibility(resume, 'public');
  assert.equal(resume.publicShareId, firstShareId);

  applyVisibility(resume, 'private');
  assert.equal(resume.visibility, 'private');
  assert.equal(resume.publicShareId, undefined);
});
