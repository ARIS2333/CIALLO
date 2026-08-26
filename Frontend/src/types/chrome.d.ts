// types/chrome.d.ts
declare namespace chrome {
  namespace tabs {
    function query(queryInfo: chrome.tabs.QueryInfo, callback?: (tabs: chrome.tabs.Tab[]) => void): void;
    function sendMessage(tabId: number, message: any, options?: chrome.tabs.MessageSendOptions, responseCallback?: (response: any) => void): void;
    
    const onUpdated: chrome.events.Event<(tabId: number, changeInfo: chrome.tabs.TabChangeInfo, tab: chrome.tabs.Tab) => void>;
    const onActivated: chrome.events.Event<(activeInfo: chrome.tabs.TabActiveInfo) => void>;
    const onRemoved: chrome.events.Event<(tabId: number, removeInfo: chrome.tabs.TabRemoveInfo) => void>;
  }

  namespace runtime {
    const onMessage: chrome.events.Event<(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => void>;
  }

  namespace sidePanel {
    function open(options: { windowId: number }): Promise<void>;
  }

  namespace action {
    const onClicked: chrome.events.Event<(tab: chrome.tabs.Tab) => void>;
  }
}

interface Chrome {
  tabs: typeof chrome.tabs;
  runtime: typeof chrome.runtime;
  sidePanel: typeof chrome.sidePanel;
  action: typeof chrome.action;
}

declare var chrome: Chrome;