import { useState, useEffect, useRef } from "react";
import { useChatStore } from "../store/useChatStore";
import { useYouTubeStore } from "../store/useYouTubeStore";
import type { SaveMessageRequest } from "../types/chat";
import { postMessage } from "../services/api_mongoDB";
import { streamLLMResponse, getLLMResponse } from "../services/api_llm";
import ChatHistoryManager from "../utils/chatHistoryManager";
import { defaultCharacter, WaifuPrompt } from "../config/prompts";
import useTTS from "./useTTS";
import {
  extractData,
  parseMurasameResponse,
} from "../utils/parseMurasameResponse";

/**
 * 聊天Hook返回值接口定义
 * 定义了useChat Hook返回的对象结构
 */
interface UseChatReturn {
  /**
   * 聊天消息数组
   * 包含所有聊天消息，包括用户发送的消息和AI回复的消息
   */
  messages: SaveMessageRequest[];

  /**
   * 是否正在加载AI响应
   * true表示正在等待或接收AI回复，false表示空闲状态
   */
  isLoading: boolean;

  /**
   * 发送消息的异步函数
   * 用于发送用户消息到AI并处理回复
   * @param content 用户发送的消息内容
   * @param contextType 选择的上下文类型 ('Quick', 'Context', 'Complete')
   */
  handleSendMessage: (content: string, contextType?: 'Quick' | 'Context' | 'Complete') => Promise<void>;

  /**
   * 停止生成消息的函数
   * 用于中断正在进行的AI回复生成过程
   */
  handleStopGeneration: () => void;
}

/**
 * 聊天Hook
 * 管理聊天消息状态、发送消息以及与后端API交互
 *
 * 该Hook是聊天功能的核心，负责管理整个聊天过程的状态和逻辑。
 * 包括消息的发送与接收、与LLM的通信、历史记录管理等功能。
 * 它使用AbortController实现请求中断功能，支持流式响应处理。
 *
 * @returns 包含聊天状态和控制方法的对象
 */
export default function useChat(): UseChatReturn {
  // 聊天消息状态，存储所有聊天消息
  const [messages, setMessages] = useState<SaveMessageRequest[]>([]);
  // 使用全局状态管理isLoading
  const { isLoading, setIsLoading } = useChatStore();
  // 当前机器人消息引用，用于存储正在生成的AI回复
  const currentBotMessageRef = useRef<SaveMessageRequest | null>(null);
  // AbortController引用，用于中断正在进行的请求
  const abortControllerRef = useRef<AbortController | null>(null);
  // 获取YouTube store的processedVideoId
  const { processedVideoId } = useYouTubeStore();
  // 聊天历史管理器引用，用于管理聊天历史记录
  const chatHistoryManagerRef = useRef<ChatHistoryManager | null>(null);
  
  // 使用useTTS来管理文本转语音以及外貌控制功能
  const tts = useTTS();
  
  // Track if generation has been stopped to prevent duplicate messages
  const isGenerationStoppedRef = useRef(false);

  // 更新聊天历史管理器当processedVideoId变化时
  useEffect(() => {
    // Create a new ChatHistoryManager with the current processedVideoId as sessionId
    const newChatHistoryManager = new ChatHistoryManager(
      processedVideoId || "daily", 
      defaultCharacter
    );
    
    // Load history for the new session
    const loadHistory = async () => {
      try {
        // 调用聊天历史管理器加载历史消息
        const history = await newChatHistoryManager.loadHistory();
        // 设置消息状态
        setMessages(history);
      } catch (err) {
        // 捕获并记录加载历史记录过程中的错误
        console.error("Failed to load history:", err);
      }
    };
    
    loadHistory();
    
    // Update the ref to point to the new manager
    chatHistoryManagerRef.current = newChatHistoryManager;
  }, [processedVideoId]);

  /**
   * 处理发送消息的函数
   *
   * 此函数处理用户发送消息的完整流程，包括：
   * 1. 显示用户消息
   * 2. 保存消息到数据库
   * 3. 发送消息到LLM并接收流式响应
   * 4. 显示AI回复
   * 5. 保存AI回复到数据库
   *
   * @param content 用户发送的消息内容
   * @param contextType 选择的上下文类型 ('Quick', 'Context', 'Complete')
   */
  const handleSendMessage = async (content: string, contextType: 'Quick' | 'Context' | 'Complete' = 'Context') => {
    // Reset the generation stopped flag at the beginning of each message
    isGenerationStoppedRef.current = false;
    
    // Check YouTube store values right at the start to avoid React hooks rules violation
    const { currentVideoId, currentTimestamp } = useYouTubeStore.getState();
    
    // 检查TTS状态，如果正在运行则先停止
    // 确保在发送新消息前停止当前的TTS播放
    if (tts.ttsState === "running") {
      try {
        // 尝试停止当前的TTS播放
        await tts.stopTTS();
      } catch (error) {
        // 捕获并记录停止TTS过程中的错误
        console.warn("Failed to stop TTS before sending message:", error);
      }
    }
    
    // Prepare content with transcript context if available
    let messageContent = content;
    
    // Fetch transcript context based on video ID and current timestamp
    // Only proceed if both videoId and timestamp are available
    if (currentVideoId && currentTimestamp !== null && currentTimestamp !== undefined) {
      // Import the transcript context extractor
      const { getTranscriptContext } = await import("../utils/transcriptContextExtractor");
      
      try {
        const [emptyStr, contextTranscript, fullTranscript] = await getTranscriptContext(currentVideoId, currentTimestamp);
        
        // Select transcript based on contextType
        let selectedContext = "";
        switch (contextType) {
          case 'Quick':
            selectedContext = emptyStr;
            break;
          case 'Context':
            selectedContext = contextTranscript;
            break;
          case 'Complete':
            selectedContext = fullTranscript;
            break;
        }
        
        // Append the selected context along with the current timestamp to the message content
        if (selectedContext) {
          messageContent = `${content}\n\nHere is the context that you could refer to:\n${selectedContext}\n\nCurrent timestamp I am wacthing: ${currentTimestamp} seconds`;
        }
        
        // Log the complete message for debugging
        console.log('Complete message with context:', messageContent);
        console.log('Selected context type:', contextType);
        console.log('Original content:', content);
        console.log('Appended context:', selectedContext);
        console.log('Current timestamp:', currentTimestamp);
      } catch (error) {
        console.error("Error fetching transcript context:", error);
        // If there's an error, continue without context
      }
    } else {
      // Log when no context is available for debugging
      const contextReason = !currentVideoId 
        ? 'No current video ID' 
        : currentTimestamp === null || currentTimestamp === undefined 
          ? 'No current timestamp' 
          : 'Unknown reason';
      
      console.log(`No video context available (${contextReason}), sending message without context:`, content);
    }

    // 构造用户消息对象 - only store the original content, not the one with context
    const userMsg: SaveMessageRequest = {
      content, // 消息内容 (without context)
      role: "user", // 消息角色为用户
      timestamp: new Date().toISOString(), // 消息时间戳
      sessionId: processedVideoId || "daily", // Use processedVideoId as session ID
    };

    // 1. 立即显示用户消息，提供即时反馈 (only the original content)
    setMessages((prev) => [...prev, userMsg]);

    // 2. 添加到历史记录管理器，用于维护上下文
    if (chatHistoryManagerRef.current) {
      chatHistoryManagerRef.current.addMessage(userMsg);
    }

    // 3. 保存到数据库，确保消息持久化 (only the original content)
    postMessage(userMsg, "chatmessages");

    // 4. 设置加载状态为true，表示正在等待AI响应
    setIsLoading(true);

    // 5. 创建新的AbortController，用于可能的请求中断
    abortControllerRef.current = new AbortController();

    // 6. 创建初始机器人消息对象
    const botMsg: SaveMessageRequest = {
      content: "", // 初始内容为空
      role: "assistant", // 消息角色为助手
      timestamp: new Date().toISOString(), // 消息时间戳
      sessionId: processedVideoId || "daily", // Use processedVideoId as session ID
    };

    // 存储当前机器人消息的引用，用于后续更新
    currentBotMessageRef.current = botMsg;

    // 7. 立即显示空的机器人消息，为后续流式更新做准备
    setMessages((prev) => [...prev, botMsg]);

    try {
      // 8. 获取格式化的聊天历史作为上下文 (using original content without appended context)
      // 使用当前sessionId下的所有消息作为上下文
      const chatContext = chatHistoryManagerRef.current?.getFormattedHistory() || [];
      // 使用当前sessionId下的最近10条消息作为上下文, will be used by Alice
      let chatContextForAlice = chatHistoryManagerRef.current?.getFormattedHistory(10) || [];
      // replace the system setting in chatContextForAlice to WaifuPrompt
      if (chatContextForAlice.length > 0) {
        chatContextForAlice[0] = { role: "system" as const, content: WaifuPrompt };
      }

      // Run Alice's processing and the main chat response in parallel
      const aliceProcessing = (async () => {
        // Create a separate AbortController for Alice's request to avoid conflicts
        const aliceAbortController = new AbortController();
        
        // Use the message content with appended context for Alice
        const aliceChatContextWithAppendedContext = [...chatContextForAlice];
        if (aliceChatContextWithAppendedContext.length > 0) {
          // Replace the last user message with the one containing context
          const lastMessageIndex = aliceChatContextWithAppendedContext.length - 1;
          const lastMessage = aliceChatContextWithAppendedContext[lastMessageIndex];
          if (lastMessage.role === 'user') {
            aliceChatContextWithAppendedContext[lastMessageIndex] = {
              ...lastMessage,
              content: messageContent
            };
          }
        }
        
        const aliceOutput = await getLLMResponse(
          {
            content: aliceChatContextWithAppendedContext,
          },
          aliceAbortController.signal
        );

        console.log(aliceOutput)
        const parsedAliceOutput = parseMurasameResponse(aliceOutput);
        const {
          texts: aliceTexts,
          emotions: aliceEmotions,
          actions: aliceActions,
        } = extractData(parsedAliceOutput);

        // The TTS hook now processes each segment individually, but plays them sequentially
        await tts.startTTS(aliceTexts, aliceEmotions, aliceActions);
      })();

      // 9. 使用流式传输调用LLM API，传入聊天历史作为上下文 (using message content with appended context)
      const chatContextWithAppendedContext = [...chatContext];
      if (chatContextWithAppendedContext.length > 0) {
        // Replace the last user message with the one containing context
        const lastMessageIndex = chatContextWithAppendedContext.length - 1;
        const lastMessage = chatContextWithAppendedContext[lastMessageIndex];
        if (lastMessage.role === 'user') {
          chatContextWithAppendedContext[lastMessageIndex] = {
            ...lastMessage,
            content: messageContent
          };
        }
      }

      await streamLLMResponse(
        {
          content: chatContextWithAppendedContext, // 聊天上下文 (with appended context)
        },
        // 流式响应处理回调函数
        (chunk) => {
          // 使用新块更新机器人消息
          setMessages((prev) => {
            // 创建新消息数组副本以避免直接修改状态
            const newMessages = [...prev];
            // 获取最后一条消息（当前AI回复）
            const lastMessage = newMessages[newMessages.length - 1];
            // 检查是否为助手消息
            if (lastMessage.role === "assistant") {
              // 添加块之前检查重复内容，防止重复添加
              if (!lastMessage.content.endsWith(chunk)) {
                // 创建新对象以避免引用问题
                newMessages[newMessages.length - 1] = {
                  ...lastMessage,
                  content: lastMessage.content + chunk,
                };
              }
            }
            // 返回更新后的消息数组
            return newMessages;
          });

          // 更新当前机器人消息引用
          if (currentBotMessageRef.current) {
            // 添加块之前检查重复内容
            if (!currentBotMessageRef.current.content.endsWith(chunk)) {
              // 将新的文本块追加到当前消息内容
              currentBotMessageRef.current.content += chunk;
            }
          }
        },
        // 传递AbortSignal以支持请求中断
        abortControllerRef.current.signal
      ).finally(async () => {
        // Set loading state to false immediately after LLM streaming completes
        // This allows the user to input text while TTS is still playing
        setIsLoading(false);
        
        // Wait for Alice's processing to complete (TTS)
        await aliceProcessing.catch(err => console.error("Alice processing error:", err));
        
        // 流完成处理，无论成功或失败都会执行
        if (currentBotMessageRef.current) {
          // 将机器人回复保存到数据库
          postMessage(currentBotMessageRef.current, "chatmessages");
          // 添加到历史记录管理器
          if (chatHistoryManagerRef.current) {
            chatHistoryManagerRef.current.addMessage(
              currentBotMessageRef.current
            );
          }
          // 清空当前机器人消息引用
          currentBotMessageRef.current = null;
        }
        // 清空AbortController引用
        abortControllerRef.current = null;
      });
    } catch (error: any) {
      // Check if the error is due to aborting
      // 检查错误是否由于请求中断引起
      if (error.name === "AbortError") {
        // Check if the message has already been added by handleStopGeneration to prevent duplicates
        if (!isGenerationStoppedRef.current) {
          // 记录用户中断聊天生成的日志
          console.log("Chat generation was stopped by user");
          // Update the last message to indicate stopping
          // 更新最后一条消息以指示中断
          setMessages((prev) => {
            // 创建新消息数组副本
            const newMessages = [...prev];
            // 获取最后一条消息
            const lastMessage = newMessages[newMessages.length - 1];
            // 检查是否为助手消息
            if (lastMessage.role === "assistant") {
              // 创建新对象以避免引用问题
              newMessages[newMessages.length - 1] = {
                ...lastMessage,
                content: lastMessage.content + "\n\n[Response stopped by user]",
              };
            }
            // 返回更新后的消息数组
            return newMessages;
          });

          // 处理当前机器人消息引用
          if (currentBotMessageRef.current) {
            // 在消息内容后添加中断标识
            currentBotMessageRef.current.content +=
              "\n\n[Response stopped by user]";
            // 将中断消息保存到数据库
            postMessage(currentBotMessageRef.current, "chatmessages");
            // 添加到历史记录管理器
            if (chatHistoryManagerRef.current) {
              chatHistoryManagerRef.current.addMessage({
                ...currentBotMessageRef.current,
                content: currentBotMessageRef.current.content,
              });
            }
            // 清空当前机器人消息引用
            currentBotMessageRef.current = null;
          }
        }
      } else {
        // 处理其他类型的错误
        console.error("Error getting AI response:", error);
        // 处理错误情况 - 显示错误消息
        setMessages((prev) => {
          // 创建新消息数组副本
          const newMessages = [...prev];
          // 获取最后一条消息
          const lastMessage = newMessages[newMessages.length - 1];
          // 检查是否为助手消息
          if (lastMessage.role === "assistant") {
            // 创建新对象以避免引用问题
            newMessages[newMessages.length - 1] = {
              ...lastMessage,
              content: "Sorry, I encountered an error. Please try again.",
            };
          }
          // 返回更新后的消息数组
          return newMessages;
        });

        // 处理当前机器人消息引用
        if (currentBotMessageRef.current) {
          // 设置错误消息内容
          currentBotMessageRef.current.content =
            "Sorry, I encountered an error. Please try again.";
          // 将错误消息保存到数据库
          postMessage(currentBotMessageRef.current, "chatmessages");
          // 添加到历史记录管理器
          if (chatHistoryManagerRef.current) {
            chatHistoryManagerRef.current.addMessage({
              ...currentBotMessageRef.current,
              content: currentBotMessageRef.current.content,
            });
          }
          // 清空当前机器人消息引用
          currentBotMessageRef.current = null;
        }
      }

      // 设置加载状态为false，表示响应完成（即使出错）
      setIsLoading(false);
      // 清空AbortController引用
      abortControllerRef.current = null;
    }
  };

  // /**
  //  * 处理停止生成消息的函数
  //  *
  //  * 此函数用于中断正在进行的AI回复生成过程。
  //  * 它会调用AbortController的abort方法来中断请求。
  //  */
  // const handleStopGeneration = () => {
  //   // 检查是否存在AbortController实例
  //   if (abortControllerRef.current) {
  //     // 调用abort方法中断请求
  //     abortControllerRef.current.abort();
  //     // 清空AbortController引用
  //     abortControllerRef.current = null;
  //   }
  //    // 当用户停止生成时，中止TTS进程
  //   try {
  //     // 停止TTS播放
  //     tts.stopTTS();
  //   } catch (error) {
  //     // 捕获并记录停止TTS过程中的错误
  //     console.warn("Failed to stop TTS during generation stop:", error);
  //   }
  // };

  /**
 * 处理停止生成消息的函数
 *
 * 此函数用于中断正在进行的AI回复生成过程。
 * 它会调用AbortController的abort方法来中断请求，
 * 并立即更新isLoading状态，停止TTS播放。
 */
const handleStopGeneration = () => {
  // Mark generation as stopped to prevent duplicate messages
  isGenerationStoppedRef.current = true;
  
  // 1. 立即设置加载状态为false，这样UI会立即响应
  setIsLoading(false);
  
  // 2. 检查是否存在AbortController实例并中断请求
  if (abortControllerRef.current) {
    // 调用abort方法中断请求
    abortControllerRef.current.abort();
    // 清空AbortController引用
    abortControllerRef.current = null;
  }
  
  // 3. 停止TTS播放（异步处理，不阻塞UI）
  // 使用 Promise 处理以避免阻塞，但不需要 await
  tts.stopTTS().catch((error) => {
    // 捕获并记录停止TTS过程中的错误
    console.warn("Failed to stop TTS during generation stop:", error);
  });
};

  // 返回聊天状态和控制方法
  return {
    messages,
    isLoading,
    handleSendMessage,
    handleStopGeneration,
  };
}
