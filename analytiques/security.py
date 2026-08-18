"""
Authentification du module Analytiques : JWT independant, verifie contre la
base MADJINDO3 (table compte/utilisateur, mots de passe bcrypt) - sans lien
avec AUTH_USER_MODEL (ddbank.CustomUser) ni Knox utilises par le reste de
l'API. Volontairement une session separee (voir dashbordvf : deux formulaires
de connexion independants sur le meme ecran).
"""
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from django.conf import settings

from .db import BiDatabase

JWT_ALGORITHM = "HS256"


def verify_password(password: str, hashed: str) -> bool:
    try:
        h = hashed
        if h.startswith("$2a$"):  # BCrypt $2a$ -> $2b$ pour compatibilite Python
            h = "$2b$" + h[4:]
        return bcrypt.checkpw(password.encode(), h.encode())
    except Exception:
        return False


def authenticate(email: str, password: str):
    with BiDatabase() as db:
        user = db.get_user(email)
    if not user or not user.get("password"):
        return None
    if not verify_password(password, user["password"]):
        return None
    return user


def create_access_token(user: dict) -> str:
    payload = {
        "sub": str(user["id_user"]),
        "email": user["username"],
        "nom": user.get("nom"),
        "prenom": user.get("prenom"),
        "role": user.get("role", "commercial"),
        "exp": datetime.now(timezone.utc) + timedelta(hours=settings.ANALYTIQUES_JWT_EXPIRES_HOURS),
    }
    return jwt.encode(payload, settings.ANALYTIQUES_JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, settings.ANALYTIQUES_JWT_SECRET, algorithms=[JWT_ALGORITHM])
