// services/api.js

import type { ChatMessageInDB, SaveMessageRequest} from '../types/chat';

/**
 * 后端TinyDB服务API的基础URL
 * 所有与数据库相关的API请求都将基于此URL进行
 */
const API_BASE_URL = "http://127.0.0.1:8002/db/api/v1"; // change to your backend URL


/**
 * 获取指定会话的所有消息记录
 * 
 * 此函数通过HTTP GET请求从后端TinyDB服务获取指定会话的所有聊天消息。
 * 它支持错误处理和日志记录，确保请求的可靠性和可调试性。
 * 
 * @param sessionId - 用于获取消息的会话ID
 * @param collection - 用于指定存储消息的集合名称，默认为"chatmessages"
 * @returns 返回一个Promise，包含该会话中的所有聊天消息数组
 */
export const getMessages = async (sessionId: string, collection: string = "chatmessages"): Promise<ChatMessageInDB[]> => {
    try {
        // 向后端发送GET请求以获取指定会话的消息
        const response = await fetch(`${API_BASE_URL}/getMessages?sessionId=${sessionId}&collection=${collection}`, {
            method: 'GET',                    // HTTP方法为GET
            headers: {
                'Content-Type': 'application/json',  // 设置请求头为JSON格式
            },
        });

        // 检查响应状态，如果不是2xx则抛出错误
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // 解析响应数据为JSON格式
        const data = await response.json();
        // 记录成功获取消息的日志
        console.log('Success-getMessages:', data);
        // 返回获取到的消息数据
        return data;
    } catch (error) {
        // 捕获并记录获取消息过程中的错误
        console.error('Error fetching messages:', error);
        // 重新抛出错误以供调用方处理
        throw error;
    }
};


/**
 * 将消息保存到数据库
 * 
 * 此函数通过HTTP POST请求将聊天消息保存到后端TinyDB数据库。
 * 它确保消息数据被正确序列化并发送到后端服务。
 * 
 * @param messageData - 要保存的消息数据对象
 * @param collection - 用于指定存储消息的集合名称，默认为"chatmessages"
 * @returns 返回一个Promise，包含保存后的消息数据数组
 */
export const postMessage = async (messageData: SaveMessageRequest, collection: string = "chatmessages"): Promise<ChatMessageInDB[]>  => {
    try {
        // 向后端发送POST请求以保存消息数据
        const response = await fetch(`${API_BASE_URL}/postMessage?collection=${collection}`, {
            method: 'POST',                   // HTTP方法为POST
            headers: {
                'Content-Type': 'application/json',  // 设置请求头为JSON格式
            },
            // 将消息数据序列化为JSON字符串
            body: JSON.stringify(messageData),
        });

        // 检查响应状态，如果不是2xx则抛出错误
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // 解析响应数据为JSON格式
        const data = await response.json();
        // 返回保存后的消息数据
        return data;
    } catch (error) {
        // 捕获并记录发送消息过程中的错误
        console.error('Error sending message:', error);
        // 重新抛出错误以供调用方处理
        throw error;
    }
};