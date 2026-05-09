import os
from dotenv import load_dotenv # <-- ADD THIS

# Force Python to read the .env file right now
load_dotenv() # <-- ADD THIS

class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-me")
    
    # Let's add a quick print statement to debug what Python is actually seeing
    db_url = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg2://postgres:YOUR_PASSWORD_HERE@localhost:5432/smart_task_db"
    )
    print("DEBUG - Python is trying to connect using:", db_url)
    
    SQLALCHEMY_DATABASE_URI = db_url
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    AUTO_CREATE_DATABASE = os.getenv("AUTO_CREATE_DATABASE", "true").lower() == "true"