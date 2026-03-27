"""
Gmail Service — Scans Gmail for bank alerts and extracts transactions.
Uses Google Gmail API v1 with OAuth 2.0.
"""
import base64
import re
from typing import List, Dict
from googleapiclient.discovery import build
from google.oauth2.credentials import Credentials
from src.agents.ai_agents import parse_transaction_text

# Bank email senders to scan (add more as needed)
BANK_SENDERS = [
    "noreply@hdfcbank.net",
    "alerts@icicibank.com",
    "sbialerts@sbi.co.in",
    "alerts@axisbank.com",
    "alerts@kotak.com",
    "alerts@yesbank.in",
    "noreply@sc.com",
    "no-reply@gpay.com",
    "noreply@phonepe.com",
    "noreply@cred.club",
    "alerts@paytmbank.com",
]

# Gmail search query to find bank transaction emails
def build_gmail_query(days_back: int = 90) -> str:
    senders = " OR ".join([f"from:{s}" for s in BANK_SENDERS])
    keywords = "debited OR credited OR transaction OR payment OR UPI OR NEFT OR IMPS"
    return f"({senders}) AND ({keywords}) newer_than:{days_back}d"


def get_email_body(message: dict) -> str:
    """Extract plain text body from Gmail message."""
    payload = message.get("payload", {})
    
    # Try direct body first
    body_data = payload.get("body", {}).get("data", "")
    if body_data:
        return base64.urlsafe_b64decode(body_data).decode("utf-8", errors="ignore")
    
    # Try parts
    parts = payload.get("parts", [])
    for part in parts:
        if part.get("mimeType") == "text/plain":
            data = part.get("body", {}).get("data", "")
            if data:
                return base64.urlsafe_b64decode(data).decode("utf-8", errors="ignore")
    
    # Try snippet as fallback
    return message.get("snippet", "")


def clean_email_text(text: str) -> str:
    """Strip HTML tags and clean up email text for AI parsing."""
    text = re.sub(r'<[^>]+>', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text[:800]  # Claude doesn't need more than this for a bank alert


class GmailService:
    def __init__(self, credentials_dict: dict):
        """Initialize with OAuth credentials dict."""
        creds = Credentials(
            token=credentials_dict["access_token"],
            refresh_token=credentials_dict.get("refresh_token"),
            token_uri="https://oauth2.googleapis.com/token",
            client_id=credentials_dict["client_id"],
            client_secret=credentials_dict["client_secret"],
        )
        self.service = build("gmail", "v1", credentials=creds)
    
    def scan_emails(self, days_back: int = 90, max_emails: int = 200) -> Dict:
        """
        Scan Gmail for bank transaction emails.
        Returns: { emails_scanned, transactions_found, transactions: [] }
        """
        query = build_gmail_query(days_back)
        
        # Fetch message IDs
        result = self.service.users().messages().list(
            userId="me",
            q=query,
            maxResults=max_emails
        ).execute()
        
        messages = result.get("messages", [])
        transactions = []
        errors = []
        
        for msg_ref in messages:
            try:
                # Fetch full message
                msg = self.service.users().messages().get(
                    userId="me",
                    id=msg_ref["id"],
                    format="full"
                ).execute()
                
                # Extract and clean body
                body = get_email_body(msg)
                clean_body = clean_email_text(body)
                
                if not clean_body:
                    continue
                
                # Parse with Claude
                transaction = parse_transaction_text(clean_body)
                
                if transaction and transaction.get("amount"):
                    transaction["source"] = "gmail"
                    transaction["gmail_message_id"] = msg_ref["id"]
                    transactions.append(transaction)
            
            except Exception as e:
                errors.append({"msg_id": msg_ref["id"], "error": str(e)})
                continue
        
        return {
            "emails_scanned": len(messages),
            "transactions_found": len(transactions),
            "transactions": transactions,
            "errors": len(errors)
        }
    
    def get_user_email(self) -> str:
        """Get the authenticated user's email address."""
        profile = self.service.users().getProfile(userId="me").execute()
        return profile.get("emailAddress", "")
