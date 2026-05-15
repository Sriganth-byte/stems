import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'jwt-secret-key-change-in-production')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=30)

    SQLALCHEMY_DATABASE_URI = os.getenv(
        'DATABASE_URL',
        'mysql+pymysql://root:123456@localhost:3306/stems'
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    CORS_ORIGINS = os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(',')

    # AI Configuration
    AI_ENABLED = os.getenv('AI_ENABLED', 'true').lower() == 'true'
    AI_FALLBACK_ENABLED = os.getenv('AI_FALLBACK_ENABLED', 'true').lower() == 'true'
    AI_PROVIDER = os.getenv('AI_PROVIDER', 'ollama')
    OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')
    GEMINI_API_KEY = os.getenv('GEMINI_API_KEY', '')
    OLLAMA_BASE_URL = os.getenv('OLLAMA_BASE_URL', 'http://localhost:11434')
    OLLAMA_MODEL = os.getenv('OLLAMA_MODEL', 'llama3.1')
    OLLAMA_MULTI_MODELS = [
        model.strip()
        for model in os.getenv('OLLAMA_MULTI_MODELS', 'llama3.1,mistral,phi3').split(',')
        if model.strip()
    ]
    OLLAMA_TIMEOUT_SECONDS = int(os.getenv('OLLAMA_TIMEOUT_SECONDS', '60'))
    AI_MAX_CONTEXT_ITEMS = int(os.getenv('AI_MAX_CONTEXT_ITEMS', '25'))
    AI_CHAT_HISTORY_ENABLED = os.getenv('AI_CHAT_HISTORY_ENABLED', 'true').lower() == 'true'
    AI_ENABLE_AGENTS = os.getenv('AI_ENABLE_AGENTS', 'true').lower() == 'true'
    AI_ENABLE_MEMORY = os.getenv('AI_ENABLE_MEMORY', 'true').lower() == 'true'

    UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', 'uploads')
    MAX_UPLOAD_SIZE_MB = int(os.getenv('MAX_UPLOAD_SIZE_MB', '10'))
    ALLOWED_FILE_EXTENSIONS = os.getenv(
        'ALLOWED_FILE_EXTENSIONS',
        'pdf,docx,xlsx,png,jpg,jpeg,zip,txt,csv'
    ).split(',')
