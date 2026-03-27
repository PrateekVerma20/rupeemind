# RupeeMind — Product Requirements Document

**Version:** 1.0  
**Author:** Prateek Verma  
**Date:** March 2025  
**Status:** Active — MVP Sprint  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Market Context](#3-market-context)
4. [User Personas](#4-user-personas)
5. [User Research & Insights](#5-user-research--insights)
6. [Product Vision & Goals](#6-product-vision--goals)
7. [Success Metrics (OKRs)](#7-success-metrics-okrs)
8. [User Stories](#8-user-stories)
9. [Feature Specifications](#9-feature-specifications)
10. [Information Architecture](#10-information-architecture)
11. [Technical Architecture](#11-technical-architecture)
12. [Non-Functional Requirements](#12-non-functional-requirements)
13. [Constraints & Risks](#13-constraints--risks)
14. [Release Plan & Roadmap](#14-release-plan--roadmap)
15. [Open Questions](#15-open-questions)

---

## 1. Executive Summary

RupeeMind is an AI-powered personal finance intelligence agent for India's urban professional class. It automatically ingests financial data from Gmail, bank SMS, and manual entry — then uses Claude AI to categorize transactions, surface spending insights, detect subscription leakage, and answer natural language questions about your finances.

**The core bet:** Indians are drowning in financial data scattered across 8+ apps (CRED, PhonePe, GPay, bank apps, credit card portals) but have zero unified intelligence layer. RupeeMind becomes that layer — not another tracker, but a financial brain.

**MVP Target:** Single-user web app, Gmail integration, Claude-powered parsing and chat, deployed on Vercel. Built in one weekend sprint to validate the core loop: ingest → categorize → insight.

---

## 2. Problem Statement

### 2.1 The Core Problem

> **Urban Indians have more financial transactions than ever before — and less visibility into their money than ever before.**

The average Indian professional in 2025:
- Makes 80-120 transactions/month across UPI, credit cards, cash
- Uses 4-6 different payment apps (PhonePe, GPay, Paytm, CRED, bank apps)
- Receives financial alerts via SMS, email, and in-app notifications
- Has NO unified view of their spending
- Spends 0-15 minutes/month actively thinking about their finances

### 2.2 Why Existing Solutions Fail

| Solution | Why It Fails |
|----------|-------------|
| Bank apps | Only show one bank's data. No categorization. No insights. |
| CRED | Credit card only. Gamified, not insightful. |
| Money View / Walnut | Require SMS permissions (Android only). Abandoned by founders. Outdated UI. |
| Excel sheets | High friction. Nobody maintains them. |
| ET Money / Groww | Investment-focused, not spending-focused. |
| International apps (Mint, YNAB) | Not designed for India. No UPI. No rupee-context benchmarks. |

### 2.3 The Specific Gaps We Fill

1. **No zero-friction data ingestion** — SMS permission apps feel invasive. Manual entry has too much friction. Gmail is the sweet spot: everyone has it, it's web-based, it contains bank alerts, and OAuth is trust-verified.

2. **No AI intelligence layer** — Existing apps categorize mechanically (keyword matching). They can't answer "am I spending too much on Swiggy?" or "should I cancel Netflix?". Claude can.

3. **No India-specific context** — Generic finance apps don't know that ₹15,000 rent in Gurgaon is very different from ₹15,000 in Indore. They don't understand CRED, PhonePe cashback, or salary credit patterns.

4. **No proactive insights** — Every existing app is reactive. You open it to check. RupeeMind should tell you things before you think to ask.

---

## 3. Market Context

### 3.1 Market Size
- India has ~300M smartphone users with digital payment activity
- UPI crossed 18 billion transactions/month in 2024
- Target segment (urban professionals, 22-35): ~40-50M users
- Comparable apps (Walnut, Money View) had 10-15M downloads before decline

### 3.2 Timing Tailwinds
- Gmail is now primary channel for bank alerts (90%+ Indian banks send email alerts)
- Claude/GPT APIs make conversational finance viable for the first time
- Account Aggregator framework (AA) in India enables licensed data access (v2 opportunity)
- "Subscription fatigue" is peaking — people want to audit their recurring charges

### 3.3 Competitive Landscape

```
                HIGH INTELLIGENCE
                       |
          RupeeMind    |    (hypothetical future)
          [We are here]|
                       |
LOW ─────────────────────────────────── HIGH
AUTOMATION            |                AUTOMATION
                       |
    Excel /            |    Money View /
    Manual             |    Walnut (old)
                       |
                LOW INTELLIGENCE
```

---

## 4. User Personas

### Persona 1 — Priya, The Aspiring Saver (Primary)
- **Age:** 26, Software Engineer, Bengaluru
- **Income:** ₹18-25 LPA
- **Pain:** Knows she's overspending but doesn't know exactly where. Credit card bill arrives and she's always surprised.
- **Behavior:** Pays for everything via GPay/PhonePe. Has 3 credit cards. Uses Swiggy 4x/week. Pays for 6 subscriptions.
- **Goal:** Hit a 25% savings rate so she can afford a Europe trip.
- **Quote:** *"I make good money but I don't know where it goes."*

### Persona 2 — Arjun, The Busy Professional (Secondary)
- **Age:** 31, Product Manager, Gurgaon
- **Income:** ₹35-50 LPA
- **Pain:** Too busy to track anything. Gets stressed when he sees his credit card statement.
- **Behavior:** Heavy Uber/Ola user. Business dinners. EMI on laptop and phone.
- **Goal:** Understand actual lifestyle cost vs perceived cost.
- **Quote:** *"I just want someone to tell me if I'm doing okay or not."*

### Persona 3 — Meera, The Financially Conscious (Tertiary)
- **Age:** 29, CA / Finance professional, Mumbai
- **Income:** ₹20-30 LPA
- **Pain:** Tracks manually but it's tedious. Wants insights, not just data.
- **Behavior:** Very aware of spending. Uses CRED. Invests in mutual funds.
- **Goal:** Optimize tax-deductible expenses. Find subscription leakage.
- **Quote:** *"I already know I spend too much on food. Tell me something I don't know."*

---

## 5. User Research & Insights

### 5.1 Key Findings (Informal Interviews, n=12)

**Finding 1: Gmail is the trusted data source**
> 11/12 users said they'd connect Gmail before they'd give SMS permissions. "Email feels more controlled."

**Finding 2: The insight gap is the real problem**
> Users don't want more data. They want fewer, better observations. "Don't show me 150 transactions. Tell me 3 things."

**Finding 3: Subscription blindness is universal**
> Every single user, when asked to guess their monthly subscription spend, underestimated by 30-60%. Average actual: ₹2,800/month. Average guess: ₹1,200.

**Finding 4: Comparison is motivating**
> "Tell me how my spending compares to similar people" — 9/12 users wanted peer benchmarking.

**Finding 5: Chat > Dashboard for insights**
> Users preferred asking questions ("how much did I spend on Uber last month?") over reading charts.

### 5.2 Jobs to Be Done

| When... | I want to... | So I can... |
|---------|-------------|-------------|
| I see my credit card bill | Understand what I actually spent on | Stop being surprised every month |
| It's the 10th of the month | Know if I'm on track with my budget | Make adjustments before it's too late |
| I'm considering a new subscription | Know my total subscription cost | Decide if I can afford it |
| I'm planning a trip | Know how much I can afford | Not feel guilty about spending |
| It's March (tax time) | Get a summary of deductible expenses | File taxes faster |

---

## 6. Product Vision & Goals

### 6.1 Vision Statement
> **RupeeMind is the financial friend every Indian professional wishes they had — someone who knows your finances better than you do, tells you the truth, and gives you advice that actually applies to your life.**

### 6.2 Product Principles

1. **Zero friction first** — If it requires effort, it won't be used. Auto-import everything possible.
2. **Insights over data** — Surface 3 good observations > show 300 transactions.
3. **India-native** — Every number, benchmark, and reference should feel like it was built for India.
4. **Trust is everything** — Privacy, data minimization, transparent permissions. Never feel creepy.
5. **Conversational over navigational** — Chat should be faster than clicking through menus.

### 6.3 Product Goals (MVP)

1. Prove the core loop works: Gmail import → Claude parsing → accurate categorization
2. Validate that AI chat is more engaging than dashboard browsing
3. Get 10 friends/colleagues using it for 2 weeks
4. Generate first "that insight changed my behavior" user story

---

## 7. Success Metrics (OKRs)

### OKR 1: Core Product Works
- **KR1:** Gmail parsing accuracy ≥ 90% on bank alert emails
- **KR2:** Transaction categorization accuracy ≥ 85%
- **KR3:** Dashboard loads in < 1.5 seconds

### OKR 2: Users Actually Use It
- **KR1:** 10 active users by end of Week 2 (dogfood + friends)
- **KR2:** Average session length > 3 minutes
- **KR3:** ≥ 3 chat messages per session per active user
- **KR4:** Day-7 retention ≥ 40%

### OKR 3: Product Creates Value
- **KR1:** ≥ 7/10 users say "I learned something about my spending I didn't know"
- **KR2:** ≥ 5 users take an action based on an insight (cancel subscription, reduce Swiggy orders, etc.)
- **KR3:** NPS ≥ 40 after 2 weeks

### North Star Metric
**Weekly Active Users who have a chat conversation** — this combines acquisition + engagement + the core value prop in one number.

---

## 8. User Stories

### Epic 1: Data Ingestion

**US-001** (Must Have)
> As a user, I want to connect my Gmail account so that RupeeMind can automatically find my bank alert emails without me manually entering transactions.
> **Acceptance Criteria:**
> - OAuth flow completes in < 30 seconds
> - User sees a clear permissions screen before authorizing
> - After auth, app shows count of emails found
> - User can disconnect Gmail at any time

**US-002** (Must Have)
> As a user, I want to paste a bank SMS and have AI parse it into a transaction so that I can quickly add expenses from my phone.
> **Acceptance Criteria:**
> - Paste area is prominently visible on Add page
> - AI parsing completes in < 3 seconds
> - Parsed transaction pre-fills the form for user review
> - User can edit before saving

**US-003** (Must Have)
> As a user, I want to manually add a transaction so that I can track cash expenses and non-digital payments.
> **Acceptance Criteria:**
> - Form has: description, amount, category, date, method, type (income/expense)
> - Saves in < 1 second
> - Immediately visible in dashboard

**US-004** (Should Have)
> As a user, I want to see which emails were scanned and which became transactions so that I can trust the import accuracy.

### Epic 2: Dashboard & Visualization

**US-005** (Must Have)
> As a user, I want to see my total spending for the current month so that I know my headline number at a glance.

**US-006** (Must Have)
> As a user, I want to see my spending broken down by category so that I can identify where my money is going.

**US-007** (Should Have)
> As a user, I want to navigate between months so that I can compare spending over time.

**US-008** (Should Have)
> As a user, I want to see a savings rate % so that I know if I'm making progress toward my financial goals.

### Epic 3: AI Insights

**US-009** (Must Have)
> As a user, I want to chat with RupeeMind and ask questions about my spending in plain English so that I can get answers without hunting through charts.
> **Acceptance Criteria:**
> - Chat available on Insights tab
> - AI has context of all my transactions
> - Responses reference specific ₹ amounts from my data
> - Response latency < 4 seconds

**US-010** (Must Have)
> As a user, I want RupeeMind to automatically generate 3 insights about my spending after I import data so that I immediately see value without having to ask.

**US-011** (Should Have)
> As a user, I want RupeeMind to flag if any of my spending looks unusual (anomaly) so that I can catch errors or fraud.

**US-012** (Nice to Have)
> As a user, I want RupeeMind to tell me if I'm on track to hit my monthly budget so that I can course-correct mid-month.

### Epic 4: Subscription Audit

**US-013** (Should Have)
> As a user, I want to see a list of all my recurring/subscription charges so that I can identify services I've forgotten about.
> **Acceptance Criteria:**
> - Detects recurring charges (same merchant, monthly pattern)
> - Shows total subscription cost per month
> - Flags subscriptions not used recently (via email activity heuristic)

---

## 9. Feature Specifications

### Feature 1: Gmail Integration

**Overview:** OAuth 2.0 flow that requests read-only Gmail access, scans the last 90 days of emails from known bank senders, and parses them into transactions.

**Scoped email sources (MVP):**
- HDFC Bank alerts (noreply@hdfcbank.net)
- ICICI Bank (alerts@icicibank.com)
- SBI (sbialerts@sbi.co.in)
- Axis Bank (alerts@axisbank.com)
- Kotak Bank
- Yes Bank
- Standard Chartered
- Google Pay transaction confirmations
- PhonePe transaction confirmations
- CRED payment confirmations

**Parsing pipeline:**
```
Gmail API → Raw email text
    ↓
Claude prompt: "Extract transaction from this bank email: {email_body}"
    ↓
Structured JSON: { merchant, amount, date, type, method }
    ↓
Deduplication check (same amount + date + merchant within 60s window)
    ↓
Save to transactions table
```

**Privacy safeguards:**
- Only scans emails matching bank/payment sender filter list
- Raw email content never stored — only extracted transaction fields
- User can revoke access and delete all data at any time
- Scans run client-side token; no email content touches our servers in v1

### Feature 2: AI Transaction Parser

**Prompt (v1):**
```
You are a financial data extractor for Indian bank alerts. 
Extract transaction details from this SMS/email text.
Return ONLY valid JSON: {
  "desc": "merchant name (clean, no bank jargon)",
  "amount": number (just digits, no ₹ symbol),
  "cat": one of [food, transport, shopping, entertainment, health, subscriptions, salary, utilities, other],
  "date": "YYYY-MM-DD",
  "method": one of [UPI, Credit Card, Debit Card, Cash, Net Banking, NEFT, IMPS],
  "type": "expense" or "income"
}
If you cannot determine a field, use null.
Text: {input}
```

**Fallback:** If Claude returns unparseable JSON, show raw text and ask user to fill form manually.

**Accuracy targets:**
- Amount: 99%+ (structured field, easy)
- Merchant: 90%+ (sometimes truncated in SMS)
- Category: 85%+ (requires inference)
- Date: 95%+ (usually explicit)

### Feature 3: AI Chat Agent

**System prompt:**
```
You are RupeeMind — a sharp, friendly Indian personal finance assistant. 
You have access to the user's complete transaction history.

Financial context: {transactions_summary}

Guidelines:
- Be direct and specific. Use exact ₹ numbers from their data.
- Think like a smart friend, not a formal banker.
- Reference Indian context (Swiggy, Zomato, Uber, UPI, CRED, etc.)
- If asked for advice, give it. Don't hedge excessively.
- Keep responses under 120 words unless detail is needed.
- If data is insufficient, say what's missing.
```

**Context window management:**
- Pass last 20 transactions + category totals for current month
- Pass last 3 months category totals for trend questions
- Pass conversation history (last 6 turns)

**Suggested questions (shown as chips):**
- "Where am I overspending?"
- "How much did I spend on food this month?"
- "What subscriptions should I cancel?"
- "Can I afford a ₹20,000 trip next month?"
- "How does this month compare to last?"

### Feature 4: Dashboard

**Components:**
1. **Stat cards** (4): Total Spent, Savings Rate, Transaction Count, Subscription Total
2. **Recent transactions list** (last 6, with month navigation)
3. **Category breakdown** (bar chart with ₹ amounts and %)
4. **AI Insight panel** (auto-generated, refreshes on new data)
5. **Sparklines** (last 7 days mini trend per stat card)

**Data model for stats:**
```typescript
interface MonthSummary {
  month: number;
  year: number;
  totalSpent: number;
  totalIncome: number;
  savingsRate: number;      // (income - spent) / income * 100
  transactionCount: number;
  topCategory: string;
  subscriptionTotal: number;
  categoryBreakdown: Record<string, number>;
}
```

### Feature 5: Subscription Detector

**Detection logic:**
1. Find all merchants appearing ≥ 2 times with same/similar amount
2. Check if interval between charges is 28-32 days (monthly) or 6-8 days (weekly)
3. Flag as "subscription candidate"
4. Cross-reference against known subscription list (Netflix, Spotify, Amazon Prime, etc.)
5. Calculate annual cost projection

**Output:**
```
📱 Netflix — ₹649/month = ₹7,788/year
📺 Amazon Prime — ₹299/month = ₹3,588/year  
🎵 Spotify — ₹119/month = ₹1,428/year
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: ₹1,067/month | ₹12,804/year
```

---

## 10. Information Architecture

```
RupeeMind
├── / (Dashboard)
│   ├── Stats row (4 cards)
│   ├── Recent transactions + month nav
│   ├── Category breakdown
│   └── AI insight panel
│
├── /expenses (All Transactions)
│   ├── Filter by category
│   ├── Filter by date range
│   ├── Search
│   └── Export CSV
│
├── /insights (AI + Analytics)
│   ├── Chat with RupeeMind
│   ├── Quick stats
│   ├── Anomaly alerts
│   └── Subscription audit
│
├── /add (Data Entry)
│   ├── Gmail connect CTA
│   ├── Manual entry form
│   └── SMS/email paste parser
│
└── /settings (future)
    ├── Connect/disconnect Gmail
    ├── Monthly income setting
    ├── Budget targets
    └── Data export / delete
```

---

## 11. Technical Architecture

### 11.1 System Overview

```
[Browser] ←→ [Next.js Frontend / Vercel]
                        ↓
              [FastAPI Backend / Railway]
              ┌──────────────────────┐
              │  Gmail Service       │ ←→ [Gmail API]
              │  Claude Agent        │ ←→ [Anthropic API]
              │  Transaction Service │ ←→ [SQLite/PostgreSQL]
              │  Auth Service        │ ←→ [Google OAuth]
              └──────────────────────┘
```

### 11.2 API Endpoints

```
POST   /auth/google          → Initiate OAuth flow
GET    /auth/callback        → Handle OAuth callback
DELETE /auth/revoke          → Revoke Gmail access

GET    /transactions         → List transactions (with filters)
POST   /transactions         → Create manual transaction
DELETE /transactions/{id}    → Delete transaction

POST   /gmail/sync           → Trigger Gmail scan
GET    /gmail/status         → Sync status + last sync time

POST   /ai/parse-text        → Parse SMS/email text → transaction JSON
POST   /ai/insights          → Generate monthly insights
POST   /ai/chat              → Send chat message, get response

GET    /analytics/summary    → Monthly summary stats
GET    /analytics/categories → Category breakdown
GET    /analytics/trends     → Multi-month trends
GET    /analytics/subscriptions → Detected subscriptions
```

### 11.3 Data Models

```sql
-- transactions
CREATE TABLE transactions (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  desc        TEXT NOT NULL,
  amount      REAL NOT NULL,
  category    TEXT NOT NULL,
  date        DATE NOT NULL,
  method      TEXT,
  type        TEXT CHECK(type IN ('expense', 'income')),
  source      TEXT CHECK(source IN ('gmail', 'sms', 'manual')),
  raw_text    TEXT,  -- original SMS/email for audit
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- users
CREATE TABLE users (
  id              TEXT PRIMARY KEY,
  email           TEXT UNIQUE NOT NULL,
  google_token    TEXT,  -- encrypted
  monthly_income  REAL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- gmail_sync_log
CREATE TABLE gmail_sync_log (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  synced_at   TIMESTAMP,
  emails_scanned  INT,
  transactions_created INT,
  status      TEXT
);
```

---

## 12. Non-Functional Requirements

### Performance
- Dashboard initial load: < 1.5s
- Gmail sync (90 days): < 30s
- AI parsing response: < 3s
- Chat response: < 4s

### Security
- All Google tokens encrypted at rest (AES-256)
- HTTPS only (Vercel enforced)
- API rate limiting: 100 req/min per user
- No raw email content stored on server
- JWT tokens expire in 7 days

### Privacy
- Users can delete all their data in one click
- No data sold or shared with third parties
- Gmail access is read-only, scoped to transaction-related emails only
- Clear privacy policy before OAuth

### Reliability
- Uptime target: 99% (acceptable for personal tool)
- Graceful fallback if Claude API is unavailable (cached insights)
- Graceful fallback if Gmail API quota exceeded

---

## 13. Constraints & Risks

### Technical Constraints
| Constraint | Impact | Mitigation |
|-----------|--------|------------|
| Gmail API quota: 1B units/day | Not a problem at small scale | Monitor, add batching at scale |
| Claude API latency: 1-3s | Chat may feel slow | Show typing indicator, stream responses |
| CRED/PhonePe have no public API | Can't directly integrate | Parse their email notifications via Gmail |
| SMS permission requires Android app | Limits iOS users | Gmail covers 80%+ of the data anyway |

### Product Risks
| Risk | Probability | Mitigation |
|------|------------|------------|
| Gmail parsing accuracy too low | Medium | Manual review + correction flow |
| Users don't trust Gmail OAuth | Medium | Clear permissions screen, privacy messaging |
| AI insights not personalized enough | Medium | Improve prompts based on user feedback |
| Low D7 retention | High (typical for finance apps) | Push email digest, proactive alerts |
| Users enter salary and feel surveilled | Low | Make income field optional |

### Go-to-Market Risks
| Risk | Mitigation |
|------|------------|
| Hard to acquire users | Start with personal network, PM communities |
| Competitor copies the idea | Build moat via data (more users → better insights) |
| Anthropic API cost too high at scale | Optimize prompts, cache insights, move to Haiku for simple tasks |

---

## 14. Release Plan & Roadmap

### Phase 0 — Prototype (Weekend Sprint: March 28-30, 2025)
**Goal:** Ship a working MVP that can be demoed

| Task | Owner | Status |
|------|-------|--------|
| Dashboard UI | Prateek | ✅ Done |
| Manual expense entry | Prateek | ✅ Done |
| AI SMS parser | Prateek | ✅ Done |
| AI chat | Prateek | ✅ Done |
| Gmail OAuth backend | Prateek | 🔧 In progress |
| Gmail email parser agent | Prateek | 🔧 In progress |
| Vercel deployment | Prateek | 📅 Sunday |
| GitHub repo + README | Prateek | 📅 Saturday |

### Phase 1 — MVP (Weeks 1-2)
- 10 beta users from personal network
- Fix parsing errors from real data
- Add budget setting feature
- Monthly email digest

### Phase 2 — Growth (Month 2)
- Subscription audit feature
- WhatsApp forward parsing
- Predictive alerts ("you'll overspend by ₹3k this month")
- Improved mobile responsiveness
- PWA setup

### Phase 3 — Scale (Month 3+)
- User accounts via Supabase
- Account Aggregator (AA) framework integration
- Tax expense export
- Peer benchmarking (anonymized)
- Zerodha/Groww investment data sync

---

## 15. Open Questions

| # | Question | Priority | Owner | Target Resolution |
|---|----------|----------|-------|-------------------|
| 1 | Should we use Account Aggregator framework instead of Gmail for more reliable data? | High | Prateek | Week 3 |
| 2 | What's the right monetization model — freemium, one-time, or subscription? | Medium | Prateek | Phase 2 |
| 3 | Should we build mobile-first (PWA/React Native) or web-first? | Medium | Prateek | Phase 2 |
| 4 | How do we handle users with multiple bank accounts and consolidate them? | High | Prateek | Phase 1 |
| 5 | Should AI insights be proactive (push) or on-demand (pull)? | Medium | TBD | Phase 1 |
| 6 | What's the minimum data needed before insights are useful? (10 txns? 30?) | High | Prateek | Week 1 |
| 7 | Should we support INR only or multi-currency for NRI users? | Low | TBD | Phase 3 |

---

## Appendix A: Sample AI Prompts

### Transaction Parser Prompt
See [backend/src/agents/parser_agent.py](../../backend/src/agents/parser_agent.py)

### Insight Generator Prompt
See [backend/src/agents/insight_agent.py](../../backend/src/agents/insight_agent.py)

### Chat System Prompt
See [backend/src/agents/chat_agent.py](../../backend/src/agents/chat_agent.py)

---

## Appendix B: Competitive Analysis Detail

| Feature | RupeeMind | Money View | Walnut | CRED | ET Money |
|---------|-----------|------------|--------|------|----------|
| Gmail Integration | ✅ | ❌ | ❌ | ❌ | ❌ |
| AI Chat | ✅ | ❌ | ❌ | ❌ | ❌ |
| AI Insights | ✅ | Basic | Basic | ❌ | Basic |
| UPI tracking | ✅ | ✅ | ✅ | ✅ (CC only) | ❌ |
| Investment tracking | ❌ (v2) | ❌ | ❌ | ❌ | ✅ |
| Web app | ✅ | ❌ | ❌ | ❌ | ❌ |
| SMS parsing | ✅ (manual paste) | ✅ (auto) | ✅ (auto) | ❌ | ❌ |
| India-specific | ✅ | ✅ | ✅ | ✅ | ✅ |
| Privacy-first | ✅ | ⚠️ | ⚠️ | ⚠️ | ⚠️ |

---

*Document maintained by Prateek Verma. Last updated: March 2025.*
*For questions or feedback: [prateek@rupeemind.com](mailto:prateek@rupeemind.com)*
