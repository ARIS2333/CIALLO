/**
 * Transcript Context Extractor Utility
 * 
 * This module provides functionality to extract contextual transcript data based on a given timestamp.
 * It fetches transcript and summary data from the backend and returns:
 * 1. Empty string when no relevant context is found
 * 2. Contextual transcript for the current chapter (with potential adjacent chapter context)
 * 3. Full transcript for the video
 */

import { getTranscript, getSummary } from '../services/api_transcript';
import { timeToSeconds, secondsToTime } from './timeUtils';

interface Chapter {
  start: string;
  end: string;
  title: string;
  summary: string;
}

interface TranscriptEntry {
  time: string;
  text: string;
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
 * Finds the chapter corresponding to the given timestamp
 * @param timestamp Timestamp in seconds
 * @param chapters Array of chapters with start and end times
 * @returns Index of the matching chapter, or -1 if not found
 */
export const findChapterIndex = (timestamp: number, chapters: Chapter[]): number => {
  for (let i = 0; i < chapters.length; i++) {
    const start = timeToSeconds(chapters[i].start);
    const end = timeToSeconds(chapters[i].end);
    
    if (timestamp >= start && timestamp < end) {
      return i;
    }
  }
  
  // If timestamp exactly matches the end of the last chapter, return that index
  if (chapters.length > 0) {
    const lastChapter = chapters[chapters.length - 1];
    if (timestamp === timeToSeconds(lastChapter.end)) {
      return chapters.length - 1;
    }
  }
  
  return -1;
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
  const startSeconds = timeToSeconds(secondsToTime(startTime));
  const endSeconds = timeToSeconds(secondsToTime(endTime));
  
  const relevantEntries = transcriptEntries.filter(entry => {
    const entryTime = timeToSeconds(entry.time);
    return entryTime >= startSeconds && entryTime <= endSeconds;
  });
  
  return relevantEntries.map(entry => `${entry.time}: ${entry.text}`).join('\n');
};

/**
 * Gets transcript context based on timestamp
 * @param videoId The ID of the YouTube video
 * @param timestamp The current timestamp in seconds
 * @returns A promise that resolves to an array [empty string, contextual transcript, full transcript]
 */
export const getTranscriptContext = async (
  videoId: string,
  timestamp: number
): Promise<[string, string, string]> => {
  try {
    // Fetch transcript and summary data
    const [transcriptData, summaryData] = await Promise.all([
      getTranscript(videoId),
      getSummary(videoId)
    ]);

    // If either data is missing, return empty strings
    if (!transcriptData || !summaryData) {
      return ["", "", ""];
    }

    // Parse the transcript string into entries
    const transcriptEntries = parseTranscript(transcriptData.transcript);

    // If there's no summary data with chapters, return the full transcript as contextual
    if (!summaryData.summary?.chapters || !Array.isArray(summaryData.summary.chapters)) {
      return ["", transcriptData.transcript, transcriptData.transcript];
    }

    const chapters: Chapter[] = summaryData.summary.chapters;
    const currentChapterIndex = findChapterIndex(timestamp, chapters);

    // If no chapter found for the timestamp, return empty context
    if (currentChapterIndex === -1) {
      return ["", "", transcriptData.transcript];
    }

    const currentChapter = chapters[currentChapterIndex];
    let contextualTranscript = "";

    // Check for boundary conditions (previous/next chapter within 1 minute)
    const oneMinute = 60;

    // Check if we're within 1 minute of the next chapter
    if (currentChapterIndex < chapters.length - 1) {
      const nextChapter = chapters[currentChapterIndex + 1];
      const nextChapterStart = timeToSeconds(nextChapter.start);
      
      if (timestamp >= nextChapterStart - oneMinute && timestamp < nextChapterStart + oneMinute) {
        // Include 3 minutes from the next chapter
        const nextChapterStartSeconds = timeToSeconds(nextChapter.start);
        const nextChapterEndSeconds = Math.min(
          timeToSeconds(nextChapter.end),
          nextChapterStartSeconds + 3 * 60
        );
        
        contextualTranscript = extractTranscriptInRange(
          transcriptEntries,
          nextChapterStartSeconds,
          nextChapterEndSeconds
        );
      }
    }
    
    // If we haven't found context from adjacent chapters, use current chapter
    if (!contextualTranscript) {
      // Check if we're near the boundary of the previous chapter
      if (currentChapterIndex > 0) {
        const prevChapter = chapters[currentChapterIndex - 1];
        const prevChapterEnd = timeToSeconds(prevChapter.end);
        
        if (timestamp >= prevChapterEnd - oneMinute && timestamp < prevChapterEnd + oneMinute) {
          // Include 3 minutes from the previous chapter
          const prevChapterStartSeconds = Math.max(
            timeToSeconds(prevChapter.start),
            timeToSeconds(prevChapter.end) - 3 * 60
          );
          const prevChapterEndSeconds = timeToSeconds(prevChapter.end);
          
          contextualTranscript = extractTranscriptInRange(
            transcriptEntries,
            prevChapterStartSeconds,
            prevChapterEndSeconds
          );
        }
      }
    }

    // If still no contextual transcript from boundary checks, use the current chapter
    if (!contextualTranscript) {
      contextualTranscript = extractTranscriptInRange(
        transcriptEntries,
        timeToSeconds(currentChapter.start),
        timeToSeconds(currentChapter.end)
      );
    }

    return ["", contextualTranscript, transcriptData.transcript];
  } catch (error) {
    console.error('Error getting transcript context:', error);
    // Return empty strings in case of error
    return ["", "", ""];
  }
};