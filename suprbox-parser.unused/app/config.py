from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Same Neon URL as the Next.js app
    database_url: str

    # Internal-only: shared token Next.js → Python
    internal_token: str

    # OpenRouter for the LLM and reranker
    openrouter_api_key: str
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    llm_model: str = "x-ai/grok-4.3"
    rerank_model: str = "cohere/rerank-4-pro"

    # Optional direct Cohere fallback if OpenRouter rerank is disabled on the key
    cohere_api_key: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
