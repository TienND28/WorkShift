import os
from dotenv import load_dotenv

load_dotenv()

PORT = int(os.getenv("PORT", 5001))
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
