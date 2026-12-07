const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function parseResponse(response) {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned an unreadable response.');
  }
  if (!response.ok) throw new Error(result.message || 'Career report request failed.');
  return result;
}

export async function getLatestReport(token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/reports/latest`, { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return parseResponse(response);
}

export async function generateCareerReport(token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/reports/generate`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return parseResponse(response);
}
