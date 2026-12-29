"""SharePlate Flask frontend server.

Serves the single self-contained HTML template for SharePlate and, during local
development, proxies /api/* requests to the stateless Node.js backend so the
browser always uses same-origin /api/* URLs. On Vercel Services, vercel.json
routes /api/* directly to the Node.js service.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request

from flask import Flask, Response, render_template, request

app = Flask(__name__)

NODE_API_BASE_URL = os.environ.get("NODE_API_BASE_URL", "http://127.0.0.1:3001").rstrip("/")
PROXY_TIMEOUT_SECONDS = 10


@app.route("/", methods=["GET"])
def index():
    """Render the single self-contained SharePlate web application."""
    return render_template("index.html")


@app.route("/health", methods=["GET"])
def health():
    """Simple health endpoint for the Flask frontend service."""
    return {"status": "ok", "service": "shareplate-frontend"}


@app.route("/api/<path:subpath>", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
def proxy_api(subpath: str) -> Response:
    """Forward /api/* requests to the Node.js backend during local development."""
    query = request.query_string.decode("utf-8")
    target_url = f"{NODE_API_BASE_URL}/api/{subpath}"
    if query:
        target_url = f"{target_url}?{query}"

    body = request.get_data() if request.method in ("POST", "PUT", "PATCH", "DELETE") else None
    headers = {}
    content_type = request.headers.get("Content-Type")
    if content_type:
        headers["Content-Type"] = content_type

    outbound = urllib.request.Request(
        target_url,
        data=body,
        headers=headers,
        method=request.method,
    )

    try:
        with urllib.request.urlopen(outbound, timeout=PROXY_TIMEOUT_SECONDS) as resp:
            response_body = resp.read()
            response_headers = {
                "Content-Type": resp.headers.get("Content-Type", "application/json; charset=utf-8"),
                "Cache-Control": "no-store",
            }
            return Response(response_body, status=resp.status, headers=response_headers)
    except urllib.error.HTTPError as err:
        error_body = err.read()
        response_headers = {
            "Content-Type": err.headers.get("Content-Type", "application/json; charset=utf-8"),
            "Cache-Control": "no-store",
        }
        return Response(error_body, status=err.code, headers=response_headers)
    except urllib.error.URLError:
        payload = json.dumps(
            {
                "error": (
                    "Unable to reach the Node.js API backend. "
                    "Start it locally with `node backend/server.js` (default port 3001)."
                )
            }
        )
        return Response(payload, status=502, mimetype="application/json")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    host = os.environ.get("HOST", "127.0.0.1")
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host=host, port=port, debug=debug)
