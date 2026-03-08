#!/bin/bash
echo "=== RastamanOS Bridge Server Setup ==="
echo "Installing dependencies..."
npm install
echo ""
echo "Starting bridge server..."
node server.js
