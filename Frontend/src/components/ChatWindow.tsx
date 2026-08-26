import { useEffect, useRef, memo } from "react";
import ReactMarkdown from "react-markdown";
import type { ChatMessageInDB } from "../types/chat";

/**
 * 聊天窗口组件的属性接口定义
 * 定义了该组件需要接收的参数类型
 */
interface ChatWindowProps {
  /**
   * 聊天消息数组，每个消息包含角色和内容等信息
   * 用于在聊天窗口中显示历史消息记录
   */
  messages: ChatMessageInDB[];
}

// 单个消息组件，使用memo优化渲染
const MessageBubble = memo(({ msg }: { msg: ChatMessageInDB }) => {
  // Determine if this is a user or AI message
  const isUserMessage = msg.role === "user";

  return (
    <div
      className={`chat-message ${isUserMessage ? "user" : "ai"} max-w-[85%] px-4 py-3 rounded-2xl word-wrap break-word relative shadow-sm transition-all duration-200 ${
        isUserMessage 
          ? "self-end bg-linear-to-r from-blue-500 to-indigo-600 text-white rounded-br-none" 
          : "self-start bg-linear-to-r from-gray-100 to-gray-200 text-gray-800 rounded-bl-none"
      }`}
    >
      <ReactMarkdown
        // 自定义Markdown组件的渲染方式
        components={{
          // 段落组件, default to span to avoid breaking chat bubbles
          p: ({ node, ...props }) => <span {...props} />,
          // 无序列表组件
          ul: ({ node, ...props }) => <ul className="list-disc pl-4 my-1" {...props} />,
          // 有序列表组件
          ol: ({ node, ...props }) => <ol className="list-decimal pl-4 my-1" {...props} />,
          // 列表项组件
          li: ({ node, ...props }) => <li className="ml-2 my-0.5" {...props} />,
          // 代码块组件
          code: ({ node, className, children, ...props }) => {
            const match = /language-(\w+)/.exec(className || '');
            return match ? (
              <code className={`block bg-gray-800 text-gray-100 p-2 rounded mt-1 mb-2 overflow-x-auto ${className}`} {...props}>
                {children}
              </code>
            ) : (
              <code className="bg-gray-300 text-gray-800 px-1 py-0.5 rounded text-sm" {...props}>
                {children}
              </code>
            );
          },
          // 代码块容器组件
          pre: ({ node, ...props }) => <pre className="my-1" {...props} />,
          // 引用块组件
          blockquote: ({ node, ...props }) => <blockquote className="border-l-4 border-gray-500 pl-2 italic text-sm" {...props} />,
          // 链接组件
          a: ({ node, ...props }) => <a className="text-blue-600 hover:underline" {...props} />,
          // 标题组件 - render as simple bold text to fit in chat bubbles
          h1: ({ node, ...props }) => <strong className="block my-1 text-base" {...props} />,
          h2: ({ node, ...props }) => <strong className="block my-1 text-base" {...props} />,
          h3: ({ node, ...props }) => <strong className="block my-1 text-base" {...props} />,
          h4: ({ node, ...props }) => <strong className="block my-1 text-base" {...props} />,
          h5: ({ node, ...props }) => <strong className="block my-1 text-base" {...props} />,
          h6: ({ node, ...props }) => <strong className="block my-1 text-base" {...props} />,
          // 分割线组件
          hr: ({ node, ...props }) => <hr className="my-2 border-gray-300" {...props} />,
          // 粗体组件
          strong: ({ node, ...props }) => <strong className="font-bold" {...props} />,
          // 斜体组件
          em: ({ node, ...props }) => <em className="italic" {...props} />,
        }}
      >
        {msg.content}
      </ReactMarkdown>
    </div>
  );
});

// 为MessageBubble设置displayName以帮助调试
MessageBubble.displayName = 'MessageBubble';

/**
 * 聊天窗口组件，用于显示聊天消息列表
 *
 * 该组件负责渲染聊天消息，支持Markdown格式显示，
 * 并自动滚动到最新消息。根据消息发送者（用户或助手）
 * 采用不同的样式显示消息气泡。
 *
 * @param props - 组件属性
 * @param props.messages - 聊天消息数组，每个消息包含角色和内容等信息
 * @returns 渲染的聊天窗口组件
 */
/**
 * Scrolls to the bottom of the chat area
 * @param scrollAreaRef Reference to the scrollable area element
 */
const scrollToBottom = (scrollAreaRef: React.RefObject<HTMLDivElement | null>) => {
  if (scrollAreaRef.current) {
    scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
  }
};

/**
 * Checks if the user is near the bottom of the scrollable area
 * @param scrollAreaRef Reference to the scrollable area element
 * @returns True if the user is near the bottom, false otherwise
 */
const isNearBottom = (scrollAreaRef: React.RefObject<HTMLDivElement | null>): boolean => {
  if (!scrollAreaRef.current) return true;
  const { scrollTop, scrollHeight, clientHeight } = scrollAreaRef.current;
  // If within 50px of the bottom, consider user to be at the bottom
  return scrollHeight - scrollTop - clientHeight < 50;
};

export default function ChatWindow({ messages }: ChatWindowProps) {
  // Create a ref for scrolling to the bottom of the message list
  const messagesEndRef = useRef<HTMLDivElement>(null);
  // Track if user has manually scrolled away
  const isUserScrollingRef = useRef(false);

  // Handle user scroll event
  const handleScroll = () => {
    // If user scrolls to the bottom, reset auto-scroll flag
    if (isNearBottom(messagesEndRef)) {
      isUserScrollingRef.current = false;
    } else {
      // If user scrolls away from bottom, set manual scroll flag
      isUserScrollingRef.current = true;
    }
  };

  // Effect hook to handle scrolling when message array changes
  // Ensures latest messages stay visible (unless user manually scrolls)
  useEffect(() => {
    // Only auto-scroll to bottom if user hasn't manually scrolled away
    if (!isUserScrollingRef.current) {
      scrollToBottom(messagesEndRef);
    }
  }, [messages]);

  return (
    <div className="chat-area" ref={messagesEndRef} onScroll={handleScroll}>
      {messages.length === 0 ? (
        <div className="chat-message-placeholder">
          Start chatting with your desktop pet!
        </div>
      ) : (
        messages.map((msg, idx) => (
          <MessageBubble key={msg.id || `msg-${idx}`} msg={msg} />
        ))
      )}
      <div />
    </div>
  );
}