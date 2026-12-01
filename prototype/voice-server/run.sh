#!/usr/bin/env bash
# Starts the VaaniCare open-source voice server on http://127.0.0.1:8001
# First run downloads the models (several GB) and can take a while.
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -d .venv ]; then
  python3 -m venv .venv
  ./.venv/bin/pip install --upgrade pip
  ./.venv/bin/pip install -r requirements.txt
fi
exec env PORT="${PORT:-8001}" ./.venv/bin/python server.py
