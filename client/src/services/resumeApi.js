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
