// src/utils/parseMurasameResponse.ts

/**
 * Parse Murasame's tagged reply into structured data
 * @param {string} response - AI's raw output (multi-line string)
 * @returns {Array<{emotion: string, text: string, action: string}>}
 */
export function parseMurasameResponse(response: string) {
  if (!response) return [];

  // Match pattern: [emotion] sentence {action}
  const regex = /\[([^\]]+)\]\s*(.*?)\s*\{([^}]+)\}/g;

  const result: { emotion: string; text: string; action: string }[] = [];
  let match;

  while ((match = regex.exec(response)) !== null) {
    const [, emotion, text, action] = match;
    result.push({
      emotion: emotion.trim(),
      text: text.trim(),
      action: action.trim(),
    });
  }

  return result;
}

/*
Example output:
[
  {
    emotion: "neutral",
    text: "Recursion is when a function calls itself to solve smaller versions of the same problem.",
    action: "remain still"
  },
  {
    emotion: "thoughtful",
    text: "It’s powerful, but it needs a base case to stop repeating forever.",
    action: "tilt head"
  },
  {
    emotion: "happy",
    text: "Once you get the logic flow, it feels kind of elegant, doesn’t it, Go-shujin?",
    action: "sway left and right"
  }
]
*/


interface Segment {
  emotion: string;
  text: string;
  action: string;
}

/**
 * Extracts texts, emotions, and actions from an array of segments.
 * 
 * const data = [
  {
    emotion: "neutral",
    text: "Recursion is when a function calls itself to solve smaller versions of the same problem.",
    action: "remain still",
  },
  {
    emotion: "thoughtful",
    text: "It’s powerful, but it needs a base case to stop repeating forever.",
    action: "tilt head",
  },
  {
    emotion: "happy",
    text: "Once you get the logic flow, it feels kind of elegant, doesn’t it, Go-shujin?",
    action: "sway left and right",
  },
];

const { texts, emotions, actions } = extractData(data);

console.log(texts);
// ["Recursion is when a function calls itself...", "It’s powerful...", "Once you get..."]

console.log(emotions);
// ["neutral", "thoughtful", "happy"]

console.log(actions);
// ["remain still", "tilt head", "sway left and right"]

 *
 * @param segments - Array of segment objects
 * @returns An object with three arrays: texts, emotions, and actions
 */
export function extractData(segments: Segment[]) {
  const texts = segments.map((s) => s.text);
  const emotions = segments.map((s) => s.emotion);
  const actions = segments.map((s) => s.action);

  return { texts, emotions, actions };
}

