const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export async function submitAuthForm(path, values) {
  let response;
  try {
    response = await fetch(`${API_BASE}/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
  } catch {
    throw new Error(
      "Could not reach CareerPilot AI. Check that the API server is running.",
    );
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok) throw new Error(result.message || "Authentication failed.");
  return result;
}

export function requestPasswordReset(email) {
  return submitAuthForm('forgot-password', { email });
}

export function changePasswordWithResetToken(token, password) {
  return submitAuthForm('reset-password', { token, password });
}
