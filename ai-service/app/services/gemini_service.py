import json
import google.generativeai as genai
from app.config import GEMINI_API_KEY
from PIL import Image
import io

# Configure Gemini API
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
else:
    print("Warning: GEMINI_API_KEY not found in environment")

class GeminiService:
    @staticmethod
    def parse_schedule(file_bytes: bytes, mime_type: str) -> dict:
        """
        Sends the uploaded schedule file (Image or Excel) to Gemini to extract structured schedule JSON.
        """
        # Select the appropriate model (flash model is fast and handles multimodal inputs well)
        model = genai.GenerativeModel("gemini-3.5-flash")

        # Prepare prompt
        prompt = """
        Analyze the shift schedule image or document provided.
        Extract the structured schedule data into the exact JSON format specified below.
        
        JSON schema:
        {
          "dates": ["YYYY-MM-DD", ...],
          "rows": [
            {
              "departmentName": "Name of department/position",
              "startTime": "HH:mm format (start of shift)",
              "endTime": "HH:mm format (end of shift)",
              "salary": numeric value (hourly wage or shift wage in VND, e.g. 250000 or 300000, convert salary terms like '250k/8h' to a single numeric value representing the total wage of the shift, e.g., 250000. If Hourly, multiply by shift hours, e.g., '30k/h' for 8 hours shift is 240000),
              "color": "HEX color code of the row's background or department cell color from the original file (e.g. '#FCFBF4', '#FFF5F5', etc.). Return null if there is no specific background color or if the document is plain white/black.",
              "cells": {
                "YYYY-MM-DD": {
                  "any": integer value (general slots count, e.g., '2' or '1' with no gender specification),
                  "male": integer value (male slots count, e.g., '1 nam' or '2 Nam'),
                  "female": integer value (female slots count, e.g., '6 Nữ' or '1 nữ')
                }
              }
            }
          ]
        }

        Instructions:
        1. Extract all date headers (e.g. '31-Jul', '1-Aug', '2-Aug'). Convert them to 'YYYY-MM-DD' format. Use the current year (2026) as context (e.g. '1-Aug' is '2026-08-01').
        2. Identify the departments/positions (e.g. 'Tạp vụ', 'Bếp Table 88', 'Bếp La Plage', 'Buồng phòng').
        3. Identify the shifts (e.g. '08:00 - 16:00', '16:00 - 24:00' -> startTime: '16:00', endTime: '24:00' or '00:00').
        4. For each row (department + shift), read the worker quantities under each date:
           - Look for cells like '2', '1 nam', '1 nữ', '2 Nam + 6 Nữ'.
           - Parse 'any' for general requirement, 'male' for Nam/nam, and 'female' for Nữ/nữ.
           - Empty cells should be represented as having 0 for any, male, and female.
        5. Extract the background fill color of the department or row cells from the document/image. If the row or department cells have a specific background color, return its HEX representation (e.g., '#F0F8FF' for light blue, '#FAF9F2' for light yellow, etc.). If the rows do not have any specific background color (or are plain white/gray/black), return null.
        6. The output must be valid, parseable JSON only, containing nothing else. Do not wrap it in markdown codeblocks.
        """

        # Prepare content parts
        contents = []

        if mime_type.startswith("image/"):
            # Load image using PIL
            image = Image.open(io.BytesIO(file_bytes))
            contents.append(image)
        else:
            # Handle document/Excel files by converting bytes to Gemini Part
            # Gemini API accepts raw file bytes via part upload
            file_part = {
                "mime_type": mime_type,
                "data": file_bytes
            }
            contents.append(file_part)

        contents.append(prompt)

        # Call Gemini
        response = model.generate_content(
            contents,
            generation_config={"response_mime_type": "application/json"}
        )

        try:
            parsed_data = json.loads(response.text)
            return parsed_data
        except Exception as e:
            # Fallback in case of raw text wrapping or malformed JSON
            text = response.text.strip()
            if text.startswith("```json"):
                text = text[7:]
            if text.endswith("```"):
                text = text[:-3]
            try:
                return json.loads(text.strip())
            except Exception as inner_e:
                raise ValueError(f"Failed to parse AI response into JSON: {str(inner_e)}. Raw text: {response.text}")
