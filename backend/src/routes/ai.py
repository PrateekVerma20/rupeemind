from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
import httpx
import json
import re
import os

router = APIRouter()
OPENAI_URL = "https://api.openai.com/v1/chat/completions"

def call_openai(messages: list, system_prompt: str = "", max_tokens: int = 500) -> str:
    api_key = os.getenv("OPENAI_API_KEY", "")
    
    # Construct the payload for OpenAI
    payload_messages = []
    if system_prompt:
        payload_messages.append({"role": "system", "content": system_prompt})
    payload_messages.extend(messages)

    payload = {
        "model": "gpt-4o-mini",
        "messages": payload_messages,
        "max_tokens": max_tokens,
        "temperature": 0.1,
        "response_format": { "type": "json_object" } # Forces valid JSON
    }

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

    resp = httpx.post(OPENAI_URL, json=payload, headers=headers, timeout=30)
    
    if resp.status_code != 200:
        print(f"DEBUG: OpenAI Error {resp.status_code} - {resp.text}")
        resp.raise_for_status()
        
    return resp.json()["choices"][0]["message"]["content"]

class ParseRequest(BaseModel):
    text: str

@router.post("/parse-text")
def parse_text(req: ParseRequest):
    try:
        from datetime import date
        today = date.today().isoformat()
        system = "You are a financial data extractor. Always return valid JSON."
        prompt = f'Extract transaction from this text. Return JSON: {{"desc":"merchant","amount":number,"category":"food|transport|shopping|entertainment|health|subscriptions|salary|other","date":"YYYY-MM-DD","method":"UPI|Card|Cash","type":"expense|income"}}. Today is {today}. Text: "{req.text}"'
        
        raw = call_openai([{"role": "user", "content": prompt}], system_prompt=system)
        return json.loads(raw)
    except Exception as e:
        return {"error": str(e)}

class InsightRequest(BaseModel):
    transactions: list
    monthly_income: Optional[float] = 0

@router.post("/insights")
def generate_insights(req: InsightRequest):
    expenses = [t for t in req.transactions if t.get("type") != "income"]
    total_spent = sum(t.get("amount", 0) for t in expenses)
    cat_totals = {}
    for t in expenses:
        c = t.get("category", "other")
        cat_totals[c] = cat_totals.get(c, 0) + t.get("amount", 0)
    
    try:
        system = "You are RupeeMind, a sharp Indian finance analyst. Give 3 actionable insights with ₹ amounts. Max 120 words."
        prompt = f"Spent: ₹{total_spent}, Income: ₹{req.monthly_income}, Breakdown: {json.dumps(cat_totals)}"
        insight = call_openai([{"role": "user", "content": prompt}], system_prompt=system)
        return {"insight": insight}
    except Exception as e:
        return {"error": str(e)}

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    transactions: list
    monthly_income: Optional[float] = 0

@router.post("/chat")
def chat(req: ChatRequest):
    system = "You are RupeeMind, a friendly Indian finance assistant. Be brief and use ₹ symbols."
    formatted_messages = [{"role": m.role, "content": m.content} for m in req.messages]
    try:
        reply = call_openai(formatted_messages, system_prompt=system)
        return {"reply": reply}
    except Exception as e:
        return {"error": str(e)}