"""Every route of the API needs an access token, except the public ones listed here.

The routes come from the app itself: a new route is checked as soon as it exists, and
forgetting its authentication dependency fails here.
"""

import re

import httpx2
import pytest

from app.main import app
from tests.prism import API_PREFIX, assert_contract

# Operations the contract declares `security: []`.
PUBLIC_OPERATIONS = {"createRegistrationRequest", "login", "refreshToken"}


def _protected_operations() -> list[tuple[str, str, str]]:
    """(method, path without the API prefix, operationId) of every protected route."""
    operations = []
    for path, methods in app.openapi()["paths"].items():
        if not path.startswith(API_PREFIX + "/"):
            continue  # / and /health, outside the contract
        for method, operation in methods.items():
            if operation["operationId"] not in PUBLIC_OPERATIONS:
                operations.append(
                    (method.upper(), path.removeprefix(API_PREFIX), operation["operationId"])
                )
    return operations


PROTECTED_OPERATIONS = _protected_operations()


def test_public_operations_exist():
    """The allowlist names real operations (a renamed one would silently be skipped)."""
    operation_ids = {
        operation["operationId"]
        for methods in app.openapi()["paths"].values()
        for operation in methods.values()
    }
    assert operation_ids >= PUBLIC_OPERATIONS


@pytest.mark.parametrize(
    ("method", "path"),
    [(method, path) for method, path, _ in PROTECTED_OPERATIONS],
    ids=[operation_id for _, _, operation_id in PROTECTED_OPERATIONS],
)
def test_route_requires_an_access_token(api: httpx2.Client, method: str, path: str):
    """No token, no body, an unknown id: 401 first.

    Authentication is checked before the body is validated and before the resource is
    looked up, so that nobody can probe the API without logging in.
    """
    response = api.request(method, re.sub(r"\{\w+\}", "999", path))

    assert_contract(response, invalid_request=True)
    assert response.status_code == 401
    assert response.json()["code"] == "unauthorized"
    assert response.headers["WWW-Authenticate"] == "Bearer"
