/**
 * Utility function to export video data (chat history, transcript, summary) to a local JSON file
 * @param videoData - The video data to export
 * @param filename - Optional custom filename (without extension)
 */
export const exportVideoData = (videoData: any, filename?: string) => {
  try {
    // Prepare the data to be exported
    const exportData = {
      videoId: videoData.videoId,
      timestamp: new Date().toISOString(),
      chatMessages: videoData.chatMessages || [],
      transcript: videoData.transcript || null,
      summary: videoData.summary || null
    };

    // Create a JSON string from the data
    const jsonString = JSON.stringify(exportData, null, 2);

    // Create a Blob object with the JSON string
    const blob = new Blob([jsonString], { type: 'application/json' });

    // Create a download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    // Use provided filename or generate default filename
    const exportFilename = filename || `video-data-${videoData.videoId}-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
    link.download = exportFilename;

    // Trigger the download
    document.body.appendChild(link);
    link.click();

    // Clean up: remove the link and revoke the object URL
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting video data:', error);
    alert('Failed to export video data. Please try again.');
  }
};