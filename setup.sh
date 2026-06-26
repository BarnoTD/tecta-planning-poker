#!/usr/bin/env bash
set -euo pipefail

echo "=== Point Balatro — Setup ==="
echo ""

echo "[1/2] Installing dependencies..."
npm install

echo ""
echo "[2/2] Starting dev server..."
npm run dev
