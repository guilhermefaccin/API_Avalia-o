
from entidades.models import Usuario
from sqlmodel import Session, select
from core.security import verifica_senha, criar_token


def fazer_login(db: Session, username: str, password: str):
    usuario = db.exec(
        select(Usuario).where(Usuario.email == username)
    ).first()

    senha_ok = (
        usuario is not None
        and usuario.senha is not None
        and verifica_senha(password, usuario.senha)
    )

    if not senha_ok:
        raise ValueError("Credenciais inválidas.")

    token = criar_token(
        str(usuario.id_usuario),
        Usuario_Status=[usuario.perfil.value],
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "perfil": usuario.perfil.value,
    }
