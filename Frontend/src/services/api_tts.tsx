// TTS服务配置 - New API approach

/**
 * TTS服务API调用模块
 * 集中管理所有与TTS服务相关的API调用
 */

/**
 * Synthesize text to audio data
 * 
 * This function calls the new TTS endpoint that returns base64 encoded audio data.
 * It sends sentences to the backend TTS service which processes them using threading.
 * 
 * @param sentences - Array of sentences to synthesize into audio data
 * @returns Promise with base64 encoded audio data for each sentence
 */
export const synthesizeTTS_api = async (
  sentences: string[]
): Promise<{ audio_data: string[] }> => {
  try {
    // Directly call the backend TTS service
    const response = await fetch('http://127.0.0.1:8001/synthesize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        sentences: sentences
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error synthesizing TTS:', error);
    throw error;
  }
};