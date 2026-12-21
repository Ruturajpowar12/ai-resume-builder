const skillAliases = new Map([
  ['js', 'javascript'],
  ['nodejs', 'node.js'],
  ['oop', 'object-oriented design'],
  ['object oriented design', 'object-oriented design'],
  ['object-oriented programming', 'object-oriented design'],
  ['object oriented programming', 'object-oriented design'],
  ['react.js', 'react'],
  ['express.js', 'express'],
  ['expressjs', 'express'],
  ['rest api', 'rest apis'],
  ['restful api', 'rest apis'],
  ['restful apis', 'rest apis'],
  ['c plus plus', 'c++'],
]);

function normalizeSkill(skill) {
  if (typeof skill !== 'string') return '';

  const cleaned = skill.trim().toLowerCase().replace(/\s+/g, ' ');
  return skillAliases.get(cleaned) || cleaned;
}

function uniqueSkills(skills) {
  if (!Array.isArray(skills)) return [];

  const seen = new Set();
  return skills.reduce((result, skill) => {
    const normalized = normalizeSkill(skill);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push({ normalized, display: skill.trim() });
    }
    return result;
  }, []);
}

// Compare exact normalized skill names so, for example, Java never matches JavaScript.
export function scoreJobMatch(candidateSkills, jobSkills) {
  const candidate = new Set(uniqueSkills(candidateSkills).map((skill) => skill.normalized));
  const requirements = uniqueSkills(jobSkills);
  const matchedSkills = requirements
    .filter((skill) => candidate.has(skill.normalized))
    .map((skill) => skill.display);
  const missingSkills = requirements
    .filter((skill) => !candidate.has(skill.normalized))
    .map((skill) => skill.display);

  // A job without skill requirements cannot be scored meaningfully.
  const matchScore = requirements.length
    ? Math.round((matchedSkills.length / requirements.length) * 100)
    : 0;

  return { matchScore, matchedSkills, missingSkills };
}
