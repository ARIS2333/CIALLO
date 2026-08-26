import React from 'react';
import { isExtensionEnv } from '../utils/envUtils';
import { useYouTubeStore } from '../store/useYouTubeStore';

interface TabNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const TabNavigation: React.FC<TabNavigationProps> = ({ activeTab, onTabChange }) => {
  const { processedVideoId, segmentationResult } = useYouTubeStore();

  // Check if both processedVideoId and segmentationResult have effective content
  const isAliceTabEnabled = processedVideoId && processedVideoId.trim().length > 0 &&
                           segmentationResult && segmentationResult.chapters && segmentationResult.chapters.length > 0;

  const tabs = [
    { id: isExtensionEnv() ? 'overview' : 'dev', label: isExtensionEnv() ? 'Overview' : 'Dev' },
    { id: 'alice', label: 'Chat with Alice' },
  ];

  return (
    <div className="tab-navigation flex justify-between gap-1 bg-slate-100 p-1 rounded-xl w-full shadow-inner mb-3">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`tab-button flex-1 py-3 px-3 border-0 rounded-lg font-medium text-sm transition-all duration-200 ${
            activeTab === tab.id 
              ? 'bg-white text-blue-600 shadow-md font-semibold cursor-pointer' 
              : (tab.id === 'alice' && !isAliceTabEnabled 
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : 'bg-transparent text-slate-600 hover:bg-white/50 hover:text-slate-800 cursor-pointer')
          }`}
          onClick={() => {
            if (tab.id === 'alice' && !isAliceTabEnabled) return; // Don't allow clicking Alice tab if not enabled
            onTabChange(tab.id);
          }}
          disabled={tab.id === 'alice' && !isAliceTabEnabled}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export default TabNavigation;