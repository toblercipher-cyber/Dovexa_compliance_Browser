"""Root entrypoint so `uvicorn main:app` works from the project directory.

The application itself lives in Frontend_Backend_pipeline/Fastapi_connection.py.
This module only re-exports it, so there is one implementation and two ways to
launch it:

    uvicorn main:app --port 8000
    uvicorn Frontend_Backend_pipeline.Fastapi_connection:app --port 8000

Run from the project root (C:/Users/Admin/Desktop/Devoxi_compliance_app) so the
`Backend` and `Frontend_Backend_pipeline` packages resolve.

Set WEBHOOK_SECRET before exposing the server through a public tunnel:

    WEBHOOK_SECRET=<random> uvicorn main:app --port 8000
"""

import os
import sys

# Make the project root importable even when uvicorn is started elsewhere.
ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from Frontend_Backend_pipeline.Fastapi_connection import app  # noqa: E402,F401

__all__ = ["app"]
