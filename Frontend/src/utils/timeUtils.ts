/**
 * Time utilities module
 * Contains functions for time conversion and formatting
 */

/**
 * Converts time string (HH:MM:SS) to seconds
 * @param timeStr Time string in HH:MM:SS format
 * @returns Time in seconds
 */
export const timeToSeconds = (timeStr: string): number => {
  const [hours, minutes, seconds] = timeStr.split(':').map(Number);
  return hours * 3600 + minutes * 60 + seconds;
};

/**
 * Converts seconds to time string (HH:MM:SS)
 * @param seconds Time in seconds
 * @returns Time string in HH:MM:SS format
 */
export const secondsToTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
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

/**
 * Parses time string to seconds
 * @param timeStr The time string (e.g., "300", "5m30s", "2h15m", etc.)
 * @returns The time in seconds
 */
export const parseTimeStringToSeconds = (timeStr: string): number => {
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