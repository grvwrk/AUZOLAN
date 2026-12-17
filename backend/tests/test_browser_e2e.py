from __future__ import annotations

import os
import socket
import threading
import time

import uvicorn
from playwright.sync_api import sync_playwright

from app.main import app, coordinator


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def test_real_edge_browser_worker_and_organizer_e2e() -> None:
    port = _free_port()
    os.environ["AUZOLAN_PORT"] = str(port)
    config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning")
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()

    try:
        # Wait for server startup
        deadline = time.time() + 10.0
        while not server.started and time.time() < deadline:
            time.sleep(0.05)
        assert server.started

        pin = coordinator.organizer_pin
        org_url = f"http://127.0.0.1:{port}/?pin={pin}" if pin else f"http://127.0.0.1:{port}/"
        worker_url = f"http://127.0.0.1:{port}/worker/"

        with sync_playwright() as p:
            browser = p.chromium.launch(channel="msedge", headless=True)
            try:
                org_page = browser.new_page()
                org_errors: list[str] = []
                org_page.on("pageerror", lambda exc: org_errors.append(str(exc)))
                org_page.goto(org_url, wait_until="networkidle")
                org_page.wait_for_selector("#ws-pill:has-text('WS: live')", timeout=5000)

                # Reset cluster cleanly from Organizer Console UI
                org_page.click("#reset-cluster-btn")
                org_page.wait_for_timeout(200)

                # Load built-in 120-item dataset in Organizer UI
                org_page.click("#load-dataset-btn")
                org_page.wait_for_function(
                    "() => document.getElementById('job-items').value.includes('sent_001')",
                    timeout=5000,
                )

                # Open real /worker/ page in second browser tab -> runs inference.worker.js probe & registers via WS
                wrk_page = browser.new_page()
                wrk_errors: list[str] = []
                wrk_page.on("pageerror", lambda exc: wrk_errors.append(str(exc)))
                wrk_page.goto(worker_url, wait_until="networkidle")
                wrk_page.wait_for_selector("#ws-state:has-text('WS: connected')", timeout=10000)
                wrk_page.wait_for_function(
                    "() => /WEBGPU|WASM/.test(document.getElementById('backend-label').textContent)",
                    timeout=10000,
                )

                # Organizer Console reflects the real browser worker node live
                org_page.wait_for_selector("#workers-tbody tr td", timeout=5000)
                assert "Node-01" in org_page.inner_text("#workers-tbody")
                assert not org_errors
                assert not wrk_errors
            finally:
                browser.close()
    finally:
        server.should_exit = True
        thread.join(timeout=5.0)
