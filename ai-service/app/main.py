from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.services.gemini_service import GeminiService
from app.config import PORT

app = FastAPI(title="WorkShift AI Service")

# Enable CORS for internal communication and frontend testing
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"status": "ok", "service": "WorkShift AI Service"}

@app.post("/api/ai/parse-schedule")
async def parse_schedule(file: UploadFile = File(...)):
    """
    Accepts an uploaded file (Image or Excel document), forwards it to Gemini,
    and returns a structured JSON object representing the schedule.
    """
    try:
        content = await file.read()
        mime_type = file.content_type
        
        # Default mime types based on extension if not provided by form-data
        if not mime_type or mime_type == "application/octet-stream":
            filename = file.filename.lower() if file.filename else ""
            if filename.endswith(".xlsx"):
                mime_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            elif filename.endswith(".xls"):
                mime_type = "application/vnd.ms-excel"
            elif filename.endswith(".png"):
                mime_type = "image/png"
            elif filename.endswith(".jpg") or filename.endswith(".jpeg"):
                mime_type = "image/jpeg"
            elif filename.endswith(".webp"):
                mime_type = "image/webp"

        result = GeminiService.parse_schedule(content, mime_type)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=PORT, reload=True)
