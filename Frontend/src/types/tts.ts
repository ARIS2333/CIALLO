export type SynthesisState = "idle" | "running"

// 定义TTS API响应的数据结构
/**
 * TTS开始合成响应接口
 * 定义了startTTS_api函数返回的数据结构
 */
export interface TTSStartResponse {
  /**
   * 操作状态，表示请求是否成功
   */
  status: string;
  
  /**
   * 响应消息，提供关于操作结果的详细信息
   */
  message: string;
  
  /**
   * TTS服务的当前状态
   */
  state: SynthesisState;
}

/**
 * TTS停止合成响应接口
 * 定义了stopTTS_api函数返回的数据结构
 */
export interface TTSStopResponse {
  /**
   * 操作状态，表示请求是否成功
   */
  status: string;
  
  /**
   * 响应消息，提供关于操作结果的详细信息
   */
  message: string;
  
  /**
   * TTS服务的当前状态
   */
  state: SynthesisState;
}

/**
 * TTS状态查询响应接口
 * 定义了getTTSStatus_api函数返回的数据结构
 */
export interface TTSStatusResponse {
  /**
   * TTS服务的当前状态
   */
  state: SynthesisState;
}