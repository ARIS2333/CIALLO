/**
 * YouTube服务API调用模块
 * 集中管理所有与YouTube服务相关的API调用
 */

/**
 * 后端YouTube字幕服务的基础URL
 * 由 Backend/youtube_service (基于 youtube-transcript-api) 提供
 */
const API_BASE_URL = "http://127.0.0.1:8003"; // change to your backend URL

interface YouTubeTranscript {
  text: string;
  start: number;
  duration: number;
}

interface YouTubeTranscriptResponse {
  transcript: YouTubeTranscript[];
}

/**
 * Retrieve transcript from a YouTube video
 *
 * 通过HTTP GET请求调用后端 youtube_service，获取指定视频的真实字幕数据。
 *
 * @param videoId - The YouTube video ID to retrieve transcript for
 * @returns Promise with transcript data
 */
export const getYouTubeTranscript_api = async (
  videoId: string
): Promise<YouTubeTranscriptResponse> => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/transcript?videoId=${encodeURIComponent(videoId)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      throw new Error(
        errorBody?.detail || `HTTP error! status: ${response.status}`
      );
    }

    const data = await response.json();
    return { transcript: data.transcript };
  } catch (error) {
    console.error('Error retrieving YouTube transcript:', error);
    throw error;
  }
};
