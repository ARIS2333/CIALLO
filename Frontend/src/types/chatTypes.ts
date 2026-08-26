/**
 * Types related to chat functionality
 */

export interface ChatMessageInDB {
  id: string;
  sessionId: string;
  role: string;
  content: string;
  timestamp: string;
}

export interface SaveMessageRequest {
  sessionId: string;
  role: string;
  content: string;
  timestamp?: string; // Optional timestamp
}

export interface Message {
  id?: string;
  content: string;
  role: string;
  timestamp?: string;
  sessionId: string;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatRequest {
  /**
   * Message history array
   * Contains conversation history between user and assistant to provide context
   */
  content: ChatMessage[];
}

export type ContextType = "Quick" | "Context" | "Complete";