const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export async function getJobMatches(token, resumeId, skills = '') {
  const params = new URLSearchParams();
  if (resumeId) params.set('resumeId', resumeId);
  if (skills.trim()) params.set('skills', skills.trim());
  const query = params.size ? `?${params.toString()}` : '';
  let response;
  try {
    response = await fetch(`${API_BASE}/jobs/matches${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned an unreadable response.');
  }
  if (!response.ok) throw new Error(result.message || 'Could not load job matches.');
  return result;
}
