"""
RupeeMind AI Agents — powered by Claude Sonnet
Three agents: Parser, Insight Generator, Chat
"""
import anthropic
import json
import re
from typing import Optional
from datetime import date

client = anthropic.Anthropic()
MODEL = "claude-sonnet-4-20250514"


# ─────────────────────────────────────────────
# AGENT 1: Transaction Parser
# Takes raw SMS/email text → structured transaction
# ─────────────────────────────────────────────

PARSER_PROMPT = """You are a financial data extractor for Indian bank alerts and UPI notifications.
Extract transaction details from the provided SMS or email text.

Return ONLY valid JSON with exactly these fields:
{
  "desc": "clean merchant name (remove bank jargon, keep it human-readable)",
  "amount": <number, no currency symbol>,
  "cat": "<one of: food, transport, shopping, entertainment, health, subscriptions, salary, utilities, other>",
  "date": "<YYYY-MM-DD, today if unclear>",
  "method": "<one of: UPI, Credit Card, Debit Card, Cash, Net Banking, NEFT, IMPS>",
  "type": "<expense or income>"
}

Rules:
- For salary/refund/credit → type: income
- For all debit/payment/purchase → type: expense  
- If amount unclear → null
- No markdown, no explanation, ONLY JSON
"""

def parse_transaction_text(raw_text: str) -> Optional[dict]:
    """Parse bank SMS or email into structured transaction dict."""
    today = date.today().isoformat()
    
    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=300,
            messages=[{
                "role": "user",
                "content": f"{PARSER_PROMPT}\n\nToday's date: {today}\n\nText to parse:\n{raw_text}"
            }]
        )
        
        raw_json = response.content[0].text.strip()
        # Strip markdown code fences if present
        raw_json = re.sub(r'```json|```', '', raw_json).strip()
        return json.loads(raw_json)
    
    except (json.JSONDecodeError, Exception) as e:
        print(f"Parser error: {e}")
        return None


# ─────────────────────────────────────────────
# AGENT 2: Insight Generator
# Takes monthly spend data → 3 actionable insights
# ─────────────────────────────────────────────

INSIGHT_SYSTEM = """You are RupeeMind, a sharp Indian personal finance analyst.
Generate exactly 3 specific, actionable insights from the user's spending data.

Rules:
- Use exact ₹ amounts from their data
- Reference Indian context (Swiggy, Zomato, Uber, UPI, subscriptions, etc.)
- Be direct — like a trusted friend, not a financial advisor
- Each insight should be 1-2 sentences
- Make each insight distinct: one observation, one warning, one opportunity
- No generic advice like "spend less". Be specific.
"""

def generate_insights(transactions: list, monthly_income: float = 0) -> str:
    """Generate 3 personalized insights from transaction data."""
    
    # Build summary for Claude
    total_spent = sum(t['amount'] for t in transactions if t.get('type') != 'income')
    cat_totals = {}
    for t in transactions:
        if t.get('type') != 'income':
            cat = t.get('cat', 'other')
            cat_totals[cat] = cat_totals.get(cat, 0) + t['amount']
    
    context = f"""
Monthly spend data:
- Total spent: ₹{total_spent:,.0f}
- Monthly income: ₹{monthly_income:,.0f} ({"not set" if not monthly_income else "provided"})
- Category breakdown: {json.dumps(cat_totals, indent=2)}
- Transaction count: {len(transactions)}
- Sample transactions: {json.dumps(transactions[:10], indent=2)}
"""
    
    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=350,
            system=INSIGHT_SYSTEM,
            messages=[{"role": "user", "content": context}]
        )
        return response.content[0].text
    except Exception as e:
        return f"Could not generate insights: {e}"


# ─────────────────────────────────────────────
# AGENT 3: Chat Agent
# Conversational financial assistant
# ─────────────────────────────────────────────

def build_chat_system_prompt(transactions: list, monthly_income: float = 0) -> str:
    total_spent = sum(t['amount'] for t in transactions if t.get('type') != 'income')
    total_income = sum(t['amount'] for t in transactions if t.get('type') == 'income')
    cat_totals = {}
    for t in transactions:
        if t.get('type') != 'income':
            cat = t.get('cat', 'other')
            cat_totals[cat] = cat_totals.get(cat, 0) + t['amount']

    return f"""You are RupeeMind — a sharp, friendly Indian personal finance assistant.
You have full access to the user's transaction history.

FINANCIAL CONTEXT:
- Total spent this month: ₹{total_spent:,.0f}
- Total income this month: ₹{total_income:,.0f}
- Savings rate: {round((1 - total_spent/total_income)*100) if total_income > 0 else 'unknown'}%
- Category breakdown: {json.dumps(cat_totals)}
- All transactions: {json.dumps(transactions[-30:])}

RULES:
- Be direct and specific. Reference exact ₹ numbers from their data.
- Sound like a smart friend, not a formal banker.
- Use Indian references naturally (Swiggy, Zomato, Uber, UPI, CRED, Zerodha, etc.)
- If asked for advice, give it. Don't hedge endlessly.
- Keep responses under 120 words unless they explicitly need detail.
- If data is insufficient for a question, say what's missing."""


def chat(messages: list, transactions: list, monthly_income: float = 0) -> str:
    """
    Multi-turn chat with financial context.
    messages: list of {"role": "user"|"assistant", "content": str}
    """
    system = build_chat_system_prompt(transactions, monthly_income)
    
    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=400,
            system=system,
            messages=messages
        )
        return response.content[0].text
    except Exception as e:
        return f"Sorry, I couldn't process that. Error: {e}"


# ─────────────────────────────────────────────
# AGENT 4: Subscription Detector
# Finds recurring charges and calculates annual cost
# ─────────────────────────────────────────────

SUBSCRIPTION_PROMPT = """Analyze this list of transactions and identify recurring subscriptions.
Look for: same merchant + similar amount + monthly/weekly interval pattern.

Return JSON array:
[{
  "merchant": "Netflix",
  "amount": 649,
  "frequency": "monthly",
  "annual_cost": 7788,
  "last_charged": "YYYY-MM-DD",
  "confidence": "high|medium|low"
}]

Only return JSON. No markdown."""

def detect_subscriptions(transactions: list) -> list:
    """Detect recurring subscription charges from transaction history."""
    try:
        response = client.messages.create(
            model=MODEL,
            max_tokens=600,
            messages=[{
                "role": "user",
                "content": f"{SUBSCRIPTION_PROMPT}\n\nTransactions:\n{json.dumps(transactions, indent=2)}"
            }]
        )
        raw = response.content[0].text.strip()
        raw = re.sub(r'```json|```', '', raw).strip()
        return json.loads(raw)
    except Exception as e:
        print(f"Subscription detection error: {e}")
        return []
