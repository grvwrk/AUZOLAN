# Auzolan Coordinator & Browser Worker

Real Python FastAPI coordinator + Transformers.js v3 browser worker system.

## Build Worker UI (required once after clone or worker edits)
```powershell
cd C:\Auzolan\worker
npm install
npm run build
```

## Run Coordinator
```powershell
cd C:\Auzolan\backend
.\.venv\Scripts\python.exe run.py --port 8000
```
- **Mobile WebGPU over LAN:** Pass `--auto-https` to generate a self-signed LAN TLS cert with SubjectAltName for your local IP so phones expose `navigator.gpu` instead of falling back to WASM.
- **Organizer PIN:** Auto-generated on startup and printed in the terminal (`?pin=...`). Pass `--pin none` to disable auth on trusted networks.

## Workflow
1. Open the printed **Organizer URL** (includes `?pin=...`).
2. Scan the QR code on phones/laptops (or open `/worker`) to join the cluster.
3. Select a cached local model, mirror a Hugging Face ONNX variant (`q8`/`q4`) to the LAN host, or enter an HF model ID and click **Push Model to Cluster**.
4. Load a built-in dataset (`sentiment-120` / `support-tickets-120`) or paste/upload items, then run a **Batch Job**, **Open Stream Job**, or **1-vs-N Benchmark**, and inspect/export CSV or JSON results.

## Run Tests
```powershell
cd C:\Auzolan\backend
.\.venv\Scripts\python.exe -m pytest -v
```
