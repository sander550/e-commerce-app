import os
from dotenv import load_dotenv

# Load .env file
load_dotenv()

class Settings:
    # ---------------------------------------------------------
    # APP CONFIG
    # ---------------------------------------------------------
    APP_NAME = "Ecommerce app"
    APP_PORT = "8000"

    # ---------------------------------------------------------
    # DATABASE (POSTGRES)
    # ---------------------------------------------------------
    DATABASE_URL = os.getenv("DATABASE_URL")

    # ---------------------------------------------------------
    # VECTOR SEARCH (pgvector)
    # ---------------------------------------------------------
    VECTOR_DIMENSIONS = int(os.getenv("VECTOR_DIMENSIONS", "384"))

    # ---------------------------------------------------------
    #  Ollama
    # ---------------------------------------------------------
    OLLAMA_HOST = os.getenv("OLLAMA_HOST")  # Change this in env if you use localhost
    EMBEDDING_TIMEOUT = 30

    EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL")
    CHAT_STATE_MODEL = os.getenv("CHAT_STATE_MODEL")
    CHAT_RESPONSE_MODEL = os.getenv("OLLAMA_CHAT_MODEL")

    # ---------------------------------------------------------
    # JWT AUTH
    # ---------------------------------------------------------
    JWT_SECRET = os.getenv("JWT_SECRET")
    JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", 30))
    JWT_REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("JWT_REFRESH_TOKEN_EXPIRE_DAYS", 7))
    REFRESH_TOKEN_KEY = str(os.getenv("REFRESH_TOKEN_KEY"))
    # The bundled Compose deployment serves HTTP on port 80 by default.
    # Set AUTH_COOKIE_SECURE=true when TLS is enabled in front of the app.
    AUTH_COOKIE_SECURE = os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true"

    # ---------------------------------------------------------
    # PASSWORD HASHING
    # ---------------------------------------------------------
    PASSWORD_HASH_SCHEME = os.getenv("HASHING_SCHEME", "argon2")

    # ---------------------------------------------------------
    # REDIS
    # ---------------------------------------------------------
    REDIS_HOST: str = "redis"
    REDIS_PORT: int = 6379
    # Must stay comfortably above any Redis blocking timeout (the email worker
    # blocks on BRPOP for 5s). If the socket timeout is equal or lower, the
    # client can give up reading before Redis replies, raising TimeoutError.
    REDIS_SOCKET_TIMEOUT: int = int(os.getenv("REDIS_SOCKET_TIMEOUT", "15"))

    # ---------------------------------------------------------
    # EMAIL (optional)
    # ---------------------------------------------------------
    SMTP_HOST = os.getenv("SMTP_HOST")
    # aiosmtplib needs an int here, not the raw env string.
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USER = os.getenv("SMTP_USER")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
    SMTP_SENDER = os.getenv("SMTP_FROM")

    # ---------------------------------------------------------
    # LOGGING
    # ---------------------------------------------------------
    LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO")
    LOG_FORMAT = os.getenv("LOG_FORMAT", "default")

    # ---------------------------------------------------------
    # PAYPAL
    # ---------------------------------------------------------
    PAYPAL_CLIENT_ID = os.getenv("PAYPAL_CLIENT_ID")
    PAYPAL_SECRET = os.getenv("PAYPAL_SECRET")
    PAYPAL_MODE = os.getenv("PAYPAL_MODE", "sandbox")
    PAYPAL_RETURN_URL = os.getenv("PAYPAL_RETURN_URL")
    PAYPAL_CANCEL_URL = os.getenv("PAYPAL_CANCEL_URL")

    # ---------------------------------------------------------
    # RATE LIMITING
    # ---------------------------------------------------------

    GLOBAL_IP_LIMIT = 300
    GLOBAL_USER_LIMIT = 60
    GLOBAL_WINDOW_SECONDS = 60

    LOGIN_IP_LIMIT = 50
    LOGIN_USER_LIMIT = 5
    LOGIN_WINDOW_SECONDS = 15 * 60

    # ---------------------------------------------------------
    # TAX
    # ---------------------------------------------------------
    TAX_RATE: float = 0.20

    # ---------------------------------------------------------
    # WORKER
    # ---------------------------------------------------------
    RESERVATION_TIME: int = 60 * 15
    MAX_EMAIL_SEND_ATTEMPTS = 3
    QUEUE = "email_queue"


settings = Settings()
