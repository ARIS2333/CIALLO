/**
 * Extracts YouTube video ID from various YouTube URL formats
 * @param url The URL to extract the video ID from
 * @returns The YouTube video ID if found, or null if not a YouTube URL or ID not found
 */
export const extractYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;

  // Handle various YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^"&?/ ]+)/,
    /youtube\.com\/v\/([^"&?/ ]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
    /youtube\.be\/([^&\n?#]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
};

/**
 * Extracts YouTube timestamp from various URL formats
 * @param url The URL to extract the timestamp from
 * @returns The timestamp in seconds if found, or null if not found
 */
export const extractYouTubeTimestamp = (url: string): number | null => {
  if (!url) return null;

  // Look for t=, time=, start= parameters in the URL
  const patterns = [
    /[?&](?:t|time|start)=(\d+)(?:s|seconds|m|min|minutes|h|hours?)?/i, // t=300 or t=5m etc
    /[?&](?:t|time|start)=(\d+\.?\d*[mhst])/i, // Handle formats like t=5m30s
    /#t=(\d+)(?:s|seconds|m|min|minutes|h|hours?)?/i // Hash format #t=300
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      const timeStr = match[1];
      return parseTimeStringToSeconds(timeStr);
    }
  }

  return null;
};

/**
 * Parses time string to seconds
 * @param timeStr The time string (e.g., "300", "5m30s", "2h15m", etc.)
 * @returns The time in seconds
 */
const parseTimeStringToSeconds = (timeStr: string): number => {
  // Handle simple numeric value (seconds)
  const simpleNumber = parseInt(timeStr, 10);
  if (!isNaN(simpleNumber) && timeStr === simpleNumber.toString()) {
    return simpleNumber;
  }

  // Handle complex time format like 2h15m30s
  let totalSeconds = 0;
  
  // Match hours, minutes, seconds in formats like 2h15m30s
  const hourMatch = timeStr.match(/(\d+)h/);
  const minMatch = timeStr.match(/(\d+)m/);
  const secMatch = timeStr.match(/(\d+)s/);
  
  if (hourMatch) {
    totalSeconds += parseInt(hourMatch[1], 10) * 3600;
  }
  
  if (minMatch) {
    totalSeconds += parseInt(minMatch[1], 10) * 60;
  }
  
  if (secMatch) {
    totalSeconds += parseInt(secMatch[1], 10);
  }
  
  return totalSeconds || (isNaN(simpleNumber) ? 0 : simpleNumber);
};

/**
 * Formats seconds to a readable time format (HH:MM:SS or MM:SS)
 * @param seconds The time in seconds
 * @returns Formatted time string
 */
export const formatTime = (seconds: number): string => {
  if (seconds < 0) return "0:00";
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};