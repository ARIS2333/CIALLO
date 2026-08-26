import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import VideoIdList from './components/VideoIdList';
import VideoDataDisplay from './components/VideoDataDisplay';
import { exportVideoData } from '../utils/exportData';
import './styles.css';

// Import the database management service
import {
  getAllVideoIds,
  getChatMessagesBySessionId,
  getTranscriptByVideoId,
  getSummaryByVideoId,
  deleteAllDataByVideoId,
  deleteAllChatMessagesBySessionId,
  deleteChatMessageById
} from '../services/api_db';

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

interface VideoIdItem {
  id: string;
  hasChatMessages: boolean;
  hasTranscript: boolean;
  hasSummary: boolean;
}

const OptionsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'system' | 'data' | 'customization'>('data');
  const [searchTerm, setSearchTerm] = useState('');
  const [videoData, setVideoData] = useState<VideoData | null>(null);
  const [loading, setLoading] = useState(false);
  const [allVideoIds, setAllVideoIds] = useState<VideoIdItem[]>([]);
  const [filteredVideoIds, setFilteredVideoIds] = useState<VideoIdItem[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);

  // Load all video IDs on component mount
  useEffect(() => {
    if (activeTab === 'data') {
      loadAllVideoIds();
    }
  }, [activeTab]);

  const loadAllVideoIds = async () => {
    try {
      setLoading(true);
      const ids = await getAllVideoIds();
      
      // Determine which video IDs have different types of data
      const detailedIds: VideoIdItem[] = await Promise.all(ids.map(async (id) => {
        // For performance reasons, we'll assume all exist for now, 
        // but in a real implementation we'd check each individually
        try {
          const [chatMessages, transcript, summary] = await Promise.allSettled([
            getChatMessagesBySessionId(id),
            getTranscriptByVideoId(id),
            getSummaryByVideoId(id)
          ]);
          
          return {
            id,
            hasChatMessages: chatMessages.status === 'fulfilled' && chatMessages.value.length > 0,
            hasTranscript: transcript.status === 'fulfilled' && transcript.value !== null,
            hasSummary: summary.status === 'fulfilled' && summary.value !== null
          };
        } catch (error) {
          return {
            id,
            hasChatMessages: false,
            hasTranscript: false,
            hasSummary: false
          };
        }
      }));
      
      setAllVideoIds(detailedIds);
      setFilteredVideoIds(detailedIds);
    } catch (error) {
      console.error('Error loading video IDs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    try {
      setLoading(true);
      if (searchTerm.trim()) {
        // Filter video IDs based on search term
        const filtered = allVideoIds.filter(item =>
          item.id.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setFilteredVideoIds(filtered);
      } else {
        // Show all if search term is empty
        setFilteredVideoIds(allVideoIds);
      }
    } catch (error) {
      console.error('Error searching video IDs:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadVideoData = async (videoId: string) => {
    try {
      setLoading(true);
      setSelectedVideoId(videoId);

      // Fetch all related data for the videoId
      const [chatMessages, transcript, summary] = await Promise.all([
        getChatMessagesBySessionId(videoId),
        getTranscriptByVideoId(videoId),
        getSummaryByVideoId(videoId)
      ]);

      setVideoData({
        videoId,
        chatMessages,
        transcript: transcript || null,
        summary: summary || null
      });
    } catch (error) {
      console.error('Error loading video data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVideoData = async (videoId: string) => {
    if (window.confirm(`Are you sure you want to delete ALL data for video ID: ${videoId}? This includes all chat messages, transcript, and summary.`)) {
      try {
        setLoading(true);
        await deleteAllDataByVideoId(videoId);
        // Refresh the list after deletion
        await loadAllVideoIds();
        setVideoData(null);
        setSelectedVideoId(null);
      } catch (error) {
        console.error('Error deleting video data:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDeleteChatMessages = async (videoId: string) => {
    if (window.confirm(`Are you sure you want to delete all chat messages for video ID: ${videoId}?`)) {
      try {
        setLoading(true);
        await deleteAllChatMessagesBySessionId(videoId);
        // Refresh the data after deletion
        await loadVideoData(videoId);
      } catch (error) {
        console.error('Error deleting chat messages:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (window.confirm(`Are you sure you want to delete this message?`)) {
      try {
        setLoading(true);
        await deleteChatMessageById(messageId);
        // Refresh the data after deletion
        if (selectedVideoId) {
          await loadVideoData(selectedVideoId);
        }
      } catch (error) {
        console.error('Error deleting message:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleExportData = (videoData: any) => {
    try {
      exportVideoData(videoData);
    } catch (error) {
      console.error('Error exporting data:', error);
      alert('Failed to export video data. Please try again.');
    }
  };

  return (
    <div className="options-page">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="main-content">
        {activeTab === 'system' && (
          <div className="system-settings">
            <h2>System Settings</h2>
            <p>System configuration options would go here.</p>
            <div>
              <div className="form-group">
                <label>API Endpoint:</label>
                <input
                  type="text"
                  placeholder="Enter API endpoint URL"
                />
              </div>
              <div className="form-group">
                <label>Timeout (ms):</label>
                <input
                  type="number"
                  placeholder="Enter timeout value"
                />
              </div>
              <div className="action-buttons">
                <button className="btn btn-primary">
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'data' && (
          <div className="data-management">
            <h2>Data Management</h2>
            <p>Manage your stored video data, chat messages, transcripts, and summaries.</p>

            <div className="layout-container">
              <VideoIdList
                videoIds={filteredVideoIds}
                loading={loading}
                selectedVideoId={selectedVideoId}
                onSelectVideo={loadVideoData}
                onDeleteVideo={handleDeleteVideoData}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onSearch={handleSearch}
              />

              {videoData ? (
                <VideoDataDisplay
                  videoData={videoData}
                  loading={loading}
                  onDeleteAllData={() => handleDeleteVideoData(videoData.videoId)}
                  onDeleteAllChatMessages={() => handleDeleteChatMessages(videoData.videoId)}
                  onDeleteMessage={handleDeleteMessage}
                  onExportData={handleExportData}
                />
              ) : (
                <div className="video-data-display">
                  <div style={{ textAlign: 'center', color: '#888', marginTop: '50px' }}>
                    <h3>Select a Video ID to View Data</h3>
                    <p>Choose a video ID from the list to view and manage its associated data.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'customization' && (
          <div className="customization-settings">
            <h2>Customization</h2>
            <p>Customize the application's appearance and behavior.</p>
            <div>
              <div className="form-group">
                <label>Theme:</label>
                <select>
                  <option>Light</option>
                  <option>Dark</option>
                  <option>Auto</option>
                </select>
              </div>
              <div className="form-group">
                <label>Font Size:</label>
                <select>
                  <option>Small</option>
                  <option>Medium</option>
                  <option>Large</option>
                </select>
              </div>
              <div className="action-buttons">
                <button className="btn btn-primary">
                  Apply Customization
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OptionsPage;