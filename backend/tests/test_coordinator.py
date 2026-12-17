from __future__ import annotations

import time
from datetime import timedelta

from fastapi.testclient import TestClient

from app.main import app, coordinator
from app.models import utc_now


def _reset_cluster_sync(client: TestClient, timeout_s: float = 10.0) -> None:
    res = client.post(
        "/api/cluster",
        json={
            "name": "Test Swarm",
            "heartbeat_interval_ms": 500,
            "heartbeat_timeout_s": timeout_s,
            "target_chunk_duration_s": 5.0,
        },
    )
    assert res.status_code == 200


def test_cluster_model_then_batch_and_accuracy() -> None:
    with TestClient(app) as client:
        _reset_cluster_sync(client)

        with client.websocket_connect("/ws/worker") as ws1, client.websocket_connect("/ws/worker") as ws2:
            ws1.send_json({
                "type": "register",
                "workerId": "wrk_alpha",
                "capabilities": {"backend": "webgpu", "deviceLabel": "Laptop"},
            })
            assert ws1.receive_json()["type"] == "registered"

            ws2.send_json({
                "type": "register",
                "workerId": "wrk_beta",
                "capabilities": {"backend": "wasm", "deviceLabel": "Phone"},
            })
            assert ws2.receive_json()["type"] == "registered"

            # Organizer assigns model AFTER cluster nodes joined
            res = client.post(
                "/api/cluster/model",
                json={
                    "model_id": "Xenova/distilbert-base-uncased-finetuned-sst-2-english",
                    "source": "hf",
                    "task": "text-classification",
                    "dtype": "q8",
                },
            )
            assert res.status_code == 200

            assert ws1.receive_json()["type"] == "load_model"
            assert ws2.receive_json()["type"] == "load_model"

            # Workers finish loading model
            ws1.send_json({"type": "model_progress", "modelId": "Xenova/distilbert-base-uncased-finetuned-sst-2-english", "status": "ready", "pct": 100})
            assert ws1.receive_json()["type"] == "no_work"
            ws2.send_json({"type": "model_progress", "modelId": "Xenova/distilbert-base-uncased-finetuned-sst-2-english", "status": "ready", "pct": 100})
            assert ws2.receive_json()["type"] == "no_work"

            # Provide labelled batch data AFTER model connected
            job_res = client.post(
                "/api/jobs",
                json={
                    "name": "Batch Sentiment",
                    "mode": "batch",
                    "min_chunk_size": 2,
                    "max_chunk_size": 4,
                    "items": [
                        {"id": "i1", "text": "great product", "label": "POSITIVE"},
                        {"id": "i2", "text": "broken screen", "label": "NEGATIVE"},
                        {"id": "i3", "text": "love it", "label": "POSITIVE"},
                        {"id": "i4", "text": "terrible lag", "label": "NEGATIVE"},
                    ],
                },
            )
            assert job_res.status_code == 200
            job_id = job_res.json()["job_id"]

            # Drain assigned chunks across workers
            for ws in (ws1, ws2):
                msg = ws.receive_json()
                if msg["type"] == "assign_chunk":
                    preds = [
                        {
                            "itemId": it["id"],
                            "label": "POSITIVE" if "great" in it["text"] or "love" in it["text"] else "NEGATIVE",
                            "confidence": 0.99,
                            "latencyMs": 12.0,
                        }
                        for it in msg["items"]
                    ]
                    ws.send_json({
                        "type": "chunk_result",
                        "jobId": msg["jobId"],
                        "chunkId": msg["chunkId"],
                        "attemptId": msg["attemptId"],
                        "predictions": preds,
                        "durationMs": 40.0,
                    })
                    ack = ws.receive_json()
                    assert ack["type"] == "ack_result"
                    assert ack["accepted"] is True

            final_job = client.get(f"/api/jobs/{job_id}").json()
            assert final_job["status"] == "completed"
            assert final_job["completed_items"] == 4
            assert final_job["accuracy"] == 1.0


def test_streaming_job_append_and_close() -> None:
    with TestClient(app) as client:
        _reset_cluster_sync(client)
        client.post(
            "/api/cluster/model",
            json={"model_id": "test-model", "source": "hf", "task": "text-classification"},
        )

        with client.websocket_connect("/ws/worker") as ws:
            ws.send_json({"type": "register", "workerId": "wrk_stream", "capabilities": {"backend": "wasm"}})
            assert ws.receive_json()["type"] == "registered"
            assert ws.receive_json()["type"] == "load_model"
            ws.send_json({"type": "model_progress", "modelId": "test-model", "status": "ready", "pct": 100})
            assert ws.receive_json()["type"] == "no_work"

            # Create streaming job with 1 initial item
            job = client.post(
                "/api/jobs",
                json={"name": "Live Stream", "mode": "stream", "items": [{"id": "s1", "text": "hello", "label": "POS"}]},
            ).json()
            job_id = job["job_id"]
            assert job["status"] == "streaming"

            msg1 = ws.receive_json()
            assert msg1["type"] == "assign_chunk"
            ws.send_json({
                "type": "chunk_result",
                "jobId": job_id,
                "chunkId": msg1["chunkId"],
                "attemptId": msg1["attemptId"],
                "predictions": [{"itemId": "s1", "label": "POS"}],
                "durationMs": 15.0,
            })
            assert ws.receive_json()["accepted"] is True
            assert ws.receive_json()["type"] == "no_work"

            # Job must remain streaming (not completed) until closed
            mid = client.get(f"/api/jobs/{job_id}").json()
            assert mid["status"] == "streaming"
            assert mid["completed_items"] == 1

            # Append 1 more live item
            client.post(f"/api/jobs/{job_id}/items", json={"items": [{"id": "s2", "text": "world", "label": "POS"}]})
            msg2 = ws.receive_json()
            assert msg2["type"] == "assign_chunk"
            assert msg2["items"][0]["id"] == "s2"
            ws.send_json({
                "type": "chunk_result",
                "jobId": job_id,
                "chunkId": msg2["chunkId"],
                "attemptId": msg2["attemptId"],
                "predictions": [{"itemId": "s2", "label": "POS"}],
                "durationMs": 15.0,
            })
            assert ws.receive_json()["accepted"] is True
            assert ws.receive_json()["type"] == "no_work"

            # Close stream -> transitions to completed
            closed = client.post(f"/api/jobs/{job_id}/close").json()
            assert closed["status"] == "completed"
            assert closed["completed_items"] == 2


def test_timeout_requeue_stale_attempt_and_reconnect_identity() -> None:
    with TestClient(app) as client:
        _reset_cluster_sync(client, timeout_s=3.0)
        client.post(
            "/api/cluster/model",
            json={"model_id": "test-model", "source": "hf", "task": "text-classification"},
        )

        with client.websocket_connect("/ws/worker") as ws1, client.websocket_connect("/ws/worker") as ws2:
            ws1.send_json({"type": "register", "workerId": "wrk_flaky", "capabilities": {"backend": "wasm"}})
            ws1.receive_json()
            ws1.receive_json()
            ws1.send_json({"type": "model_progress", "modelId": "test-model", "status": "ready", "pct": 100})
            ws1.receive_json()

            ws2.send_json({"type": "register", "workerId": "wrk_steady", "capabilities": {"backend": "webgpu"}})
            ws2.receive_json()
            ws2.receive_json()
            ws2.send_json({"type": "model_progress", "modelId": "test-model", "status": "ready", "pct": 100})
            ws2.receive_json()

            job = client.post(
                "/api/jobs",
                json={"name": "Fault Recovery", "mode": "batch", "items": [{"id": "x1", "text": "retry me", "label": "OK"}]},
            ).json()
            job_id = job["job_id"]

            # ws1 receives the single chunk; ws2 receives no_work
            assign1 = ws1.receive_json()
            assert assign1["type"] == "assign_chunk"
            assert ws2.receive_json()["type"] == "no_work"
            stale_attempt = assign1["attemptId"]

            # Simulate heartbeat expiration on ws1's attempt and let the real reaper_loop recover it
            coordinator.attempts[stale_attempt].last_heartbeat_at = utc_now() - timedelta(seconds=10)
            time.sleep(1.25)

            # ws2 gets the requeued chunk with a new attemptId
            assign2 = ws2.receive_json()
            assert assign2["type"] == "assign_chunk"
            assert assign2["chunkId"] == assign1["chunkId"]
            assert assign2["attemptId"] != stale_attempt
            assert assign2["retryCount"] == 1

            ws2.send_json({
                "type": "chunk_result",
                "jobId": job_id,
                "chunkId": assign2["chunkId"],
                "attemptId": assign2["attemptId"],
                "predictions": [{"itemId": "x1", "label": "OK"}],
                "durationMs": 20.0,
            })
            assert ws2.receive_json()["accepted"] is True

            # Late stale submission from ws1 MUST be rejected
            ws1.send_json({
                "type": "chunk_result",
                "jobId": job_id,
                "chunkId": assign1["chunkId"],
                "attemptId": stale_attempt,
                "predictions": [{"itemId": "x1", "label": "WRONG"}],
                "durationMs": 999.0,
            })
            stale_ack = ws1.receive_json()
            assert stale_ack["type"] == "ack_result"
            assert stale_ack["accepted"] is False
            assert stale_ack["reason"] == "stale_attempt"

            results = client.get(f"/api/jobs/{job_id}/results").json()
            assert results["job"]["requeued_chunks"] == 1
            assert results["job"]["accuracy"] == 1.0
            assert results["results"][0]["predicted_label"] == "OK"

        # Reconnect with same workerId -> preserves identity & increments reconnect_count
        with client.websocket_connect("/ws/worker") as ws2_again:
            ws2_again.send_json({
                "type": "register",
                "workerId": "wrk_steady",
                "modelLoadedId": "test-model",
                "capabilities": {"backend": "webgpu"},
            })
            reg = ws2_again.receive_json()
            assert reg["workerId"] == "wrk_steady"
            snap = client.get("/api/cluster").json()
            steady = next(w for w in snap["workers"] if w["worker_id"] == "wrk_steady")
            assert steady["reconnect_count"] == 1
            assert steady["items_completed"] == 1


def test_lan_model_upload_and_serving() -> None:
    import shutil
    from app.lan_models import MODELS_DIR

    try:
        with TestClient(app) as client:
            up = client.post(
                "/api/models/upload",
                data={"slug": "demo-tiny-model"},
                files=[("files", ("config.json", b'{"model_type":"bert"}', "application/json"))],
            )
            assert up.status_code == 200
            assert up.json()["lan_path"] == "/models/demo-tiny-model/"

            models = client.get("/api/models").json()["local_models"]
            assert any(m["slug"] == "demo-tiny-model" for m in models)

            served = client.get("/models/demo-tiny-model/config.json")
            assert served.status_code == 200
            assert served.headers.get("access-control-allow-origin") == "*"
            assert served.json()["model_type"] == "bert"
    finally:
        shutil.rmtree(MODELS_DIR / "demo-tiny-model", ignore_errors=True)


def test_ws_ingest_and_benchmark_1_vs_n() -> None:
    import threading

    with TestClient(app) as client:
        _reset_cluster_sync(client)
        client.post(
            "/api/cluster/model",
            json={"model_id": "test-model", "source": "hf", "task": "text-classification"},
        )

        # Streaming via /ws/ingest/{job_id}
        stream_job = client.post("/api/jobs", json={"name": "WS Stream", "mode": "stream", "items": []}).json()
        sjid = stream_job["job_id"]
        with client.websocket_connect(f"/ws/ingest/{sjid}") as ingest_ws:
            ingest_ws.send_json({"text": "live packet 1", "label": "OK"})
            ack = ingest_ws.receive_json()
            assert ack["type"] == "ack"
            assert ack["added"] == 1
            assert ack["job"]["total_items"] == 1

        # Benchmark 1-worker vs 2-workers using two background worker threads
        stop_flag = threading.Event()

        def run_mock_worker(wid: str) -> None:
            with client.websocket_connect("/ws/worker") as ws:
                ws.send_json({"type": "register", "workerId": wid, "capabilities": {"backend": "webgpu"}})
                ws.receive_json()  # registered
                ws.receive_json()  # load_model
                ws.send_json({"type": "model_progress", "modelId": "test-model", "status": "ready", "pct": 100})
                while not stop_flag.is_set():
                    try:
                        msg = ws.receive_json()
                    except Exception:
                        break
                    if msg["type"] == "assign_chunk":
                        time.sleep(0.05)
                        ws.send_json({
                            "type": "chunk_result",
                            "jobId": msg["jobId"],
                            "chunkId": msg["chunkId"],
                            "attemptId": msg["attemptId"],
                            "predictions": [{"itemId": it["id"], "label": "OK"} for it in msg["items"]],
                            "durationMs": 50.0,
                        })
                    elif msg["type"] == "no_work":
                        if stop_flag.is_set():
                            break
                        time.sleep(0.05)
                        ws.send_json({"type": "request_work"})

        t1 = threading.Thread(target=run_mock_worker, args=("wrk_b1",), daemon=True)
        t2 = threading.Thread(target=run_mock_worker, args=("wrk_b2",), daemon=True)
        t1.start()
        t2.start()

        # Wait until both workers report ready
        deadline = time.time() + 5.0
        while time.time() < deadline:
            snap = client.get("/api/cluster").json()
            if snap["stats"]["ready_workers"] == 2:
                break
            time.sleep(0.05)

        items = [{"id": f"bm_{i}", "text": f"sample {i}", "label": "OK"} for i in range(8)]
        bmk_res = client.post(
            "/api/benchmarks/run?wait=true",
            json={"name": "1v2 Test", "items": items, "min_chunk_size": 2, "max_chunk_size": 4},
        )
        stop_flag.set()
        t1.join(timeout=2.0)
        t2.join(timeout=2.0)

        assert bmk_res.status_code == 200
        bmk = bmk_res.json()
        assert bmk["status"] == "completed"
        assert bmk["single"]["workers_used"] == 1
        assert bmk["multi"]["workers_used"] >= 1
        assert bmk["single"]["items_completed"] == 8
        assert bmk["multi"]["items_completed"] == 8

