from __future__ import annotations

import argparse
import os

import uvicorn


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the Auzolan Coordinator & LAN Model Host")
    parser.add_argument("--host", default="0.0.0.0", help="Bind address (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8000, help="Port (default: 8000)")
    parser.add_argument("--ssl-certfile", default=None, help="Optional TLS cert for LAN HTTPS (unlocks WebGPU on phones)")
    parser.add_argument("--ssl-keyfile", default=None, help="Optional TLS private key")
    args = parser.parse_args()

    os.environ["AUZOLAN_PORT"] = str(args.port)
    os.environ["AUZOLAN_SCHEME"] = "https" if args.ssl_certfile else "http"

    uvicorn.run(
        "app.main:app",
        host=args.host,
        port=args.port,
        ssl_certfile=args.ssl_certfile,
        ssl_keyfile=args.ssl_keyfile,
        reload=False,
    )


if __name__ == "__main__":
    main()
