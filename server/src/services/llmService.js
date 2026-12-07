import { env } from '../config/env.js';

const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const BASE_RETRY_DELAY_MS = 250;

function makeError(message, statusCode = 502, retryable = false) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.retryable = retryable;
  return error;
}

function providerHttpMessage(status) {
  if (status === 401) return 'The LLM provider rejected the API key. Check that LLM_API_KEY belongs to LLM_BASE_URL.';
  if (status === 403) return 'The LLM provider denied access. Check account permissions, quota, and model access.';
  if (status === 404) return 'The LLM endpoint or model was not found. Check LLM_BASE_URL and LLM_MODEL.';
  if (status === 429) return 'The LLM provider rate-limited the request. Check quota or try again later.';
  return `LLM provider returned HTTP ${status}.`;
}

function networkFailureMessage(error) {
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return 'The LLM provider request timed out. Check LLM_TIMEOUT_MS and provider availability.';
  }
  const code = error?.cause?.code || error?.code;
  if (['EACCES', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT'].includes(code)) {
    return `The LLM provider connection failed (${code}). Check outbound network access, DNS, and firewall settings.`;
  }
  return 'The LLM provider could not be reached after retrying. Check the provider URL and network connection.';
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function getJsonCandidate(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const source = fenced ? fenced[1] : trimmed;
  const firstOpen = source.search(/[\[{]/);

  if (firstOpen < 0) return source;

  const opening = source[firstOpen];
  const closing = opening === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = firstOpen; index < source.length; index += 1) {
    const character = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
      continue;
    }

    if (character === '"') inString = true;
    else if (character === opening) depth += 1;
    else if (character === closing) {
      depth -= 1;
      if (depth === 0) return source.slice(firstOpen, index + 1);
    }
  }

  return source.slice(firstOpen);
}

// Return a result object so invalid model output never escapes as a JSON.parse exception.
export function parseJsonSafely(text, fallback = null) {
  if (typeof text !== 'string') {
    return { success: false, data: fallback, error: 'Model output was not text.' };
  }

  try {
    return { success: true, data: JSON.parse(getJsonCandidate(text)), error: null };
  } catch {
    return { success: false, data: fallback, error: 'Model output did not contain valid JSON.' };
  }
}

function getMessageContent(result) {
  const content = result?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.filter((part) => typeof part?.text === 'string').map((part) => part.text).join('\n');
  }
  throw makeError('The LLM provider returned an empty or unsupported response.');
}

export async function requestChatCompletion({ messages, temperature = 0.2, jsonMode = false }) {
  if (!env.llmApiKey || !env.llmModel) {
    throw makeError('LLM_API_KEY and LLM_MODEL must be configured.', 503);
  }

  const endpoint = `${env.llmBaseUrl.replace(/\/+$/, '')}/chat/completions`;
  const body = {
    model: env.llmModel,
    messages,
    temperature,
    ...(jsonMode && { response_format: { type: 'json_object' } }),
  };

  for (let attempt = 0; attempt <= env.llmMaxRetries; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.llmApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(env.llmTimeoutMs),
      });

      if (!response.ok) {
        const retryable = RETRYABLE_STATUSES.has(response.status);
        const error = makeError(providerHttpMessage(response.status), 502, retryable);
        if (!retryable || attempt === env.llmMaxRetries) throw error;
        await wait(BASE_RETRY_DELAY_MS * (2 ** attempt));
        continue;
      }

      let result;
      try {
        result = await response.json();
      } catch {
        throw makeError('The LLM provider returned invalid response data.');
      }
      return getMessageContent(result);
    } catch (error) {
      if (error.statusCode && (!error.retryable || attempt === env.llmMaxRetries)) throw error;
      if (attempt === env.llmMaxRetries) throw makeError(networkFailureMessage(error), 503);
      await wait(BASE_RETRY_DELAY_MS * (2 ** attempt));
    }
  }

  throw makeError('The LLM provider could not be reached after retrying.');
}

export async function requestJsonCompletion({ systemPrompt, userPrompt, temperature = 0.2 }) {
  const content = await requestChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature,
    jsonMode: true,
  });

  return parseJsonSafely(content);
}
