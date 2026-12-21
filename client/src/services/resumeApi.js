const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function readResponse(response) {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok) throw new Error(result.message || "Resume request failed.");
  return result;
}

function normalizeHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return value;
  const trimmed = value.trim();
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol)) return trimmed;
    if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') return trimmed;
    return parsed.href;
  } catch {
    return trimmed;
  }
}

function normalizeBuilderUrls(data) {
  return {
    ...data,
    personalInfo: {
      ...data.personalInfo,
      linkedin: normalizeHttpUrl(data.personalInfo?.linkedin),
      website: normalizeHttpUrl(data.personalInfo?.website),
    },
    projects: (data.projects || []).map((project) => ({
      ...project,
      url: normalizeHttpUrl(project.url),
    })),
  };
}

export async function uploadResume(file, token) {
  const formData = new FormData();
  formData.append("resume", file);
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
  } catch {
    throw new Error("Could not reach CareerPilot AI. Check that the API server is running.");
  }
  return readResponse(response);
}

export async function processResume(resumeId, action, token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/${resumeId}/${action}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Could not reach CareerPilot AI. Check that the API server is running.");
  }
  return readResponse(response);
}

export async function createBuilderResume(token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/builder`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return readResponse(response);
}

export async function getBuilderResume(resumeId, token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/${resumeId}/builder`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return readResponse(response);
}

export async function saveBuilderResume(resumeId, data, visibility, token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/${resumeId}/builder`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: normalizeBuilderUrls(data), visibility }),
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return readResponse(response);
}

export async function updateResumeVisibility(resumeId, visibility, token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/${resumeId}/visibility`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ visibility }),
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return readResponse(response);
}

export async function enhanceResumeSection(resumeId, section, content, token, resumeContext = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/${resumeId}/improve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ section, content, resumeContext }),
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return readResponse(response);
}

export async function getPublicResume(shareId) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/public/${encodeURIComponent(shareId)}`);
  } catch {
    throw new Error('Could not reach the public resume. Check your connection.');
  }
  return readResponse(response);
}

export async function deleteResume(resumeId, token) {
  let response;
  try {
    response = await fetch(`${API_BASE}/resumes/${resumeId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('Could not reach CareerPilot AI. Check that the API server is running.');
  }
  return readResponse(response);
}
