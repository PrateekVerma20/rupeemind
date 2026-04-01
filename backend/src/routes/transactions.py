from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid

from src.database import get_db, Transaction

router = APIRouter()


class TransactionCreate(BaseModel):
    desc: str
    amount: float
    category: str
    date: str
    method: Optional[str] = "UPI"
    type: Optional[str] = "expense"
    source: Optional[str] = "manual"


@router.get("/")
def list_transactions(
    month: Optional[int] = None,
    year: Optional[int] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Transaction)
    if month is not None and year is not None:
        month_str = f"{year}-{str(month+1).zfill(2)}"
        query = query.filter(Transaction.date.like(f"{month_str}%"))
    if category and category != "all":
        query = query.filter(Transaction.category == category)
    return query.order_by(Transaction.date.desc()).all()


@router.post("/")
def create_transaction(data: TransactionCreate, db: Session = Depends(get_db)):
    txn = Transaction(
        id=str(uuid.uuid4()),
        desc=data.desc,
        amount=data.amount,
        category=data.category,
        date=data.date,
        method=data.method,
        type=data.type,
        source=data.source,
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


@router.delete("/{txn_id}")
def delete_transaction(txn_id: str, db: Session = Depends(get_db)):
    txn = db.query(Transaction).filter(Transaction.id == txn_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(txn)
    db.commit()
    return {"deleted": txn_id}