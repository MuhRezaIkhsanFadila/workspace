# Project Fundamental Analyzer

A professional web application for inspecting uploaded project archives and producing concise technical insights.

## Features

- Upload any `.zip` project archive
- Automatic extraction and structural mapping
- Detection of languages, frameworks/libraries, and architectural hints
- Identification of key files (README, requirements, manifests, env files, etc.)
- Fundamental analysis covering:
  - High-level project summary
  - Potential code smells
  - Basic security risk hints
  - Actionable best-practice recommendations
- Clean Tailwind-powered UI backed by FastAPI

## Tech Stack

- **Backend:** FastAPI (Python)
- **Frontend:** HTML + Tailwind CSS
- **Analyzer Logic:** Modular services under `backend/analyzer`

## Getting Started

```bash
python -m venv .venv
# Windows
.venv\\Scripts\\activate
# macOS/Linux
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

Open <http://127.0.0.1:8000> in your browser.

## Project Structure

```
ProjectFundamentalAnalyzer/
├─ backend/
│  ├─ analyzer/        # Core analysis modules
│  ├─ config.py        # Runtime configuration helpers
│  └─ main.py          # FastAPI application entrypoint
├─ frontend/
│  ├─ static/          # Frontend scripts
│  └─ templates/       # Jinja2 templates
├─ requirements.txt
└─ README.md
```

## Notes

- Uploaded archives are processed inside isolated temporary directories and removed after analysis.
- Analyzer modules are pure-Python utilities suitable for reuse or unit testing.
