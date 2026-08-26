import React, { useState, useEffect } from 'react';

// Types for our data
interface ChatMessageInDB {
  id: string;
  sessionId: string;
  role: string;
  content: string;
  timestamp: string;
}

interface TranscriptData {
  id: string;
  videoId: string;
  transcript: string;
  timestamp?: string;
}

interface SummaryData {
  id: string;
  videoId: string;
  summary: any;
  timestamp?: string;
}

interface VideoData {
  videoId: string;
  chatMessages: ChatMessageInDB[];
  transcript: TranscriptData | null;
  summary: SummaryData | null;
}

interface VideoDataDisplayProps {
  videoData: VideoData;
  loading: boolean;
  onDeleteAllData: () => void;
  onDeleteAllChatMessages: () => void;
  onDeleteMessage: (messageId: string) => void;
  onExportData: (videoData: VideoData) => void; // Added export function prop
}

const VideoDataDisplay: React.FC<VideoDataDisplayProps> = ({
  videoData,
  loading,
  onDeleteAllData,
  onDeleteAllChatMessages,
  onDeleteMessage,
  onExportData // Added export function prop
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [key, setKey] = useState(0); // Key to force re-render and animation on video change

  useEffect(() => {
    // Reset visibility when video data changes
    setIsVisible(false);
    // Trigger the visibility animation after a small delay to ensure re-render
    const timer = setTimeout(() => {
      setIsVisible(true);
      // Update the key to force a re-render and trigger the animation
      setKey(prev => prev + 1);
    }, 10);
    return () => clearTimeout(timer);
  }, [videoData]);

  if (loading) {
    return <div className="loading">Loading video data...</div>;
  }

  return (
    <div key={key} className={`video-data-display ${isVisible ? 'fade-in' : 'fade-out'}`}>
      <div className="header">
        <h3>Video ID: {videoData.videoId}</h3>
        <div className="header-buttons">
          <button
            className="export-btn"
            onClick={() => onExportData(videoData)}
            title="Export video data"
          >
            📥 Export Data
          </button>
          <button className="delete-all-btn" onClick={onDeleteAllData}>
            🗑️ Delete All Data
          </button>
        </div>
      </div>

      {/* Chat Messages Section */}
      <div className="section">
        <div className="section-header">
          <h4>Chat Messages ({videoData.chatMessages.length})</h4>
          {videoData.chatMessages.length > 0 && (
            <button className="action-btn clear-all" onClick={onDeleteAllChatMessages}>
              Clear All Messages
            </button>
          )}
        </div>

        {videoData.chatMessages.length > 0 ? (
          <div className="messages-container">
            {videoData.chatMessages.map((message) => (
              <div key={message.id} className={`message ${message.role}`}>
                <div className="message-header">
                  <span className="role-badge">{message.role}</span>
                  <span className="timestamp">{new Date(message.timestamp).toLocaleString()}</span>
                  <button
                    className="delete-message-btn"
                    onClick={() => onDeleteMessage(message.id)}
                  >
                    🗑️
                  </button>
                </div>
                <div className="message-content">
                  {message.content}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No chat messages found for this video ID.</div>
        )}
      </div>

      {/* Transcript Section */}
      <div className="section">
        <h4>Transcript</h4>
        {videoData.transcript ? (
          <div className="transcript-content">
            <div className="content-text">{videoData.transcript.transcript}</div>
          </div>
        ) : (
          <div className="empty-state">No transcript found for this video ID.</div>
        )}
      </div>

      {/* Summary Section */}
      <div className="section">
        <h4>Summary</h4>
        {videoData.summary ? (
          <div className="summary-content">
            <div className="content-text">{JSON.stringify(videoData.summary.summary, null, 2)}</div>
          </div>
        ) : (
          <div className="empty-state">No summary found for this video ID.</div>
        )}
      </div>
    </div>
  );
};

export default VideoDataDisplay;