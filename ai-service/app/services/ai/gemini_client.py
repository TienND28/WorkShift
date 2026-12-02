from __future__ import annotations

import json
from datetime import date
from typing import Any

from google import genai
from google.genai import types

from app.core.config import Settings
from app.services.ai.prompts import build_schedule_prompt


class AIProviderError(RuntimeError):
    pass


class GeminiScheduleClient:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.client = (
            genai.Client(api_key=settings.gemini_api_key)
            if settings.gemini_api_key
            else None
        )

    def parse(self, content: bytes, mime_type: str, reference_date: date) -> dict[str, Any]:
        if not self.settings.gemini_api_key:
            raise AIProviderError("AI service chưa được cấu hình GEMINI_API_KEY.")

        if not self.client:
            raise AIProviderError("AI service chưa được khởi tạo.")
        parts: list[Any] = [
            build_schedule_prompt(reference_date),
            types.Part.from_bytes(data=content, mime_type=mime_type),
        ]

        try:
            response = self.client.models.generate_content(
                model=self.settings.gemini_model,
                contents=parts,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    temperature=0,
                ),
            )
            raw_text = (response.text or "").strip()
        except Exception as error:
            raise AIProviderError("Không thể kết nối hoặc nhận kết quả từ Gemini.") from error

        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]
        try:
            return json.loads(raw_text.strip())
        except json.JSONDecodeError as error:
            raise AIProviderError("Gemini trả về dữ liệu không đúng định dạng JSON.") from error
