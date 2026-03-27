# RupeeMind — System Architecture

## Overview

```
┌─────────────────────────────────────────────────────────┐
│                    USER BROWSER                         │
│                                                         │
│   ┌─────────────────────────────────────────────────┐   │
│   │           Next.js 14 Frontend                   │   │
│   │                                                 │   │
│   │  Dashboard │ Expenses │ Insights │ Add          │   │
│   │                                                 │   │
│   │  Claude API calls (SMS parser + Chat)           │   │
│   │  → Direct from browser via Anthropic SDK        │   │
│   └──────────────────┬──────────────────────────────┘   │
└──────────────────────┼──────────────────────────────────┘
                       │ HTTP / REST
                       ▼
┌─────────────────────────────────────────────────────────┐
│              FastAPI Backend (Railway)                  │
│                                                         │
│  ┌──────────┐  ┌─────────────┐  ┌───────────────────┐  │
│  │  Auth    │  │   Gmail     │  │   AI Agents       │  │
│  │  Service │  │   Service   │  │                   │  │
│  │  OAuth2  │  │   Scanner   │  │  Parser Agent     │  │
│  └────┬─────┘  └──────┬──────┘  │  Insight Agent   │  │
│       │               │         │  Subscription Det.│  │
│  ┌────▼───────────────▼──────┐  └────────┬──────────┘  │
│  │      SQLite / PostgreSQL   │           │              │
│  │      (Transactions, Users) │           │              │
│  └───────────────────────────┘           │              │
└──────────────────────────────────────────┼──────────────┘
                                           │
              ┌───────────────────────┬────┘
              │                       │
              ▼                       ▼
   ┌──────────────────┐    ┌──────────────────────┐
   │   Gmail API      │    │   Anthropic API      │
   │   (Google Cloud) │    │   (Claude Sonnet 4)  │
   └──────────────────┘    └──────────────────────┘
```

## Data Flow: Gmail Import

```
1. User clicks "Connect Gmail"
2. Frontend redirects → Google OAuth consent screen
3. User grants read-only Gmail permission
4. Google redirects back with auth code
5. Backend exchanges code for access token (stored encrypted)
6. Backend calls Gmail API with bank sender filter
7. For each email → Claude parser agent extracts transaction
8. Transactions stored in DB, returned to frontend
9. Dashboard updates with imported data
```

## Data Flow: SMS Paste Parse

```
1. User pastes bank SMS text
2. Frontend calls Anthropic API directly (browser-side)
3. Claude returns structured JSON
4. Form pre-filled for user review
5. User confirms → saved to localStorage (MVP) / API (v2)
```

## Data Flow: AI Chat

```
1. User types message in chat
2. Frontend builds context: last 30 transactions + category totals
3. Calls Anthropic API with system prompt + context + chat history
4. Claude responds with specific, data-grounded answer
5. Response displayed in chat UI
```

## Security Model

- **Gmail tokens:** Encrypted at rest in DB, never exposed to frontend
- **API keys:** Backend only, never in client code
- **Data minimization:** Raw email text never stored (only extracted fields)
- **User control:** One-click data deletion, Gmail revocation

## MVP Simplifications

- LocalStorage instead of API for transactions (no auth needed)
- Anthropic API called directly from browser (MVP only — move to backend for prod)
- SQLite instead of PostgreSQL
- No user accounts (single-user)

## v2 Upgrades

- Supabase for auth + DB
- All AI calls proxied through backend (hide API key)
- Account Aggregator framework for richer data
- Redis for caching insights
- Streaming responses for chat
