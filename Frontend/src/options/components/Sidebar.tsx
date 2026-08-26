import React from 'react';

interface SidebarProps {
  activeTab: 'system' | 'data' | 'customization';
  setActiveTab: (tab: 'system' | 'data' | 'customization') => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  return (
    <div className="sidebar">
      <h2 className="logo">CIALLO</h2>
      <nav className="nav">
        <button
          className={`nav-btn ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          <span className="icon">⚙️</span>
          <span className="label">System Setting</span>
        </button>
        <button
          className={`nav-btn ${activeTab === 'data' ? 'active' : ''}`}
          onClick={() => setActiveTab('data')}
        >
          <span className="icon">🗂️</span>
          <span className="label">Data Management</span>
        </button>
        <button
          className={`nav-btn ${activeTab === 'customization' ? 'active' : ''}`}
          onClick={() => setActiveTab('customization')}
        >
          <span className="icon">🎨</span>
          <span className="label">Customization</span>
        </button>
      </nav>
    </div>
  );
};

export default Sidebar;