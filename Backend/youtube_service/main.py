from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
import dotenv

from youtube_transcript_api import (
    YouTubeTranscriptApi,
    TranscriptsDisabled,
    NoTranscriptFound,
    VideoUnavailable,
    CouldNotRetrieveTranscript,
)
from youtube_transcript_api.proxies import GenericProxyConfig

# 加载环境变量（可选的代理配置，供部分地区直连YouTube受限时使用）
dotenv.load_dotenv()

# 优先尝试的字幕语言，找不到时会自动回退到该视频实际可用的任意一种字幕
DEFAULT_LANGUAGES = ["en", "zh-Hans", "zh-Hant", "zh"]

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://127.0.0.1:5173", "http://localhost:5173"],  # 允许前端地址
    allow_credentials=True,
    allow_methods=["*"],  # 允许所有方法
    allow_headers=["*"],  # 允许所有头部
)


def get_transcript_api() -> YouTubeTranscriptApi:
    """按需构建 YouTubeTranscriptApi 实例；若配置了代理环境变量则启用代理。"""
    http_proxy = os.getenv("YOUTUBE_HTTP_PROXY")
    https_proxy = os.getenv("YOUTUBE_HTTPS_PROXY")
    if http_proxy or https_proxy:
        return YouTubeTranscriptApi(
            proxy_config=GenericProxyConfig(
                http_url=http_proxy,
                https_url=https_proxy,
            )
        )
    return YouTubeTranscriptApi()


class TranscriptSegment(BaseModel):
    text: str
    start: float
    duration: float


class TranscriptResponse(BaseModel):
    videoId: str
    language: str
    languageCode: str
    isGenerated: bool
    transcript: List[TranscriptSegment]


@app.get("/transcript", response_model=TranscriptResponse)
async def get_transcript(
    videoId: str = Query(..., description="YouTube 视频 ID，例如 'XKzBHMJ7bV8'"),
    languages: Optional[str] = Query(
        default=None,
        description="按优先级排列的语言代码，逗号分隔，例如 'en,zh-Hans'。不传则使用默认语言列表，并在都找不到时回退到该视频任意可用字幕。",
    ),
):
    api = get_transcript_api()
    preferred_languages = (
        [lang.strip() for lang in languages.split(",") if lang.strip()]
        if languages
        else DEFAULT_LANGUAGES
    )

    try:
        fetched = api.fetch(videoId, languages=preferred_languages)
    except NoTranscriptFound:
        # 请求的语言都没有对应字幕时，回退到该视频实际可用的第一个字幕（无论语言）
        try:
            transcript_list = api.list(videoId)
            fetched = next(iter(transcript_list)).fetch()
        except (TranscriptsDisabled, NoTranscriptFound, VideoUnavailable) as e:
            raise HTTPException(
                status_code=404,
                detail=f"No transcript available for video '{videoId}': {e}",
            )
    except TranscriptsDisabled as e:
        raise HTTPException(
            status_code=404,
            detail=f"Transcripts are disabled for video '{videoId}': {e}",
        )
    except VideoUnavailable as e:
        raise HTTPException(
            status_code=404,
            detail=f"Video '{videoId}' is unavailable: {e}",
        )
    except CouldNotRetrieveTranscript as e:
        raise HTTPException(
            status_code=502,
            detail=f"Could not retrieve transcript for '{videoId}': {e}",
        )

    return TranscriptResponse(
        videoId=videoId,
        language=fetched.language,
        languageCode=fetched.language_code,
        isGenerated=fetched.is_generated,
        transcript=fetched.to_raw_data(),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8003)
