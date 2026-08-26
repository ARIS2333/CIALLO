import { useMemo } from 'react';
import useChat from '../../hooks/useChat';
import ChatWindow from '../ChatWindow';
import TextInputBar from '../TextInputBar';
import { useChatStore } from '../../store/useChatStore';
import { useTTSStore, selectIsTtsPlaying } from '../../store/useTTSStore';
import type { ChatMessageInDB } from '../../types/chat';

const AliceChat: React.FC = () => {
  const {
    messages,
    handleSendMessage,
    handleStopGeneration,
  } = useChat();

  // Get TTS playing state from the global store using selector
  const isTtsPlaying = useTTSStore(selectIsTtsPlaying);

  // Get isLoading from global store (used by child components)
  useChatStore();

  // Convert SaveMessageRequest[] to ChatMessageInDB[] for ChatWindow with memoization
  const chatMessages: ChatMessageInDB[] = useMemo(() => {
    return messages.map((msg: any, index: number) => ({
      id: `${msg.sessionId}-${index}-${Date.now()}`, // Generate a unique ID
      ...msg,
      timestamp: msg.timestamp || new Date().toISOString(),
    }));
  }, [messages]);

  return (
    <div className="chat-section flex flex-col h-full w-full bg-gradient-to-br from-blue-50/30 to-indigo-50/30 rounded-xl p-3 shadow-inner">
      <div className="flex-1 flex flex-col min-h-0 mb-2">
        <ChatWindow messages={chatMessages} />
      </div>
      <div className="flex-shrink-0">
        <TextInputBar
          onSendMessage={(text, contextType) => {
            console.log('Sending message with context type:', contextType);
            handleSendMessage(text, contextType);
          }}
          onStopGeneration={handleStopGeneration}
          isTtsPlaying={isTtsPlaying}
        />
      </div>
    </div>
  );
};

export default AliceChat;