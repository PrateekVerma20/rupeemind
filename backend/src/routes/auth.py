from fastapi import APIRouter
router = APIRouter()

@router.get("/status")
def auth_status():
    return {"authenticated": False, "message": "Auth coming in v2"}