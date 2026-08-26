/**
 * Extracts a JSON object from a raw LLM text response.
 *
 * LLMs don't reliably return clean JSON even when asked to: the response can
 * be wrapped in markdown code fences, double-stringified, or have stray
 * quotes around it. This tries a series of increasingly lenient strategies
 * before giving up.
 */
export function extractJsonFromLLMResponse<T = unknown>(raw: string): T {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
  } catch {
    // fall through to the more lenient strategies below
  }

  const cleaned = raw
    .replace(/```json\n?/g, '')
    .replace(/```\s*json\n?/g, '')
    .replace(/```/g, '')
    .replace(/^\s*[`'"]+|[`'"]+\s*$/g, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // fall through
  }

  try {
    const unquoted = cleaned.replace(/^["']|["']$/g, '').trim();
    return JSON.parse(unquoted);
  } catch {
    // fall through
  }

  // Last resort: find the first balanced {...} block via brace matching
  let braceCount = 0;
  let startIdx = -1;
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === '{') {
      if (braceCount === 0) startIdx = i;
      braceCount++;
    } else if (cleaned[i] === '}') {
      braceCount--;
      if (braceCount === 0 && startIdx !== -1) {
        return JSON.parse(cleaned.substring(startIdx, i + 1));
      }
    }
  }

  throw new Error('Could not extract valid JSON from LLM response');
}
