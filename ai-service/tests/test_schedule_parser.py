from datetime import date

import pytest

from app.core.config import Settings
from app.services.schedule.schedule_parser import ScheduleFileError, ScheduleParserService


def settings() -> Settings:
    return Settings(
        app_name="Test AI",
        environment="test",
        port=5001,
        cors_origins=("http://localhost:5173",),
        gemini_api_key=None,
        gemini_model="test-model",
        max_upload_bytes=16,
        request_timeout_seconds=1,
    )


def test_rejects_empty_file() -> None:
    parser = ScheduleParserService(settings())
    with pytest.raises(ScheduleFileError, match="đang trống"):
        parser.parse(b"", "schedule.png", "image/png", date.today())


def test_rejects_unsupported_file() -> None:
    parser = ScheduleParserService(settings())
    with pytest.raises(ScheduleFileError, match="Chỉ hỗ trợ"):
        parser.resolve_mime_type("schedule.pdf", "application/pdf")


def test_rejects_oversized_file_before_calling_provider() -> None:
    parser = ScheduleParserService(settings())
    with pytest.raises(ScheduleFileError, match="Dung lượng"):
        parser.parse(b"x" * 17, "schedule.png", "image/png", date.today())
