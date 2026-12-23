# PROTECTED_FILES_VERIFICATION

Performed 2026-12-19 at the end of Phase 02B, on the working copy extracted from `AUZOLAN-Phase02.zip`.

| Check | Method | Result |
|---|---|---|
| All protected files match the Phase 02A baseline | `sha256sum -c frontend/docs/PROTECTED_BASELINE.sha256` (71 entries: backend/, worker/, src/auzolan/, Auzolan-Phase-01/ incl. the Visual Lab, pyproject.toml, uv.lock, root files, backend and worker dependency manifests) | **71 OK, 0 failed, 0 missing** |
| No new, renamed or deleted files outside `frontend/` | Sorted file list of everything outside `frontend/` compared with the baseline's file list | **Identical set (71 = 71)** |
| Phase 01 Visual Lab unchanged | Included in the hash check (`Auzolan-Phase-01/preview/**`, `docs/**`, `tools/**`); the lab was only ever opened from disk by the browser for read-only screenshots | Unchanged |
| Backend and worker source unchanged | In the hash check | Unchanged |
| Backend/worker dependency manifests unchanged | `backend/requirements.txt`, `worker/package.json`, `worker/package-lock.json`, `pyproject.toml`, `uv.lock` in the hash check | Unchanged |
| No dependency install artefacts created outside `frontend/` | Searched for `node_modules`, `dist` outside `frontend/` | None found (no installs were possible); the single `__pycache__` file (`Auzolan-Phase-01/tools/__pycache__/cr.cpython-313.pyc`) is **part of the baseline** and its hash is unchanged |
| All new implementation files inside `frontend/` | File-set comparison above; build output and test bundles were written to scratch directories outside the repo | Yes |
| Git status | The supplied folder is not a Git repository (`fatal: not a git repository`) | **Not available**; no commit, push or merge was performed |
| Phase 02A documents preserved | The ten 02A files are still in `frontend/docs/` | Preserved |

## Limitations (stated, not glossed)
* The baseline hashes were computed in this workspace right after extraction in Phase 02A. The original ZIP is no longer available in this session, so the files were **not re-hashed against the archive itself**; the check proves "unchanged since the 02A baseline", which is the same working copy.
* Hashes verify content only, not timestamps or permissions.
* The `PROTECTED_BASELINE.sha256` file itself is inside `frontend/` and could not detect its own alteration; its SHA-256 prefix at verification time was `3c41b3fb7db36269`.
* No Git history was available for an independent diff.

## Phase 02C verification
Baseline: the merged archive `AUZOLAN-Phase02C-Input.zip` (commit d3061d1, PR #3). The folder is not a git repository, so verification uses SHA-256, not `git status`.

| Step | Result |
|---|---|
| Hashes of the 71 files outside `frontend/` taken from the input archive before any change | recorded |
| Same 71 hashes compared with `docs/PROTECTED_BASELINE.sha256` (02A baseline) | identical |
| Re-check after implementation (before packaging): `sha256sum -c` | 71 OK, 0 failed |
| File set outside `frontend/` vs the archive listing | identical; nothing added, removed or renamed |
| Protected areas (`backend/`, `worker/`, `src/auzolan/`, `Auzolan-Phase-01/`, root `pyproject.toml`, `uv.lock`, `README.md`, `.gitignore`, `.python-version`) | unchanged |

Backend source was only read. No commits, pushes or merges were made. Only `frontend/` was changed; the delivered zip contains only `frontend/`. Final re-check result at packaging time is stated in the delivery summary.
