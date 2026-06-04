from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "OPC UA Digital Twin Platform"
    APP_VERSION: str = "1.0.0"
    DATABASE_URL: str = "sqlite:///./opcua_digitaltwin.db"
    SECRET_KEY: str = "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"]

    class Config:
        env_file = ".env"


settings = Settings()
