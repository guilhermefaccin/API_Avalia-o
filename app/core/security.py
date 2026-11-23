
from datetime import datetime, timedelta, timezone

import jwt
from jwt.exceptions import InvalidTokenError
from passlib.context import CryptContext

from config.Config import settings


pwd_context = CryptContext(
    schemes=["argon2"],
    deprecated="auto",
)


def criptografar_senha(senha: str) -> str:
    return pwd_context.hash(senha)


def verifica_senha(senha_plana: str, senha_banco: str) -> bool:
    return pwd_context.verify(senha_plana, senha_banco)


def criar_token(
    id_usuario: str,
    Usuario_Status: list[str],
) -> str:
    agora = datetime.now(timezone.utc)
    vence_em = agora + timedelta(
        minutes=settings.JWT_ACCESS_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(id_usuario),
        "iat": agora,
        "exp": vence_em,
        "Usuario_Status": Usuario_Status,
        "iss": settings.JWT_ISSUER,
    }

    token = jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    return token


def decodificar_token(token: str) -> dict:
    return jwt.decode(
        token,
        settings.JWT_SECRET_KEY,
        algorithms=[settings.JWT_ALGORITHM],
        issuer=settings.JWT_ISSUER,
        options={
            "require": ["sub", "exp", "iat", "iss"],
        },
    )


def verificar_token(token: str) -> dict | None:
    try:
        return decodificar_token(token)
    except InvalidTokenError:
        return None
