import React from 'react';

export interface VideoIdItem {
  id: string;
  hasChatMessages: boolean;
  hasTranscript: boolean;
  hasSummary: boolean;
}

interface VideoIdListProps {
  videoIds: VideoIdItem[];
  loading: boolean;
  selectedVideoId: string | null;
  onSelectVideo: (id: string) => void;
  onDeleteVideo: (id: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  onSearch: () => void;
}

const VideoIdList: React.FC<VideoIdListProps> = ({
  videoIds,
  loading,
  selectedVideoId,
  onSelectVideo,
  onDeleteVideo,
  searchTerm,
  onSearchChange,
  onSearch
}) => {
  return (
    <div className="video-id-list">
      <div className="search-container">
        <input
          type="text"
          placeholder="Search by Video ID..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && onSearch()}
          className="search-input"
        />
        <button onClick={onSearch} className="search-btn">
          🔍
        </button>
      </div>
      
      <div className="list-header">
        <h3>Video IDs</h3>
        <span className="count">{videoIds.length} items</span>
      </div>
      
      {loading ? (
        <div className="loading">Loading...</div>
      ) : videoIds.length === 0 ? (
        <div className="empty-state">No video IDs found</div>
      ) : (
        <ul className="video-list">
          {videoIds.map((item) => (
            <li 
              key={item.id} 
              className={`video-item ${selectedVideoId === item.id ? 'selected' : ''}`}
              onClick={() => onSelectVideo(item.id)}
            >
              <div className="video-info">
                <div className="video-id">{item.id}</div>
                <div className="data-indicators">
                  {item.hasChatMessages && <span className="indicator chat">💬</span>}
                  {item.hasTranscript && <span className="indicator transcript">📝</span>}
                  {item.hasSummary && <span className="indicator summary">📊</span>}
                </div>
              </div>
              <button
                className="delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteVideo(item.id);
                }}
              >
                🗑️
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default VideoIdList;