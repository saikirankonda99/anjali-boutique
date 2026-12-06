import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.config import settings
from app.database import get_db
from app.google_signin import GoogleSignInError, verify_google_credential
from app.rate_limit import limit_requests
from app.schemas import GoogleLogin, TokenResponse, UserLogin, UserOut, UserRegister

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)


@router.post("/register", response_model=TokenResponse)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    # Check if email already exists
    existing = db.execute(
        text("SELECT id FROM users WHERE email = :email"),
        {"email": payload.email},
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    # Hash password and insert
    hashed = hash_password(payload.password)
    result = db.execute(
        text(
            """
            INSERT INTO users (email, password_hash, name, phone, role)
            VALUES (:email, :pw, :name, :phone, 'customer')
            RETURNING id, email, name, phone, role
            """
        ),
        {
            "email": payload.email,
            "pw": hashed,
            "name": payload.name,
            "phone": payload.phone,
        },
    )
    user = result.mappings().first()
    db.commit()

    token = create_access_token(user["id"], user["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": dict(user),
    }


def _authenticate_user(email: str, password: str, db: Session) -> dict:
    """Shared auth logic for both login flows."""
    result = db.execute(
        text(
            "SELECT id, email, name, phone, role, password_hash "
            "FROM users WHERE email = :email"
        ),
        {"email": email},
    )
    user = result.mappings().first()

    # An account made with Google has no password, so it can only use Google.
    if not user or not user["password_hash"] or not verify_password(password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    return dict(user)


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """JSON-based login - for our web/mobile frontends."""
    user = _authenticate_user(payload.email, payload.password, db)
    user_dict = {k: v for k, v in user.items() if k != "password_hash"}
    token = create_access_token(user["id"], user["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_dict,
    }


@router.post("/token", response_model=TokenResponse)
def login_oauth2(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """OAuth2-compatible login - for Swagger UI's Authorize button.
    Uses 'username' (which is actually our email) and 'password' as form fields.
    """
    user = _authenticate_user(form_data.username, form_data.password, db)
    user_dict = {k: v for k, v in user.items() if k != "password_hash"}
    token = create_access_token(user["id"], user["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_dict,
    }


@router.get("/config")
def auth_config():
    """What the login page needs to know. The client ID is public by design."""
    return {"google_client_id": settings.google_client_id or None}


@router.post("/google", response_model=TokenResponse)
def login_with_google(payload: GoogleLogin, request: Request, db: Session = Depends(get_db)):
    """Log a customer in with their Google account, creating the account on first use."""
    limit_requests(request, "google-login", max_requests=30, per_seconds=600)
    if not settings.google_client_id:
        raise HTTPException(status_code=503, detail="Google sign-in is not available right now.")
    try:
        claims = verify_google_credential(payload.credential)
    except GoogleSignInError as error:
        logger.info("Google sign-in refused: %s", error)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google sign-in did not work. Try again, or log in with your email and password.",
        )

    google_sub = str(claims["sub"])
    email = str(claims["email"]).strip().lower()
    name = " ".join(str(claims.get("name") or "").split())[:100] or email.split("@")[0]
    columns = "id, email, name, phone, role"

    user = db.execute(
        text(f"SELECT {columns} FROM users WHERE google_sub = :sub"), {"sub": google_sub}
    ).mappings().first()
    if user is None:
        existing = db.execute(
            text("SELECT id, role, google_sub FROM users WHERE lower(email) = :email FOR UPDATE"),
            {"email": email},
        ).mappings().first()
        if existing is not None and existing["role"] == "admin":
            db.rollback()
            raise HTTPException(
                status_code=403,
                detail="The shop's own account logs in with its email and password.",
            )
        if existing is not None and existing["google_sub"] is None:
            # Google has verified the address, so the account belongs to this
            # person: connect it. Its old password is dropped, because nobody
            # ever proved they owned the email when that password was set.
            user = db.execute(
                text(
                    f"""
                    UPDATE users SET google_sub = :sub, password_hash = NULL
                    WHERE id = :id
                    RETURNING {columns}
                    """
                ),
                {"sub": google_sub, "id": existing["id"]},
            ).mappings().first()
    if user is None:
        taken = db.execute(text("SELECT 1 FROM users WHERE lower(email) = :email"), {"email": email}).first()
        if taken:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail="This email is already connected to a different Google account.",
            )
        user = db.execute(
            text(
                f"""
                INSERT INTO users (email, password_hash, name, phone, role, google_sub)
                VALUES (:email, NULL, :name, NULL, 'customer', :sub)
                RETURNING {columns}
                """
            ),
            {"email": email, "name": name, "sub": google_sub},
        ).mappings().first()
    db.commit()

    user = dict(user)
    return {
        "access_token": create_access_token(user["id"], user["email"]),
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me", response_model=UserOut)
def me(current_user: dict = Depends(get_current_user)):
    return current_user