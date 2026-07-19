import os
from pathlib import Path
from urllib.parse import urlparse
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent
load_dotenv(dotenv_path=ROOT / '.env', override=True)


class Config:
    DATABASE_URL = os.getenv('DATABASE_URL', '')

    if DATABASE_URL:
        parsed = urlparse(DATABASE_URL)
        DB_HOST = os.getenv('DB_HOST') or parsed.hostname or 'localhost'
        DB_PORT = int(os.getenv('DB_PORT') or parsed.port or 3306)
        DB_USER = os.getenv('DB_USER') or os.getenv('DB_USERNAME') or (parsed.username or 'root')
        DB_PASSWORD = os.getenv('DB_PASSWORD') or parsed.password or ''
        DB_NAME = os.getenv('DB_NAME') or os.getenv('DB_DATABASE') or (parsed.path.lstrip('/') or 'portfolio')
    else:
        DB_HOST = os.getenv('DB_HOST', 'localhost')
        DB_PORT = int(os.getenv('DB_PORT', '3306'))
        DB_USER = os.getenv('DB_USER') or os.getenv('DB_USERNAME', 'root')
        DB_PASSWORD = os.getenv('DB_PASSWORD', '')
        DB_NAME = os.getenv('DB_NAME') or os.getenv('DB_DATABASE', 'portfolio')

    MYSQL_CONFIG = {
        'host': DB_HOST,
        'port': DB_PORT,
        'user': DB_USER,
        'password': DB_PASSWORD,
        'database': DB_NAME,
        'ssl_ca': os.getenv('DB_CA_PATH', None)
    }

    SECRET_KEY = os.getenv('SECRET_KEY') or os.getenv('APP_SECRET_KEY') or 'change-me'
    DEBUG = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'

    CLOUDINARY_CLOUD_NAME = os.getenv('CLOUDINARY_CLOUD_NAME', '')
    CLOUDINARY_API_KEY = os.getenv('CLOUDINARY_API_KEY', '')
    CLOUDINARY_API_SECRET = os.getenv('CLOUDINARY_API_SECRET', '')

    RESEND_API_KEY = os.getenv('RESEND_API_KEY', '')
    EMAIL_FROM = os.getenv('EMAIL_FROM', '')
    EMAIL_TO = os.getenv('EMAIL_TO', os.getenv('EMAIL_FROM', ''))
    EMAIL_PROVIDER = os.getenv('EMAIL_PROVIDER', 'resend').lower()
    EMAIL_SMTP_HOST = os.getenv('EMAIL_SMTP_HOST', 'smtp.gmail.com')
    EMAIL_SMTP_PORT = int(os.getenv('EMAIL_SMTP_PORT', '465'))
    EMAIL_SMTP_USERNAME = os.getenv('EMAIL_SMTP_USERNAME', '')
    EMAIL_SMTP_PASSWORD = os.getenv('EMAIL_SMTP_PASSWORD', '')