from __future__ import annotations

from datetime import date

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ScheduleCell(BaseModel):
    any: int = Field(default=0, ge=0, le=500)
    male: int = Field(default=0, ge=0, le=500)
    female: int = Field(default=0, ge=0, le=500)

    @property
    def total(self) -> int:
        return self.any + self.male + self.female


class ScheduleRow(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    department_name: str = Field(alias="departmentName", min_length=1, max_length=160)
    start_time: str = Field(alias="startTime", pattern=r"^(?:[01]\d|2[0-4]):[0-5]\d$")
    end_time: str = Field(alias="endTime", pattern=r"^(?:[01]\d|2[0-4]):[0-5]\d$")
    salary: int = Field(default=0, ge=0, le=100_000_000)
    color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    cells: dict[str, ScheduleCell] = Field(default_factory=dict)
    confidence: float = Field(default=0.8, ge=0, le=1)
    warnings: list[str] = Field(default_factory=list)

    @field_validator("department_name")
    @classmethod
    def normalize_department_name(cls, value: str) -> str:
        return " ".join(value.split())

    @field_validator("start_time", "end_time")
    @classmethod
    def normalize_midnight(cls, value: str) -> str:
        return "00:00" if value == "24:00" else value

    @field_validator("cells")
    @classmethod
    def validate_cell_dates(cls, value: dict[str, ScheduleCell]) -> dict[str, ScheduleCell]:
        for raw_date in value:
            date.fromisoformat(raw_date)
        return value


class ScheduleParseMeta(BaseModel):
    source: str
    model: str | None = None
    requires_review: bool = Field(alias="requiresReview")
    warnings: list[str] = Field(default_factory=list)


class ScheduleParseResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    dates: list[str]
    rows: list[ScheduleRow]
    meta: ScheduleParseMeta

    @field_validator("dates")
    @classmethod
    def validate_dates(cls, value: list[str]) -> list[str]:
        normalized = sorted({date.fromisoformat(item).isoformat() for item in value})
        if not normalized:
            raise ValueError("Không tìm thấy ngày làm việc trong file.")
        return normalized

    @model_validator(mode="after")
    def ensure_cells_match_dates(self) -> "ScheduleParseResponse":
        allowed_dates = set(self.dates)
        if not self.rows:
            raise ValueError("Không tìm thấy ca làm việc trong file.")
        for row in self.rows:
            unknown_dates = set(row.cells) - allowed_dates
            if unknown_dates:
                raise ValueError(
                    f"Ca '{row.department_name}' chứa ngày không có trong tiêu đề: "
                    + ", ".join(sorted(unknown_dates))
                )
            for item in self.dates:
                row.cells.setdefault(item, ScheduleCell())
        return self
