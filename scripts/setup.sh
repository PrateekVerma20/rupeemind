#!/bin/bash
# RupeeMind — First-time setup script
# Run: chmod +x scripts/setup.sh && ./scripts/setup.sh

set -e

echo ""
echo "🧠 RupeeMind Setup"
echo "══════════════════"
echo ""

# Check Node
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found. Install from https://nodejs.org (v18+)"
    exit 1
fi
echo "✅ Node.js: $(node --version)"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 not found. Install from https://python.org (v3.11+)"
    exit 1
fi
echo "✅ Python: $(python3 --version)"

# Setup .env
if [ ! -f .env.local ]; then
    cp .env.example .env.local
    echo "📋 Created .env.local — add your API keys!"
else
    echo "✅ .env.local already exists"
fi

# Frontend deps
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend && npm install
cd ..
echo "✅ Frontend deps installed"

# Backend deps
echo ""
echo "🐍 Setting up Python environment..."
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt --quiet
cd ..
echo "✅ Backend deps installed"

echo ""
echo "══════════════════════════════════════"
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Add your keys to .env.local"
echo "  2. Run: cd frontend && npm run dev"
echo "  3. Run: cd backend && source .venv/bin/activate && uvicorn src.main:app --reload"
echo "  4. Open http://localhost:3000"
echo ""
echo "See README.md for Gmail OAuth setup guide."
echo "══════════════════════════════════════"
