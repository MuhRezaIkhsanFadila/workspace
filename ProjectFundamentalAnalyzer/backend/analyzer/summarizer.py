from __future__ import annotations

from pathlib import Path
from textwrap import shorten
from typing import List

SUMMARY_MAX_LEN = 240


def summarize_readme(root: Path) -> str:
    candidates = list(root.rglob("README.md"))
    if not candidates:
        return "README file not found."
    readme = candidates[0]
    try:
        text = readme.read_text(encoding="utf-8")
    except Exception:
        return "README exists but could not be read."
    lines = "\n".join(line.strip() for line in text.splitlines() if line.strip())
    return shorten(lines, width=SUMMARY_MAX_LEN, placeholder="...")


def synthesize_summary(
    languages: dict,
    frameworks: List[str],
    architecture: List[str],
    important_files: List[str],
) -> str:
    parts: List[str] = []
    if languages:
        lang_summary = ", ".join(f"{lang} ({count} files)" for lang, count in languages.items())
        parts.append(f"Detected languages: {lang_summary}.")
    if frameworks:
        parts.append(f"Framework/library hints: {', '.join(frameworks)}.")
    if architecture:
        parts.append(f"Architecture cues: {', '.join(architecture)}.")
    if important_files:
        parts.append(f"Key files present: {', '.join(important_files[:6])}.")
    return parts and " ".join(parts) or "Project traits unclear — provide additional metadata."
