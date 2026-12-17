# Auzolan Coordinator & Browser Worker

Real Python FastAPI coordinator + Transformers.js v3 browser worker system.

## Workflow
1. **Start Coordinator**:
   ```powershell
   cd C:\Auzolan\backend
   .\.venv\Scripts\python.exe run.py --port 8000
   ```
   *(Optional LAN HTTPS for mobile WebGPU: pass `--ssl-certfile cert.pem --ssl-keyfile key.pem`.)*
2. **Create Cluster & Join Nodes**:
   Open `http://localhost:8000/` (Organizer Console). Scan the QR code on phones/laptops (or open `/worker`) to join the cluster.
3. **Assign Model**:
   Once nodes are connected, choose a Hugging Face Transformers.js model ID (or click **Mirror HF Model to LAN Host** so phones download from your laptop over LAN) and click **Push Model to Cluster**.
4. **Provide Data (Batch or Streaming)**:
   - **Batch:** Paste/upload JSON/CSV items and click **Run Batch Job**.
   - **Streaming:** Click **Start Open Stream Job**, then push items live via UI, `POST /api/jobs/{job_id}/items`, or `WS /ws/ingest/{job_id}`.
   - **Benchmark:** Click **Run 1-vs-N Benchmark** to compare 1 worker vs all ready workers.

## Rebuild Worker Bundle
```powershell
cd C:\Auzolan\worker
npm run build
```

## Run Tests
```powershell
cd C:\Auzolan\backend
.\.venv\Scripts\python.exe -m pytest -v
```
