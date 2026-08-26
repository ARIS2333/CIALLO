import { useState } from 'react';
import TabNavigation from './TabNavigation';
import AliceChat from './tabs/AliceChat';
import Overview from './tabs/Overview';
import Dev from './tabs/Dev';
import { isExtensionEnv } from '../utils/envUtils';

const ChatTabs: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>(isExtensionEnv() ? 'overview' : 'dev');

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <Overview />;
      case 'dev':
        return <Dev />;
      case 'alice':
        return <AliceChat />;
      default:
        return isExtensionEnv() ? <Overview /> : <Dev />;
    }
  };

  return (
    <div className="chat-tabs-container flex flex-col h-full w-full min-h-0 bg-white/30 backdrop-blur-sm rounded-xl p-2 shadow-sm">
      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="tab-content flex-1 overflow-hidden flex flex-col bg-white/50 rounded-lg p-3 mt-2">
        {renderTabContent()}
      </div>
    </div>
  );
};

export default ChatTabs;