// src/services/chatHistoryManager.ts
import { getMessages } from "../services/api_mongoDB";
import type { SaveMessageRequest, ChatMessage } from "../types/chat";

interface CharacterConfig {
  systemPrompt: string;
}

/**
 * ChatHistoryManager 类用于管理聊天历史记录
 * 负责从数据库获取历史消息并将其格式化为适合LLM的上下文
 * 
 * 该类封装了聊天历史记录的管理逻辑，包括加载、格式化、添加和清空历史记录等功能。
 * 它还支持会话切换和角色配置管理，为与LLM的交互提供上下文支持。
 */
class ChatHistoryManager {
  /**
   * 存储聊天历史记录的私有数组
   * 包含所有已加载的历史消息
   */
  private history: SaveMessageRequest[] = [];
  
  /**
   * 当前会话ID
   * 用于区分不同会话的历史记录
   */
  private sessionId: string;
  
  /**
   * 角色配置对象
   * 包含系统提示等角色相关配置信息
   */
  private characterConfig: CharacterConfig;

  /**
   * 创建一个新的 ChatHistoryManager 实例
   * 
   * 构造函数初始化会话ID和角色配置。
   * 如果未提供角色配置，则使用默认配置。
   * 
   * @param sessionId 会话ID，用于区分不同会话的历史记录
   * @param characterConfig 角色配置，包含系统提示等信息
   */
  constructor(sessionId: string = "daily", characterConfig?: CharacterConfig) {
    this.sessionId = sessionId;
    // 如果未提供角色配置，则使用默认配置
    this.characterConfig = characterConfig || {
      systemPrompt: "You are a helpful AI assistant. Please provide concise and accurate answers."
    };
  }

  /**
   * 从数据库加载聊天历史记录
   * 
   * 此方法通过调用API从数据库获取指定会话的历史消息。
   * 如果加载失败，则记录错误并清空历史记录数组。
   * 
   * @returns Promise<SaveMessageRequest[]> 包含历史消息的数组
   */
  async loadHistory(): Promise<SaveMessageRequest[]> {
    try {
      // 调用API获取指定会话的历史消息
      this.history = await getMessages(this.sessionId, "chatmessages");
      // 返回加载的历史记录
      return this.history;
    } catch (error) {
      // 捕获并记录加载历史记录过程中的错误
      console.error("Failed to load chat history:", error);
      // 清空历史记录数组
      this.history = [];
      // 返回空的历史记录数组
      return this.history;
    }
  }

  /**
   * 获取格式化后的聊天历史，适用于发送给LLM
   * 
   * 此方法将内部存储的历史记录格式化为适合发送给LLM的格式。
   * 它会在历史记录前添加系统提示，并可选择限制返回的消息数量。
   * 
   * @param limit 限制返回的历史消息数量（可选，如果不提供则返回全部历史）
   * @returns 格式化后的聊天历史数组，包含系统提示和历史消息
   */
  getFormattedHistory(limit?: number): ChatMessage[] {
    // 添加系统提示作为第一条消息
    const systemMessage: ChatMessage = {
      role: "system",                    // 系统消息角色
      content: this.characterConfig.systemPrompt  // 系统提示内容
    };
    
    // 根据限制参数确定要使用的历史记录范围
    // 如果提供了limit参数，则只使用最近的limit条消息
    const historyToUse = limit ? this.history.slice(-limit) : this.history;
    
    // 将系统消息放在最前面，然后是历史消息
    return [
      systemMessage,
      ...historyToUse.map(msg => ({
        role: msg.role as "user" | "assistant" | "system",  // 转换角色类型
        content: msg.content  // 使用消息内容
      }))
    ];
  }

  /**
   * 将新消息添加到历史记录中
   * 
   * 此方法将新消息添加到内部历史记录数组中。
   * 使用展开运算符创建新数组以遵循不可变性原则。
   * 
   * @param message 新的消息，要添加到历史记录中的消息对象
   */
  addMessage(message: SaveMessageRequest): void {
    // 使用展开运算符创建新数组，遵循不可变性原则
    this.history = [...this.history, message];
  }

  /**
   * 清空历史记录
   * 
   * 此方法将内部历史记录数组重置为空数组。
   */
  clearHistory(): void {
    // 将历史记录数组重置为空数组
    this.history = [];
  }

  /**
   * 获取当前历史记录的副本
   * 
   * 此方法返回当前历史记录数组的副本，避免外部直接修改内部状态。
   * 
   * @returns 当前历史记录的副本
   */
  getHistory(): SaveMessageRequest[] {
    // 使用展开运算符创建数组副本，避免外部直接修改内部状态
    return [...this.history];
  }

  /**
   * 设置会话ID并重新加载历史记录
   * 
   * 此方法用于切换到不同的会话，更新会话ID并重新加载对应的历史记录。
   * 
   * @param sessionId 新的会话ID
   * @returns Promise<SaveMessageRequest[]> 加载的历史记录
   */
  async switchSession(sessionId: string): Promise<SaveMessageRequest[]> {
    // 更新会话ID
    this.sessionId = sessionId;
    // 重新加载指定会话的历史记录
    return await this.loadHistory();
  }

  /**
   * 更新角色配置
   * 
   * 此方法用于更新当前的角色配置，包括系统提示等信息。
   * 
   * @param characterConfig 新的角色配置
   */
  setCharacterConfig(characterConfig: CharacterConfig): void {
    // 更新角色配置
    this.characterConfig = characterConfig;
  }

  /**
   * 获取当前角色配置
   * 
   * 此方法返回当前的角色配置信息。
   * 
   * @returns 当前角色配置
   */
  getCharacterConfig(): CharacterConfig {
    // 返回当前角色配置
    return this.characterConfig;
  }
}

export default ChatHistoryManager;