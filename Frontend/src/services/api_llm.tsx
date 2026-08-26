// src/services/api_llm.tsx

import type { ChatRequest } from '../types/chat';

/**
 * 后端API的基础URL
 * 所有LLM相关API请求都将基于此URL进行
 */
const API_BASE_URL = "http://127.0.0.1:8000"; // change to your backend URL


/**
 * 流式获取LLM响应结果
 * 
 * 此函数通过Fetch API与后端LLM服务通信，实现流式响应处理。
 * 它支持请求中断功能，允许用户在响应生成过程中取消请求。
 * 响应数据以块(chunk)的形式逐步返回，提供更好的用户体验。
 * 
 * @param request 聊天请求对象，包含消息历史和模型信息
 * @param onChunk 处理每个响应块的回调函数，用于实时更新UI
 * @param signal 可选的AbortSignal，用于中断请求
 * @returns 无返回值的Promise，在流处理完成后解析
 */
export async function streamLLMResponse(
  request: ChatRequest,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  // 发送请求到后端API
  // 使用fetch API向后端LLM服务发送POST请求
  const res = await fetch(`${API_BASE_URL}/chat_stream`, {
    method: "POST",                    // HTTP方法为POST
    headers: { "Content-Type": "application/json" },  // 设置请求头为JSON格式
    body: JSON.stringify(request),     // 将请求对象序列化为JSON字符串
    signal,                            // 传递AbortSignal以支持请求中断
  });

  // 检查响应是否包含body，如果没有则抛出错误
  if (!res.body) throw new Error("No response body");

  // 创建读取器和解码器以处理流式响应
  // getReader()方法返回一个ReadableStreamDefaultReader用于读取流数据
  const reader = res.body.getReader();
  // const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();  
  // 创建TextDecoder用于将Uint8Array数据解码为字符串
  const decoder = new TextDecoder();

  // 逐块读取流式响应数据
  // 使用无限循环持续读取流数据，直到完成为止
  while (true) {
    // 从流中读取下一个数据块
    const { value, done } = await reader.read();
    // 如果done为true，表示流已结束，退出循环
    if (done) break;

    // 将Uint8Array数据解码为字符串块
    // 使用stream: true选项确保正确处理多字节字符
    const chunk = decoder.decode(value, { stream: true });
    // 调用回调函数处理当前数据块
    onChunk(chunk);
  }
}

/**
 * 获取LLM的非流式响应结果
 * 
 * 此函数通过Fetch API与后端LLM服务通信，获取完整的响应结果。
 * 与流式响应不同，该函数会等待整个响应生成完毕后一次性返回结果。
 * 
 * @param request 聊天请求对象，包含消息历史和模型信息
 * @param signal 可选的AbortSignal，用于中断请求
 * @returns 返回完整的响应文本
 */
export async function getLLMResponse(
  request: ChatRequest,
  signal?: AbortSignal,
): Promise<string> {
  // 发送请求到后端API
  // 使用fetch API向后端LLM服务发送POST请求
  const res = await fetch(`${API_BASE_URL}/chat_unstream`, {
    method: "POST",                    // HTTP方法为POST
    headers: { "Content-Type": "application/json" },  // 设置请求头为JSON格式
    body: JSON.stringify(request),     // 将请求对象序列化为JSON字符串
    signal,                            // 传递AbortSignal以支持请求中断
  });

  // 检查响应状态，如果不是OK则抛出错误
  if (!res.ok) {
    throw new Error(`HTTP error! status: ${res.status}`);
  }

  // 将响应体解析为文本并返回
  return await res.text();
}