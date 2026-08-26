/**
 * Transcript and Summary API Service Module
 * Manages all API calls related to YouTube transcripts and segmentation summaries
 */

interface TranscriptData {
  id?: string;
  videoId: string;
  transcript: string;
  timestamp?: string;
}

interface SummaryData {
  id?: string;
  videoId: string;
  summary: any; // The segmentation result object
  timestamp?: string;
}

/**
 * 获取指定视频的转录文本
 * 
 * 此函数通过HTTP GET请求从后端数据库获取指定视频的转录文本。
 * 
 * @param videoId - 要获取转录文本的视频ID
 * @returns 返回一个Promise，包含该视频的转录文本数据
 */
export const getTranscript = async (videoId: string): Promise<TranscriptData | null> => {
  try {
    const API_BASE_URL = "http://127.0.0.1:8002/db/api/v1";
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
    console.log('Success-getTranscript:', data);
    return data;
  } catch (error) {
    console.error('Error fetching transcript:', error);
    throw error;
  }
};

/**
 * 保存视频转录文本到数据库
 * 
 * 此函数通过HTTP POST请求将视频转录文本保存到后端数据库。
 * 
 * @param transcriptData - 要保存的转录文本数据
 * @returns 返回一个Promise，包含保存后的转录文本数据
 */
export const saveTranscript = async (transcriptData: Omit<TranscriptData, 'id' | 'timestamp'>): Promise<TranscriptData> => {
  try {
    const API_BASE_URL = "http://127.0.0.1:8002/db/api/v1";
    const response = await fetch(`${API_BASE_URL}/saveTranscript?collection=transcripts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(transcriptData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-saveTranscript:', data);
    return data;
  } catch (error) {
    console.error('Error saving transcript:', error);
    throw error;
  }
};

/**
 * 获取指定视频的摘要
 * 
 * 此函数通过HTTP GET请求从后端数据库获取指定视频的分割摘要。
 * 
 * @param videoId - 要获取摘要的视频ID
 * @returns 返回一个Promise，包含该视频的摘要数据
 */
export const getSummary = async (videoId: string): Promise<SummaryData | null> => {
  try {
    const API_BASE_URL = "http://127.0.0.1:8002/db/api/v1";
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
    console.log('Success-getSummary:', data);
    return data;
  } catch (error) {
    console.error('Error fetching summary:', error);
    throw error;
  }
};

/**
 * 保存视频摘要到数据库
 * 
 * 此函数通过HTTP POST请求将视频摘要保存到后端数据库。
 * 
 * @param summaryData - 要保存的摘要数据
 * @returns 返回一个Promise，包含保存后的摘要数据
 */
export const saveSummary = async (summaryData: Omit<SummaryData, 'id' | 'timestamp'>): Promise<SummaryData> => {
  try {
    const API_BASE_URL = "http://127.0.0.1:8002/db/api/v1";
    const response = await fetch(`${API_BASE_URL}/saveSummary?collection=summaries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(summaryData),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Success-saveSummary:', data);
    return data;
  } catch (error) {
    console.error('Error saving summary:', error);
    throw error;
  }
};