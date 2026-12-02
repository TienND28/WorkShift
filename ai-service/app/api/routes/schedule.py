from datetime import date

from fastapi import APIRouter, File, HTTPException, Query, UploadFile, status

from app.core.config import get_settings
from app.services.ai.gemini_client import AIProviderError
from app.services.schedule.schedule_parser import ScheduleFileError, ScheduleParserService

router = APIRouter(prefix="/api/ai", tags=["schedule-import"])


@router.post("/parse-schedule")
async def parse_schedule(
    file: UploadFile = File(...),
    reference_date: date = Query(default_factory=date.today, alias="referenceDate"),
):
    content = await file.read()
    parser = ScheduleParserService(get_settings())
    try:
        result = parser.parse(content, file.filename, file.content_type, reference_date)
        return result.model_dump(by_alias=True)
    except ScheduleFileError as error:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(error)) from error
    except AIProviderError as error:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(error)) from error
