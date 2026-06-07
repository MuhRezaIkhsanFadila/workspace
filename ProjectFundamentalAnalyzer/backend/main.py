from __future__ import annotations

import shutil
import uuid
import zipfile
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from .analyzer import ProjectAnalyzer
from .config import STATIC_DIR, TEMPLATES_DIR

app = FastAPI(title="Project Fundamental Analyzer", version="1.0.0")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

analyzer = ProjectAnalyzer()


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request, "result": None})


@app.post("/analyze", response_class=HTMLResponse)
async def analyze_project(request: Request, file: UploadFile = File(...)):
    if not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip archives are supported.")
    temp_file_path = None
    try:
        suffix = f"_{uuid.uuid4().hex}.zip"
        with NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            temp_file_path = Path(tmp.name)
            shutil.copyfileobj(file.file, tmp)

        result = analyzer.analyze_zip(temp_file_path)
        return templates.TemplateResponse(
            "index.html",
            {"request": request, "result": result, "filename": file.filename},
        )
    except zipfile.BadZipFile:
        raise HTTPException(status_code=400, detail="Invalid zip archive.")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {exc}") from exc
    finally:
        file.file.close()
        if temp_file_path and temp_file_path.exists():
            temp_file_path.unlink()
