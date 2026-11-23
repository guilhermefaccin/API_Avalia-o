
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session

from dependencies.dependencies import database
from entidades.models import UsuarioLogin
from controllers.Authcontroller import fazer_login

auth_router = APIRouter()


@auth_router.post("/auth/login")
def usuario_login(
    credenciais: UsuarioLogin,
    db: Session = Depends(database.get_db),
):
    try:
        return fazer_login(
            db,
            credenciais.email,
            credenciais.senha,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )
