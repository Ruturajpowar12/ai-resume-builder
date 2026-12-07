const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

async function requestProfile(token, method = 'GET', body) {
  let response;
  try {
    response = await fetch(`${API_BASE}/auth/profile`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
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
  if (!response.ok) throw new Error(result.message || 'Could not update your profile.');
  return result;
}

export function getProfile(token) {
  return requestProfile(token);
}

export function updateProfile(profile, token) {
  return requestProfile(token, 'PATCH', profile);
}
