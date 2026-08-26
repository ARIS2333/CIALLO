# uvicorn llm_service.main:app --reload --port 8000

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, SecretStr
from typing import AsyncGenerator, List

import os
import dotenv

from agentscope.credential import DashScopeCredential
from agentscope.message import AssistantMsg, Msg, SystemMsg, UserMsg
from agentscope.model import DashScopeChatModel

# 加载环境变量
dotenv.load_dotenv()

api_key = os.environ["DASHSCOPE_API_KEY"]
workspace_id = os.environ["DASHSCOPE_WORKSPACE_ID"]
model_name = os.environ.get("QWEN_MODEL", "qwen-flash")

# 通过 agentscope 统一封装LLM调用：以后要换provider（OpenAI/Anthropic/...）
# 只需要换这里的 credential + ChatModel 类，下面的路由逻辑完全不用动
credential = DashScopeCredential(
    api_key=SecretStr(api_key),
    base_url=(
        f"https://{workspace_id}"
        ".cn-beijing.maas.aliyuncs.com/compatible-mode/v1"
    ),
)

stream_model = DashScopeChatModel(credential=credential, model=model_name, stream=True)
sync_model = DashScopeChatModel(credential=credential, model=model_name, stream=False)

# FastAPI app
app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://127.0.0.1:5173", "http://localhost:5173"],  # 允许前端地址
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有方法
    allow_headers=["*"],  # 允许所有头部
)


# 请求体
"""
In postman:
{
  "content": [
    {
      "role": "user",
      "content": "你好"
    }
  ]
}
"""


class ChatRequest(BaseModel):
    content: List[dict]  # [{"role": "user", "content": "你好"}]


_ROLE_TO_MSG_FACTORY = {
    "user": UserMsg,
    "assistant": AssistantMsg,
    "system": SystemMsg,
}


def build_messages(content: List[dict]) -> List[Msg]:
    messages: List[Msg] = []
    for item in content:
        role = item.get("role", "user")
        factory = _ROLE_TO_MSG_FACTORY.get(role, UserMsg)
        messages.append(factory(name=role, content=item.get("content", "")))
    return messages


# 流式响应生成器
async def chat_stream(content: List[dict]) -> AsyncGenerator[str, None]:
    messages = build_messages(content)

    # agentscope的流式chunk语义：中间chunk是增量delta，但最后一个(is_last=True)的chunk
    # 会把完整文本再重发一次 —— 这里用「与已累积文本对比」的方式去重，避免把结尾内容重复输出
    accumulated = ""
    async for chunk in await stream_model(messages=messages):
        for block in chunk.content:
            text = getattr(block, "text", None)
            if not text:
                continue
            if text == accumulated:
                continue
            if text.startswith(accumulated):
                delta = text[len(accumulated):]
                accumulated = text
            else:
                delta = text
                accumulated += text
            if delta:
                yield delta


async def generate_chat_completion(content: List[dict]) -> str:
    messages = build_messages(content)
    response = await sync_model(messages=messages)
    return "".join(
        block.text for block in response.content if getattr(block, "text", None)
    )


# 路由
@app.post("/chat_stream")
async def chat(req: ChatRequest):
    return StreamingResponse(
        chat_stream(req.content),
        media_type="text/plain"
    )


@app.post("/chat_unstream")
async def chat_unstream(req: ChatRequest):
    return await generate_chat_completion(req.content)
