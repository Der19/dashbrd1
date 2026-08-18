import jwt
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from .security import decode_access_token


class AnalyticsUser:
    """Utilisateur MADJINDO3 issu du JWT - pas une instance AUTH_USER_MODEL."""

    is_authenticated = True

    def __init__(self, claims: dict):
        self.id = claims.get("sub")
        self.email = claims.get("email")
        self.nom = claims.get("nom")
        self.prenom = claims.get("prenom")
        self.role = claims.get("role")

    def __str__(self):
        return self.email or f"user#{self.id}"


class AnalyticsJWTAuthentication(BaseAuthentication):
    """Authentification Bearer JWT propre au module Analytiques."""

    keyword = "Bearer"

    def authenticate(self, request):
        header = request.META.get("HTTP_AUTHORIZATION", "")
        if not header.startswith(f"{self.keyword} "):
            return None
        token = header[len(self.keyword) + 1:].strip()
        if not token:
            return None
        try:
            claims = decode_access_token(token)
        except jwt.ExpiredSignatureError:
            raise AuthenticationFailed("Session expiree, reconnectez-vous.")
        except jwt.InvalidTokenError:
            raise AuthenticationFailed("Token invalide.")
        return (AnalyticsUser(claims), token)

    def authenticate_header(self, request):
        # Sans cette methode, DRF renvoie 403 (pas 401) quand aucun token
        # n'est fourni - le frontend (biClient.js) reagit specifiquement au
        # 401 pour effacer un token perime.
        return self.keyword
