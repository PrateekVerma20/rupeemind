# 🧠 RupeeMind — Your Personal Financial Brain

> An AI-powered expense intelligence agent for Indians. Reads your Gmail, parses bank SMS, categorizes spending, and gives you a personal CFO in your pocket.

![RupeeMind Banner](docs/architecture/banner.png)

[![MIT License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688)](https://fastapi.tiangolo.com)
[![Claude API](https://img.shields.io/badge/Claude-Sonnet%204-7c6af7)](https://anthropic.com)
[![Deployed on Vercel](https://img.shields.io/badge/Deployed-Vercel-black)](https://vercel.com)

---

## ✨ What is RupeeMind?

Most Indians track expenses in Excel sheets — or not at all. RupeeMind fixes that by:

- **Auto-importing** transactions from Gmail bank alerts & UPI notifications
- **AI-categorizing** every expense using Claude (food, transport, subscriptions, etc.)
- **Surfacing insights** like "You're on track to overspend dining by ₹4,000 this month"
- **Letting you chat** with your finances — ask "Can I afford a trip?" and get a real answer
- **Detecting subscriptions** you forgot about and calculating true cost

Built as a **portfolio project** demonstrating end-to-end product thinking: user research → PRD → architecture → build → deploy.

---

## 🖥️ Demo

**Live:** [rupeemind.vercel.app](https://rupeemind.vercel.app) _(coming Sunday)_

**Features working in MVP:**
| Feature | Status |
|---------|--------|
| Dashboard with spend overview | ✅ Live |
| Manual expense entry | ✅ Live |
| AI SMS/email parser | ✅ Live |
| AI chat (ask anything) | ✅ Live |
| Category breakdown + trends | ✅ Live |
| Gmail OAuth integration | 🔧 In Progress |
| Predictive spend alerts | 📅 v2 |
| Subscription audit | 📅 v2 |
| WhatsApp forward parsing | 📅 v2 |

---

## 🏗️ Architecture

```
rupeemind/
├── frontend/          # Next.js 14 app (TypeScript)
│   └── src/
│       ├── app/       # App router pages
│       ├── components/ # Reusable UI components
│       ├── hooks/     # Custom React hooks
│       ├── lib/       # API clients, utils
│       └── types/     # TypeScript interfaces
│
├── backend/           # FastAPI Python service
│   └── src/
│       ├── agents/    # Claude AI agents
│       ├── routes/    # API endpoints
│       ├── services/  # Gmail, parsing, storage
│       └── utils/     # Helpers
│
├── docs/
│   ├── prd/           # Product Requirements Document
│   └── architecture/  # System design diagrams
│
└── scripts/           # Setup & deployment scripts
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Anthropic API key
- Google Cloud project (for Gmail OAuth)

### 1. Clone & Install

```bash
git clone https://github.com/yourusername/rupeemind.git
cd rupeemind

# Frontend
cd frontend && npm install

# Backend
cd ../backend && pip install -r requirements.txt
```

### 2. Environment Variables

```bash
# frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id

# backend/.env
ANTHROPIC_API_KEY=your_anthropic_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
DATABASE_URL=sqlite:///./rupeemind.db
SECRET_KEY=your_jwt_secret
```

### 3. Run Locally

```bash
# Terminal 1 - Backend
cd backend && uvicorn src.main:app --reload --port 8000

# Terminal 2 - Frontend
cd frontend && npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔌 Gmail Integration Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project → Enable Gmail API
3. Create OAuth 2.0 credentials
4. Add authorized redirect: `http://localhost:3000/auth/callback`
5. Copy Client ID + Secret to `.env`

See [docs/architecture/gmail-setup.md](docs/architecture/gmail-setup.md) for detailed walkthrough.

---

## 🧠 How the AI Works

RupeeMind uses **Claude Sonnet** as its brain in three ways:

### 1. Transaction Parser Agent
Takes raw bank SMS/email text → returns structured JSON:
```
"INR 450 debited via UPI for Swiggy"
→ { desc: "Swiggy", amount: 450, cat: "food", method: "UPI" }
```

### 2. Insight Generator
Analyzes monthly spend data → returns personalized financial insights calibrated to Indian spending patterns.

### 3. Chat Agent
Maintains conversation history + financial context → answers questions like a smart, financially-literate friend.

---

## 📋 Product Requirements Document

Full PRD available at [docs/prd/PRD.md](docs/prd/PRD.md)

Covers: Problem Statement · User Personas · User Stories · Feature Specs · Success Metrics · Technical Constraints · Roadmap

---

## 🗺️ Roadmap

### v0.1 — MVP (This Weekend)
- [x] Dashboard UI
- [x] Manual entry
- [x] AI SMS parser
- [x] AI chat
- [ ] Gmail OAuth
- [ ] Vercel deployment

### v0.2 — Smart Alerts (Week 2-3)
- [ ] Predictive overspend alerts
- [ ] Subscription detection & audit
- [ ] Monthly email digest
- [ ] Budget setting

### v0.3 — Deep Integrations (Month 2)
- [ ] WhatsApp forward parsing
- [ ] Zerodha/Groww investment sync
- [ ] Tax-ready expense export
- [ ] CRED statement parsing (PDF)

### v1.0 — Product Launch
- [ ] User accounts (Supabase Auth)
- [ ] Mobile PWA
- [ ] UPI app deep linking
- [ ] Peer benchmarking (anonymized)

---

## 🛠️ Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python 3.11 |
| AI | Anthropic Claude Sonnet 4 |
| Auth | Google OAuth 2.0 |
| Database | SQLite (dev) → PostgreSQL (prod) |
| Deployment | Vercel (frontend) + Railway (backend) |
| Email | Gmail API v1 |

---

## 🤝 Contributing

PRs welcome! Check [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## 📄 License

MIT — see [LICENSE](LICENSE)

---

## 👤 Author

**Prateek Verma**
- Ex-SDE @ Freecharge (Axis Bank)
- PGDM @ MDI Gurgaon
- [LinkedIn](https://linkedin.com/in/prateekverma) · [GitHub](https://github.com/prateekverma)

> Built as part of a PM portfolio — demonstrating product thinking, system design, and shipping velocity.
