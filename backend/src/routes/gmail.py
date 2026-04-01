from fastapi import APIRouter
router = APIRouter()

@router.get("/status")
def gmail_status():
    return {"connected": False, "message": "Gmail OAuth coming in v2"}