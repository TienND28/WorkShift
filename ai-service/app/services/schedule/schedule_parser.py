from __future__ import annotations

from datetime import date
from pathlib import Path

from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.schedule import ScheduleParseMeta, ScheduleParseResponse
from app.services.ai.gemini_client import AIProviderError, GeminiScheduleClient


class ScheduleFileError(ValueError):
    pass


SUPPORTED_MIME_TYPES = {
    "image/png",
    "image/jpeg",
    "image/webp",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}

MIME_BY_SUFFIX = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}


class ScheduleParserService:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.client = GeminiScheduleClient(settings)

    def resolve_mime_type(self, filename: str | None, content_type: str | None) -> str:
        normalized = (content_type or "").lower().split(";", 1)[0].strip()
        if normalized in SUPPORTED_MIME_TYPES:
            return normalized
        suffix = Path(filename or "").suffix.lower()
        inferred = MIME_BY_SUFFIX.get(suffix)
        if not inferred:
            raise ScheduleFileError("Chỉ hỗ trợ file PNG, JPG, WEBP, XLS và XLSX.")
        return inferred

    def parse(
        self,
        content: bytes,
        filename: str | None,
        content_type: str | None,
        reference_date: date,
    ) -> ScheduleParseResponse:
        if not content:
            raise ScheduleFileError("File tải lên đang trống.")
        if len(content) > self.settings.max_upload_bytes:
            max_mb = self.settings.max_upload_bytes // (1024 * 1024)
            raise ScheduleFileError(f"Dung lượng file không được vượt quá {max_mb} MB.")

        mime_type = self.resolve_mime_type(filename, content_type)
        try:
            raw = self.client.parse(content, mime_type, reference_date)
            rows = raw.get("rows", [])
            warnings = [
                warning
                for row in rows
                for warning in row.get("warnings", [])
                if isinstance(warning, str)
            ]
            requires_review = bool(warnings) or any(
                float(row.get("confidence", 0)) < 0.85 for row in rows
            )
            return ScheduleParseResponse.model_validate(
                {
                    "dates": raw.get("dates", []),
                    "rows": rows,
                    "meta": ScheduleParseMeta(
                        source="gemini",
                        model=self.settings.gemini_model,
                        requiresReview=requires_review,
                        warnings=warnings,
                    ),
                }
            )
        except ValidationError as error:
            raise ScheduleFileError(
                "Dữ liệu AI chưa đạt schema lịch làm việc; vui lòng kiểm tra file rõ nét hơn."
            ) from error
        except AIProviderError:
            raise
