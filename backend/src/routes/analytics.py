from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Optional
from src.database import get_db, Transaction

router = APIRouter()

@router.get("/summary")
def get_summary(month: Optional[int] = None, year: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(Transaction)
    if month is not None and year is not None:
        month_str = f"{year}-{str(month+1).zfill(2)}"
        query = query.filter(Transaction.date.like(f"{month_str}%"))
    txns = query.all()
    expenses = [t for t in txns if t.type == "expense"]
    income   = [t for t in txns if t.type == "income"]
    total_spent  = sum(t.amount for t in expenses)
    total_income = sum(t.amount for t in income)
    savings_rate = round((1 - total_spent / total_income) * 100) if total_income > 0 else None
    cat_breakdown: dict = {}
    for t in expenses:
        cat_breakdown[t.category] = cat_breakdown.get(t.category, 0) + t.amount
    return {
        "total_spent": total_spent,
        "total_income": total_income,
        "savings_rate": savings_rate,
        "transaction_count": len(txns),
        "subscription_total": cat_breakdown.get("subscriptions", 0),
        "category_breakdown": cat_breakdown,
        "top_category": max(cat_breakdown, key=cat_breakdown.get) if cat_breakdown else None,
    }

@router.get("/subscriptions")
def get_subscriptions(db: Session = Depends(get_db)):
    subs = db.query(Transaction).filter(Transaction.category == "subscriptions").all()
    seen: dict = {}
    result = []
    for t in subs:
        key = t.desc.lower()
        if key not in seen:
            seen[key] = True
            result.append({"merchant": t.desc, "amount": t.amount, "frequency": "monthly", "annual_cost": t.amount * 12, "last_charged": t.date})
    return result