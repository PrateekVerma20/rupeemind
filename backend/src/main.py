from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.routes import auth, transactions, gmail, ai, analytics
from src.database import create_tables

# Add this line to ensure the .db file and tables are created on startup
create_tables()

app = FastAPI(title="RupeeMind API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Temporarily use "*" to rule out connection issues
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(transactions.router, prefix="/transactions", tags=["transactions"])
app.include_router(gmail.router, prefix="/gmail", tags=["gmail"])
app.include_router(ai.router, prefix="/ai", tags=["ai"])
app.include_router(analytics.router, prefix="/analytics", tags=["analytics"])

@app.get("/health")
def health():
    return {"status": "ok", "version": "0.1.0"}
