"""
api.py
------
Flask REST API that exposes the data_processor module over HTTP.

Endpoints:
  GET  /health    — Liveness probe; returns service status.
  POST /process   — Accept a CSV/Excel file upload, run the full processing
                    pipeline, and return the summary report as JSON.

Usage:
  python api.py                 # default: http://localhost:8000
  PORT=9000 python api.py       # custom port via env var

Author: Python Automation Layer
"""

import os
import logging
import tempfile
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from data_processor import process_file

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = Flask(__name__)

# Allow cross-origin requests from the Node.js backend (and optionally the
# React dev server during local development).
CORS(
    app,
    origins=[
        os.getenv("NODE_BACKEND_URL", "http://localhost:5000"),
        os.getenv("CLIENT_URL", "http://localhost:5173"),
    ],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
PORT = int(os.getenv("PYTHON_API_PORT", 8000))

# Allowed upload extensions
ALLOWED_EXTENSIONS = {"csv", "xlsx", "xls"}

# Max upload size: 20 MB
app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024


def _allowed_file(filename: str) -> bool:
    """Return True if the filename has an allowed extension."""
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/health", methods=["GET"])
def health():
    """Liveness probe endpoint.

    Returns:
        JSON: ``{ "status": "ok", "service": "python-data-processor" }``
    """
    return jsonify(
        {
            "status": "ok",
            "service": "python-data-processor",
            "version": "1.0.0",
        }
    )


@app.route("/process", methods=["POST"])
def process():
    """Accept a CSV/Excel file, process it, and return a summary report.

    Request:
        multipart/form-data with a ``file`` field containing the CSV/Excel.

    Response (200):
        {
            "success": true,
            "original_name": "sales_data.csv",
            "summary": {
                "total_rows": 500,
                "total_columns": 8,
                "columns": {
                    "revenue": { "min": 10.0, "max": 9800.0, "mean": 342.5, ... },
                    ...
                }
            },
            "cleaned_rows": [ { "revenue": 342.5, ... }, ... ],
            "output_csv": "/abs/path/to/cleaned_sales_data.csv"
        }

    Errors:
        400 — No file provided / bad file type / parse failure
        413 — File exceeds size limit
        500 — Internal processing error
    """
    # ---- Validate request --------------------------------------------------
    if "file" not in request.files:
        logger.warning("Request received without 'file' field")
        return jsonify({"success": False, "error": "No file field in request. Use key 'file'."}), 400

    uploaded_file = request.files["file"]

    if uploaded_file.filename == "":
        return jsonify({"success": False, "error": "No file selected."}), 400

    if not _allowed_file(uploaded_file.filename):
        return jsonify(
            {
                "success": False,
                "error": f"Invalid file type. Allowed types: {', '.join(ALLOWED_EXTENSIONS)}",
            }
        ), 400

    # ---- Save to a temporary file -----------------------------------------
    safe_name = secure_filename(uploaded_file.filename)

    # Use a temp directory so we don't pollute the uploads folder with
    # duplicates — the processor saves its own cleaned copy separately.
    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_path = os.path.join(tmp_dir, safe_name)
        uploaded_file.save(tmp_path)
        logger.info("Saved temp file: %s (%d bytes)", safe_name, os.path.getsize(tmp_path))

        # ---- Run processing pipeline ----------------------------------------
        try:
            result = process_file(tmp_path)
        except FileNotFoundError as exc:
            logger.error("File not found during processing: %s", exc)
            return jsonify({"success": False, "error": str(exc)}), 400
        except ValueError as exc:
            logger.error("Processing value error: %s", exc)
            return jsonify({"success": False, "error": str(exc)}), 400
        except Exception as exc:  # pylint: disable=broad-except
            logger.exception("Unexpected error during processing")
            return jsonify({"success": False, "error": "Internal processing error."}), 500

    # ---- Return result ------------------------------------------------------
    return jsonify(
        {
            "success": True,
            "original_name": result["original_name"],
            "summary": result["summary"],
            "cleaned_rows": result["cleaned_rows"],
            "output_csv": result["output_csv"],
        }
    ), 200


# ---------------------------------------------------------------------------
# Error handlers
# ---------------------------------------------------------------------------

@app.errorhandler(413)
def file_too_large(error):
    """Handle files that exceed MAX_CONTENT_LENGTH."""
    return jsonify({"success": False, "error": "File too large. Maximum size is 20 MB."}), 413


@app.errorhandler(404)
def not_found(error):
    return jsonify({"success": False, "error": "Endpoint not found."}), 404


@app.errorhandler(405)
def method_not_allowed(error):
    return jsonify({"success": False, "error": "Method not allowed."}), 405


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    logger.info("🐍 Starting Python Data Processor API on port %d", PORT)
    logger.info("   POST http://localhost:%d/process", PORT)
    logger.info("   GET  http://localhost:%d/health", PORT)
    app.run(host="0.0.0.0", port=PORT, debug=os.getenv("FLASK_DEBUG", "false").lower() == "true")
