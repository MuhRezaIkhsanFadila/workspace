from __future__ import annotations

import json
from collections import Counter
from pathlib import Path
from typing import Dict, List, Optional, Set

LANGUAGE_EXTENSIONS: Dict[str, Set[str]] = {
    "Python": {".py"},
    "JavaScript": {".js", ".mjs", ".cjs"},
    "TypeScript": {".ts", ".tsx"},
    "Go": {".go"},
    "Java": {".java"},
    "C#": {".cs"},
    "C++": {".cpp", ".cc", ".hpp", ".h"},
    "Rust": {".rs"},
    "PHP": {".php"},
    "Ruby": {".rb"},
    "Kotlin": {".kt", ".kts"},
    "Swift": {".swift"},
}

FRAMEWORK_HINTS: Dict[str, List[str]] = {
    "FastAPI": ["fastapi", "uvicorn"],
    "Django": ["django"],
    "Flask": ["flask"],
    "React": ["react", "react-dom"],
    "Next.js": ["next"],
    "Vue": ["vue"],
    "Angular": ["@angular/core"],
    "Express": ["express"],
    "NestJS": ["@nestjs/core"],
    "Laravel": ["laravel/framework"],
    ".NET": ["microsoft.aspnetcore"],
    "Spring": ["spring-boot", "springframework"],
}

ARCHITECTURE_KEYWORDS: Dict[str, List[str]] = {
    "MVC": ["models", "views", "controllers"],
    "Clean Architecture": ["domain", "use_cases", "adapters"],
    "API-First": ["routers", "routes", "api", "endpoints"],
    "Monorepo": ["apps", "packages", "services"],
}

IMPORTANT_FILES = [
    "README.md",
    "readme.md",
    "requirements.txt",
    "pyproject.toml",
    "package.json",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "composer.json",
    "Cargo.toml",
    "go.mod",
    ".env",
    ".env.example",
    "Dockerfile",
    "docker-compose.yml",
    "Makefile",
]


def detect_languages(root: Path) -> Dict[str, int]:
    counter: Counter[str] = Counter()
    for file in root.rglob("*"):
        if file.is_file():
            ext = file.suffix.lower()
            for language, exts in LANGUAGE_EXTENSIONS.items():
                if ext in exts:
                    counter[language] += 1
    return dict(counter)


def _detect_frameworks_from_text(content: str) -> List[str]:
    detected: Set[str] = set()
    content_lower = content.lower()
    for framework, hints in FRAMEWORK_HINTS.items():
        if any(hint.lower() in content_lower for hint in hints):
            detected.add(framework)
    return sorted(detected)


def _read_manifest(path: Path) -> Optional[str]:
    if not path.exists():
        return None
    try:
        return path.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return None


def inspect_manifests(root: Path) -> List[str]:
    frameworks: Set[str] = set()
    files_to_check = [
        root / "requirements.txt",
        root / "pyproject.toml",
        root / "package.json",
        root / "composer.json",
        root / "Cargo.toml",
        root / "go.mod",
    ]
    for file in files_to_check:
        content = _read_manifest(file)
        if not content:
            continue
        if file.name == "package.json":
            try:
                data = json.loads(content)
                sections = [
                    data.get("dependencies", {}),
                    data.get("devDependencies", {}),
                ]
                for section in sections:
                    if isinstance(section, dict):
                        frameworks.update(
                            _detect_frameworks_from_text(" ".join(section.keys()))
                        )
            except json.JSONDecodeError:
                frameworks.update(_detect_frameworks_from_text(content))
        else:
            frameworks.update(_detect_frameworks_from_text(content))
    return sorted(frameworks)


def detect_architecture(root: Path) -> List[str]:
    findings: Set[str] = set()
    dirs = [str(p.relative_to(root)).lower() for p in root.rglob("*") if p.is_dir()]
    for name, keywords in ARCHITECTURE_KEYWORDS.items():
        matches = [any(keyword in path for path in dirs) for keyword in keywords]
        if all(matches):
            findings.add(name)
        elif any(matches):
            findings.add(f"{name} (partial indicators)")
    return sorted(findings)


def find_important_files(root: Path) -> List[str]:
    found = []
    for important in IMPORTANT_FILES:
        match = list(root.rglob(important))
        if match:
            found.append(str(match[0].relative_to(root)))
    return sorted(found)


def detect_code_smells(root: Path) -> List[str]:
    smells: List[str] = []
    if any(root.rglob("*.pyc")):
        smells.append("Compiled Python artifacts (.pyc) detected.")
    if any(root.rglob("__pycache__")):
        smells.append("`__pycache__` directories present; consider ignoring in VCS.")
    if any(root.rglob(".env")):
        smells.append(".env files included — ensure secrets are not committed.")
    large_files = [f for f in root.rglob("*") if f.is_file() and f.stat().st_size > 5_000_000]
    if large_files:
        smells.append("Large binary files found; consider Git LFS or external storage.")
    return smells


def detect_security_risks(root: Path) -> List[str]:
    risks: List[str] = []
    dotenv_files = list(root.rglob(".env")) + list(root.rglob(".env.example"))
    if dotenv_files:
        risks.append("Environment files present — verify secrets are scrubbed.")
    if list(root.rglob("Dockerfile")):
        risks.append("Dockerfile detected — ensure base images are patched/non-root.")
    if list(root.rglob("requirements.txt")):
        risks.append("Python dependencies detected — run `pip-audit` or `safety` regularly.")
    if list(root.rglob("package.json")):
        risks.append("Node dependencies detected — run `npm audit` / `yarn audit`.")
    return risks
