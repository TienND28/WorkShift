# WorkShift AI Service

Microservice FastAPI chuyên xử lý các tác vụ AI của WorkShift. Service không sở hữu dữ liệu tuyển dụng và không ghi trực tiếp vào MongoDB; backend luôn là lớp xác thực, phân quyền và quyết định lưu dữ liệu.

## Cấu trúc

- `app/api/routes`: HTTP endpoint, không chứa prompt hoặc nghiệp vụ parsing.
- `app/core`: cấu hình môi trường dùng chung.
- `app/schemas`: hợp đồng dữ liệu Pydantic và validation.
- `app/services/ai`: adapter nhà cung cấp AI và prompt.
- `app/services/schedule`: quy tắc file, chuẩn hóa và kiểm tra kết quả.
- `tests`: unit test không gọi API thật.

## Chạy local

```powershell
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 5001
```

Không commit `GEMINI_API_KEY`. Mỗi kết quả import có `confidence`, `warnings` và `meta.requiresReview`; frontend phải cho nhà tuyển dụng xác nhận trước khi tạo tin tuyển dụng.

## API

- `GET /health`: health check.
- `POST /api/ai/parse-schedule?referenceDate=YYYY-MM-DD`: nhận PNG, JPG, WEBP, XLS hoặc XLSX, tối đa 10 MB theo cấu hình.

## Kiểm thử

```powershell
.\venv\Scripts\python.exe -m pytest -q
```
