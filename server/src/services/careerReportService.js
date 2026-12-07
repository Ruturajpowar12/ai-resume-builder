import { requestJsonCompletion } from './llmService.js';

function shortText(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

export async function buildCareerReport(context) {
  const result = await requestJsonCompletion({
    systemPrompt: 'You are a practical career coach for early-career software candidates. Use only the supplied evidence. Do not invent achievements, credentials, or job openings. Return JSON with summary (string), strengths (array of concise strings), focusAreas (array), and roadmap (array of objects with timeframe, action, reason). Give a realistic 3-to-5-step roadmap for the next 30 to 90 days. Label recommendations as suggestions, not guarantees.',
    userPrompt: JSON.stringify(context),
    temperature: 0.3,
  });

  const data = result.data;
  const summary = shortText(data?.summary, 2000);
  const strengths = Array.isArray(data?.strengths)
    ? data.strengths.map((item) => shortText(item, 300)).filter(Boolean).slice(0, 8)
    : [];
  const focusAreas = Array.isArray(data?.focusAreas)
    ? data.focusAreas.map((item) => shortText(item, 300)).filter(Boolean).slice(0, 8)
    : [];
  const roadmap = Array.isArray(data?.roadmap)
    ? data.roadmap.map((step) => ({
      timeframe: shortText(step?.timeframe, 80),
      action: shortText(step?.action, 500),
      reason: shortText(step?.reason, 500),
    })).filter((step) => step.timeframe && step.action).slice(0, 6)
    : [];

  if (!result.success || !summary || strengths.length === 0 || roadmap.length < 3) {
    return { success: false, data: null, error: 'The report provider returned an incomplete career roadmap.' };
  }
  return { success: true, data: { summary, strengths, focusAreas, roadmap }, error: null };
}
