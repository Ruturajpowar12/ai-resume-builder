const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function sendRequest(url, token, body) {
  let response;
  try {
    response = await fetch(`${API_BASE}${url}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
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
  if (!response.ok) throw new Error(result.message || 'Prep request failed.');
  return result;
}

export function generatePrepQuestions(category, token) {
  return sendRequest(`/prep/${category}/questions`, token, {});
}

export function evaluatePrepSession(sessionId, answers, token) {
  return sendRequest(`/prep/${sessionId}/evaluate`, token, { answers });
}
