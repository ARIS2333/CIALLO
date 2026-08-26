import { useState, useRef, useEffect } from "react";
import { Circle } from "lucide-react";
import { useChatStore, type ContextType } from "../store/useChatStore";

interface TextInputBarProps {
  onSendMessage: (text: string, contextType: ContextType) => void;
  onStopGeneration?: () => void;
  isTtsPlaying?: boolean; // Added prop to indicate if TTS is currently playing
}

export default function TextInputBar({
  onSendMessage,
  onStopGeneration,
  isTtsPlaying = false, // Default to false if not provided
}: TextInputBarProps) {
  const [inputValue, setInputValue] = useState("");
  const [textareaHeight, setTextareaHeight] = useState<number>(80); // Initial height
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { isLoading, contextType, setContextType } = useChatStore();

  // Determine if we should disable sending messages (during TTS playback)
  // We still allow typing during LLM streaming since isLoading is now only for LLM streaming
  const isSendingDisabled = isLoading || isTtsPlaying;

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const scrollHeight = textareaRef.current.scrollHeight;
      // Set a maximum height to prevent the textarea from taking up too much space
      const newHeight = Math.min(scrollHeight, 200); // Max height of 200px
      setTextareaHeight(newHeight);
    }
  }, [inputValue]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isSendingDisabled) {
      onSendMessage(inputValue.trim(), contextType);
      setInputValue("");
    }
  };

  const handleStop = () => {
    if (onStopGeneration) onStopGeneration();
  };

  // Get tooltip text based on context type
  const getTooltipText = (type: ContextType): string => {
    switch (type) {
      case "Quick":
        return "Ask quick questions";
      case "Context":
        return "Ask questions related to current chapter";
      case "Complete":
        return "Ask questions based on the complete video content";
      default:
        return "";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isSendingDisabled) handleStop();
      else if (inputValue.trim()) handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="chat-input-container flex flex-col w-full p-3 rounded-xl bg-white/80 backdrop-blur-sm shadow-lg border border-gray-200/50"
      style={{
        flexShrink: 0,
        minWidth: 0,
      }}
    >
      {/* Context selection with tooltips */}
      <div className="flex justify-start space-x-6 mb-2">
        {(["Quick", "Context", "Complete"] as ContextType[]).map((type) => (
          <div key={type} className="relative group">
            <label
              className={`flex items-center space-x-1.5 text-xs font-medium cursor-pointer ${
                contextType === type
                  ? "text-blue-600 font-semibold"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              <input
                type="radio"
                name="contextType"
                checked={contextType === type}
                onChange={() => setContextType(type)}
                className="w-3.5 h-3.5 text-blue-600 border-gray-300 focus:ring-blue-500 focus:ring-2"
              />
              <span className="capitalize">{type}</span>
            </label>

            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
              <div className="bg-slate-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap">
                {getTooltipText(type)}
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-slate-800"></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Input box + button */}
      <div className="flex w-full items-center space-x-2">
        <textarea
          ref={textareaRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type your message..."
          disabled={isLoading}
          className="chat-input grow min-w-0 rounded-2xl border-0 bg-gray-100 px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:ring-inset focus:outline-none transition-all disabled:bg-gray-100 disabled:text-gray-400 resize-none overflow-y-auto"
          style={{
            minWidth: "0",
            height: `${textareaHeight}px`,
            maxHeight: "200px"
          }}
          onKeyDown={handleKeyDown}
        />
        <button
          type="submit"
          disabled={!inputValue.trim() && !isSendingDisabled}
          onClick={(e) => {
            if (isSendingDisabled) {
              e.preventDefault();
              handleStop();
            }
          }}
          className={`shrink-0 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
            isSendingDisabled
              ? "bg-linear-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 shadow-md hover:shadow-lg cursor-pointer"
              : inputValue.trim()
              ? "bg-linear-to-r from-blue-500 to-indigo-600 text-white hover:from-blue-600 hover:to-indigo-700 shadow-md hover:shadow-lg cursor-pointer"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          {isSendingDisabled ? <Circle size={16} className="animate-pulse" /> : "Send"}
        </button>
      </div>
    </form>
  );
}