# PROTECTED_FILES_POLICY

## Protected (read-only reference)
`backend/`, `worker/`, `src/auzolan/`, `Auzolan-Phase-01/`, `pyproject.toml`, `uv.lock`, `README.md`, `.gitignore`, `.python-version`, and any other pre-existing root file. Also: no regeneration, formatting, renaming, deletion, lockfile updates, dependency installs or build outputs inside them (`worker/dist`, `worker/public/ort`, `backend/auzolan_state.db`, `backend/.certs` are build/runtime artefacts and also not created by the frontend work).

## Writable
Only `frontend/` (new, root-level). All config the frontend needs (`package.json`, `tsconfig`, `vite.config`, ESLint, Tailwind, Vitest, `.env.example`) lives in it.

## Rules
1. No commit, push, merge or branch operations are performed by the assistant. Nothing in this phase initialises git.
2. If integration needs a protected-file change, the assistant writes a proposal (problem, options, recommended option, risks) in `OPEN_QUESTIONS.md` and **stops**. Implementation requires explicit approval, per change.
3. The frontend never imports source from protected paths. Phase 01 assets are **copied** into `frontend/src/design/` with a header naming the source file and SHA-256.
4. Tests and scripts must not start the backend in a way that writes into `backend/` (set `AUZOLAN_DB_PATH` to a temp file; avoid `__pycache__` with `PYTHONDONTWRITEBYTECODE=1`). The backend owner's tests are not run by the frontend tooling.
5. Never run package managers from the repository root or from `worker/`.

## Verification
A SHA-256 baseline of every pre-existing file at the supplied snapshot is in `PROTECTED_BASELINE.sha256` (this directory). Check before and after each phase.

PowerShell, from the repository root (compares to the baseline and lists differences or missing/extra files outside `frontend/`):
```powershell
$base = Get-Content .\frontend\docs\PROTECTED_BASELINE.sha256 | ForEach-Object {
  $h,$p = $_ -split '\s+\*?',2; [pscustomobject]@{Hash=$h.ToUpper(); Path=$p.Trim()} }
$bad = foreach ($b in $base) {
  $f = Join-Path (Get-Location) $b.Path
  if (-not (Test-Path $f)) { "MISSING  $($b.Path)" }
  elseif ((Get-FileHash $f -Algorithm SHA256).Hash -ne $b.Hash) { "CHANGED  $($b.Path)" } }
if ($bad) { $bad } else { "Protected files match baseline." }
```
Portable shell equivalent: `sha256sum -c frontend/docs/PROTECTED_BASELINE.sha256` from the root. Line endings: the baseline was computed on the archive's bytes; a Windows checkout with CRLF conversion will show false "CHANGED" results for text files. If that happens, regenerate the baseline from a clean checkout *before* any frontend work and compare against that.

Also verify nothing new appeared outside `frontend/` (`git status --short` shows only `?? frontend/`, once the owner chooses to use git).

## Result of the 02A verification
Recorded in PHASE_02A_ASSESSMENT.md §8 (hash comparison run at the end of this phase).
