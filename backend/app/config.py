from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )

    # SIE
    sie_api_key: str = ""
    sie_base_url: str = "https://api.superlinked.com"

    # Storage
    database_url: str = "sqlite:///./ordermind.db"
    upload_dir: str = "data/uploads"

    # Matching thresholds
    match_low_confidence: float = 0.55
    match_ambiguity_gap: float = 0.06
    match_auto_accept: float = 0.82

    # Demo defaults
    default_customer_id: str = "C001"

    @property
    def mock_mode(self) -> bool:
        """No key -> run every SIE step from fixtures, same output contract."""
        return not self.sie_api_key.strip()


@lru_cache
def get_settings() -> Settings:
    return Settings()
