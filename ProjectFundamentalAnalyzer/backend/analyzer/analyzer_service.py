from __future__ import annotations

import zipfile
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Dict, List

from . import detectors
from .summarizer import summarize_readme, synthesize_summary


@dataclass
class AnalysisResult:
    structure: List[str]
    languages: Dict[str, int]
    frameworks: List[str]
    architecture: List[str]
    important_files: List[str]
    readme_summary: str
    project_summary: str
    code_smells: List[str]
    security_risks: List[str]


class ProjectAnalyzer:
    def analyze_zip(self, zip_path: Path) -> AnalysisResult:
        if not zip_path.exists():
            raise FileNotFoundError("Archive not found.")
        with TemporaryDirectory(prefix="pfan_") as temp_dir:
            temp_root = Path(temp_dir)
            self._extract(zip_path, temp_root)
            project_root = self._select_project_root(temp_root)
            return self._analyze_path(project_root)

    def _extract(self, zip_path: Path, target: Path) -> None:
        with zipfile.ZipFile(zip_path) as zf:
            zf.extractall(target)

    def _select_project_root(self, root: Path) -> Path:
        children = [p for p in root.iterdir() if p.is_dir()]
        if len(children) == 1:
            return children[0]
        return root

    def _analyze_path(self, root: Path) -> AnalysisResult:
        structure = self._build_structure(root)
        languages = detectors.detect_languages(root)
        frameworks = detectors.inspect_manifests(root)
        architecture = detectors.detect_architecture(root)
        important_files = detectors.find_important_files(root)
        readme_summary = summarize_readme(root)
        project_summary = synthesize_summary(languages, frameworks, architecture, important_files)
        code_smells = detectors.detect_code_smells(root)
        security_risks = detectors.detect_security_risks(root)

        return AnalysisResult(
            structure=structure,
            languages=languages,
            frameworks=frameworks,
            architecture=architecture,
            important_files=important_files,
            readme_summary=readme_summary,
            project_summary=project_summary,
            code_smells=code_smells,
            security_risks=security_risks,
        )

    def _build_structure(self, root: Path) -> List[str]:
        tree: List[str] = []
        for path in sorted(root.rglob("*")):
            rel = path.relative_to(root)
            depth = len(rel.parts) - 1
            prefix = "│   " * depth + ("├── " if path.is_file() else "└── ")
            tree.append(f"{prefix}{rel.name}{'/' if path.is_dir() else ''}")
        if not tree:
            tree.append("(empty archive)")
        return tree
