/**
 * Transcript utilities module
 * Contains functions for processing and managing transcript data
 */

import { getTranscript } from '../services/api_transcript';
import { timeToSeconds } from './timeUtils';

export interface TranscriptEntry {
  time: string;
  text: string;
}

export interface Chapter {
  start: string;
  end: string;
  title: string;
  summary: string;
}

/**
 * Parses the transcript string into an array of time-text pairs
 * @param transcriptString Transcript string with time prefixes
 * @returns Array of TranscriptEntry objects
 */
export const parseTranscript = (transcriptString: string): TranscriptEntry[] => {
  const entries: TranscriptEntry[] = [];
  const lines = transcriptString.split('\n');

  for (const line of lines) {
    const match = line.match(/^(\d{2}:\d{2}:\d{2}): (.+)$/);
    if (match) {
      entries.push({
        time: match[1],
        text: match[2]
      });
    }
  }

  return entries;
};

/**
 * Extracts transcript lines within a given time range
 * @param transcriptEntries Array of parsed transcript entries
 * @param startTime Start time in seconds
 * @param endTime End time in seconds
 * @returns Transcript text within the time range
 */
export const extractTranscriptInRange = (
  transcriptEntries: TranscriptEntry[],
  startTime: number,
  endTime: number
): string => {
  const startSeconds = timeToSeconds(startTime.toString().padStart(8, '0'));
  const endSeconds = timeToSeconds(endTime.toString().padStart(8, '0'));

  const relevantEntries = transcriptEntries.filter(entry => {
    const entryTime = timeToSeconds(entry.time);
    return entryTime >= startSeconds && entryTime <= endSeconds;
  });

  return relevantEntries.map(entry => `${entry.time}: ${entry.text}`).join('\n');
};

/**
 * Gets relevant transcript data based on video ID and timestamp
 * @param videoId The ID of the YouTube video
 * @param timestamp The current timestamp in seconds
 * @returns Relevant transcript text or empty string
 */
export const getRelevantTranscript = async (
  videoId: string,
  timestamp: number
): Promise<string> => {
  try {
    // Fetch transcript data
    const transcriptData = await getTranscript(videoId);

    if (!transcriptData) {
      return "";
    }

    // Parse the transcript string into entries
    const transcriptEntries = parseTranscript(transcriptData.transcript);

    // Find entries near the current timestamp
    const relevantEntries = transcriptEntries.filter(entry => {
      const entryTime = timeToSeconds(entry.time);
      // Consider entries within a range around the current timestamp
      const timeRange = 30; // 30 seconds before and after
      return entryTime >= (timestamp - timeRange) && entryTime <= (timestamp + timeRange);
    });

    return relevantEntries.map(entry => `${entry.time}: ${entry.text}`).join('\n');
  } catch (error) {
    console.error('Error getting relevant transcript:', error);
    return "";
  }
};