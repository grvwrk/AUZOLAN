from __future__ import annotations

import sys
from pathlib import Path


def main() -> None:
    backend_dir = Path(__file__).resolve().parent.parent.parent / "backend"
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))
    from run import main as run_coordinator

    run_coordinator()
