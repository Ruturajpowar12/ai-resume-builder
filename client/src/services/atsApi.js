const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function parseResponse(response) {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }
  if (!response.ok) throw new Error(result.message || "ATS analysis failed.");
  return result;
}

export async function getAtsReports(resumeId, token) {
  const response = await fetch(`${API_BASE}/resumes/${resumeId}/ats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseResponse(response);
}

export async function analyzeAts(resumeId, jobDescription, token, targetRole = '') {
  const response = await fetch(`${API_BASE}/resumes/${resumeId}/ats`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ jobDescription, targetRole }),
  });
  return parseResponse(response);
}
