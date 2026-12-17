from __future__ import annotations

import os
import tempfile
from pathlib import Path

_TEST_DB = Path(tempfile.gettempdir()) / f"auzolan_test_{os.getpid()}.db"
os.environ.setdefault("AUZOLAN_DB_PATH", str(_TEST_DB))
