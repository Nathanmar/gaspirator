"""POST /auth/logout: 204 (its 401 cases: tests/test_auth_required.py, tests/auth/test_me.py)."""

import httpx2
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_refresh_token
from app.models import RefreshToken
from tests.prism import assert_contract

LOGOUT_PATH = "/auth/logout"
REFRESH_PATH = "/auth/refresh"


def _bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _stored(db: Session, refresh_token: str) -> RefreshToken:
    return db.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_refresh_token(refresh_token))
    )


def _login(api: httpx2.Client, email: str) -> dict:
    response = api.post("/auth/login", json={"email": email, "password": "testPass1."})
    assert response.status_code == 200
    return response.json()


# ----- 204 -----


def test_logout(api: httpx2.Client, tokens: dict, db: Session):
    response = api.post(
        LOGOUT_PATH,
        json={"refresh_token": tokens["refresh_token"]},
        headers=_bearer(tokens["access_token"]),
    )

    assert_contract(response)
    assert response.status_code == 204
    assert response.content == b""
    assert _stored(db, tokens["refresh_token"]).revoked_at is not None


def test_logout_revokes_the_refresh_token(api: httpx2.Client, tokens: dict):
    api.post(
        LOGOUT_PATH,
        json={"refresh_token": tokens["refresh_token"]},
        headers=_bearer(tokens["access_token"]),
    )

    response = api.post(REFRESH_PATH, json={"refresh_token": tokens["refresh_token"]})

    assert response.status_code == 401


def test_logout_is_idempotent(api: httpx2.Client, tokens: dict):
    for _ in range(2):
        response = api.post(
            LOGOUT_PATH,
            json={"refresh_token": tokens["refresh_token"]},
            headers=_bearer(tokens["access_token"]),
        )
        assert_contract(response)
        assert response.status_code == 204


def test_logout_unknown_refresh_token(api: httpx2.Client, tokens: dict):
    response = api.post(
        LOGOUT_PATH,
        json={"refresh_token": "not-a-real-token"},
        headers=_bearer(tokens["access_token"]),
    )

    assert_contract(response)
    assert response.status_code == 204


def test_logout_keeps_other_users_sessions(
    api: httpx2.Client, tokens: dict, create_user, db: Session
):
    """A user cannot revoke the refresh token of someone else."""
    create_user(email="paul.martin@example.org")
    other_tokens = _login(api, "paul.martin@example.org")

    response = api.post(
        LOGOUT_PATH,
        json={"refresh_token": other_tokens["refresh_token"]},
        headers=_bearer(tokens["access_token"]),
    )

    assert_contract(response)
    assert response.status_code == 204
    assert _stored(db, other_tokens["refresh_token"]).revoked_at is None


def test_logout_keeps_other_sessions_of_the_user(api: httpx2.Client, tokens: dict, db: Session):
    other_device = _login(api, "marie.dupont@example.org")

    api.post(
        LOGOUT_PATH,
        json={"refresh_token": tokens["refresh_token"]},
        headers=_bearer(tokens["access_token"]),
    )

    assert _stored(db, other_device["refresh_token"]).revoked_at is None
