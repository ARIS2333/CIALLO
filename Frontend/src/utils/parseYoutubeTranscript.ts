/**
 * Utility functions for processing YouTube transcripts
 * Handles parsing, formatting, and time conversion for YouTube captions
 */

interface YouTubeTranscript {
  text: string;
  start: number;
  duration: number;
}

/**
 * Represents a parsed YouTube transcript entry with formatted time information
 */
interface ParsedTranscriptEntry {
  text: string;
  startTimeFormatted: string; // Format: HH:MM:SS
  endTimeFormatted: string;   // Format: HH:MM:SS
}

/**
 * Converts seconds to hours, minutes, and seconds
 * @param seconds - Time in seconds
 * @returns Object with hours, minutes, and seconds
 */
const secondsToHMS = (seconds: number): { hours: number; minutes: number; seconds: number } => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  
  return { hours, minutes, seconds: remainingSeconds };
};

/**
 * Formats time as HH:MM:SS
 * @param hours - Hours
 * @param minutes - Minutes
 * @param seconds - Seconds
 * @returns Formatted time string
 */
const formatTime = (hours: number, minutes: number, seconds: number): string => {
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${Math.floor(seconds).toString().padStart(2, '0')}`;
};

/**
 * Parses and formats YouTube transcript data
 * 
 * This function takes the raw YouTube transcript data and processes it to:
 * - Compute the end time for each caption
 * - Convert start and end times to hours, minutes, seconds format
 * - Create formatted time strings (HH:MM:SS)
 * 
 * @param transcript - The raw YouTube transcript data from the API
 * @returns Array of processed transcript entries with formatted time information
 */
export const parseYouTubeTranscript = (transcript: YouTubeTranscript[]): ParsedTranscriptEntry[] => {
  return transcript.map(entry => {
    // Calculate end time
    const endTime = entry.start + entry.duration;
    
    // Convert start and end times to hours, minutes, seconds
    const startHMS = secondsToHMS(entry.start);
    const endHMS = secondsToHMS(endTime);
    
    // Format start and end times as HH:MM:SS
    const startTimeFormatted = formatTime(startHMS.hours, startHMS.minutes, startHMS.seconds);
    const endTimeFormatted = formatTime(endHMS.hours, endHMS.minutes, endHMS.seconds);
    
    return {
      text: entry.text,
      startTimeFormatted,
      endTimeFormatted,
    };
  });
};