import type { ChatMessageInDB } from '../types/chat';

// Define interfaces for transcript and summary data
export interface TranscriptData {
  id: string;
  videoId: string;
  transcript: string;
  timestamp?: string;
}

export interface SummaryData {
  id: string;
  videoId: string;
  summary: any; // The segmentation result object
  timestamp?: string;
}

/**
 * Database management API service
 * Provides functions for managing the backend database including search and delete operations
 */
const API_BASE_URL = "http://127.0.0.1:8002/db/api/v1"; // Backend TinyDB service URL

/**
 * Get all chat messages for a specific session/video ID
 */
export const getChatMessagesBySessionId = async (sessionId: string): Promise<ChatMessageInDB[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/getMessages?sessionId=${encodeURIComponent(sessionId)}&collection=chatmessages`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-getChatMessagesBySessionId:', data);
    return data;
  } catch (error) {
    console.error('Error fetching chat messages:', error);
    throw error;
  }
};

/**
 * Get transcript data for a specific video ID
 */
export const getTranscriptByVideoId = async (videoId: string): Promise<TranscriptData | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/getTranscript?videoId=${encodeURIComponent(videoId)}&collection=transcripts`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null; // No transcript found for this video
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-getTranscriptByVideoId:', data);
    return data;
  } catch (error) {
    console.error('Error fetching transcript:', error);
    throw error;
  }
};

/**
 * Get summary data for a specific video ID
 */
export const getSummaryByVideoId = async (videoId: string): Promise<SummaryData | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/getSummary?videoId=${encodeURIComponent(videoId)}&collection=summaries`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null; // No summary found for this video
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-getSummaryByVideoId:', data);
    return data;
  } catch (error) {
    console.error('Error fetching summary:', error);
    throw error;
  }
};

/**
 * Get all unique video/session IDs from all collections
 */
export const getAllVideoIds = async (): Promise<string[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/getAllVideoIds`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-getAllVideoIds:', data);
    return data.videoIds || [];
  } catch (error) {
    console.error('Error fetching all video IDs:', error);
    throw error;
  }
};

/**
 * Delete all messages for a specific session ID
 */
export const deleteAllChatMessagesBySessionId = async (sessionId: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/deleteMessagesBySessionId?sessionId=${encodeURIComponent(sessionId)}&collection=chatmessages`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-deleteAllChatMessagesBySessionId:', data);
    return data.deleted_count >= 0; // Returns true if deletion was attempted
  } catch (error) {
    console.error('Error deleting all chat messages by session ID:', error);
    throw error;
  }
};

/**
 * Delete specific chat message by ID
 */
export const deleteChatMessageById = async (messageId: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/deleteMessageById?messageId=${encodeURIComponent(messageId)}&collection=chatmessages`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-deleteChatMessageById:', data);
    return data.deleted;
  } catch (error) {
    console.error('Error deleting chat message by ID:', error);
    throw error;
  }
};



/**
 * Delete all data (chat messages, transcript, summary) for a specific video ID
 */
export const deleteAllDataByVideoId = async (videoId: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/deleteDataByVideoId?videoId=${encodeURIComponent(videoId)}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-deleteAllDataByVideoId:', data);
    return data.deleted_count >= 0; // Returns true if deletion was attempted
  } catch (error) {
    console.error('Error deleting all data by video ID:', error);
    throw error;
  }
};

/**
 * Search for video IDs that match a search term
 */
export const searchVideoIds = async (searchTerm: string): Promise<string[]> => {
  try {
    // First get all video IDs, then filter on the frontend
    const allVideoIds = await getAllVideoIds();
    const filteredVideoIds = allVideoIds.filter(videoId => 
      videoId.toLowerCase().includes(searchTerm.toLowerCase())
    );
    return filteredVideoIds;
  } catch (error) {
    console.error('Error searching video IDs:', error);
    throw error;
  }
};