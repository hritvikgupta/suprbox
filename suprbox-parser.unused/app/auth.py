from fastapi import Header, HTTPException
from .config import settings


def require_internal_token(
    x_suprbox_internal_token: str = Header(default=""),
) -> None:
    """Reject any call missing the shared secret.  Python service is internal-only."""
    if not settings.internal_token or x_suprbox_internal_token != settings.internal_token:
        raise HTTPException(status_code=401, detail="invalid_internal_token")
