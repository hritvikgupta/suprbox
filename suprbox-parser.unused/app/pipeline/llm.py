"""Single shared OpenRouter client.  Used for both enrichment (cheap calls)
and synthesis (final answer).  OpenRouter is OpenAI-compatible — we just
override base_url."""

from openai import OpenAI
from ..config import settings


client = OpenAI(
    api_key=settings.openrouter_api_key,
    base_url=settings.openrouter_base_url,
    default_headers={
        "HTTP-Referer": "https://app.suprbox.com",
        "X-Title": "Suprbox Parser",
    },
)


def chat(system: str, user: str, max_tokens: int = 1024, json_mode: bool = False) -> str:
    kwargs = {
        "model": settings.llm_model,
        "max_tokens": max_tokens,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    }
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}
    resp = client.chat.completions.create(**kwargs)
    return resp.choices[0].message.content or ""
