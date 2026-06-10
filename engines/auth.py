import os
import bcrypt
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt

SECRET_KEY   = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM    = "HS256"
EXPIRE_HOURS = 24

def hash_password(password: str) -> str:
    pwd = password[:72].encode("utf-8")
    return bcrypt.hashpw(pwd, bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    pwd    = plain[:72].encode("utf-8")
    hashed = hashed.encode("utf-8")
    return bcrypt.checkpw(pwd, hashed)

def create_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(hours=EXPIRE_HOURS)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None