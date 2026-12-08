"""The whole journey through the API only, as the front end runs it: what one route writes,
the next ones read.

The other tests insert their data with fixtures; this one checks that the data created
by the API itself goes through every step: registration, approval, login, a lot, its
reservation and its pickup.
"""

from datetime import timedelta

import httpx2

from app.schemas import UserRole
from tests.lots.helpers import at, iso, today
from tests.prism import assert_contract


def _call(api: httpx2.Client, method: str, path: str, token: str | None = None, **kwargs):
    """Send the request, check it against the contract, return the JSON body (if any)."""
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    response = api.request(method, path, headers=headers, **kwargs)
    assert_contract(response)
    assert response.status_code < 300, response.text
    return response.json() if response.content else None


def _register_and_log_in(api: httpx2.Client, body: dict, admin_token: str) -> str:
    """Registration request, approved by the admin; the access token of its manager."""
    request = _call(api, "POST", "/registration-requests", json=body)
    _call(api, "POST", f"/admin/registration-requests/{request['id']}/approve", admin_token)
    account = body["account"]
    credentials = {"email": account["email"], "password": account["password"]}
    return _call(api, "POST", "/auth/login", json=credentials)["access_token"]


def test_from_registration_to_pickup(
    api: httpx2.Client, create_user, registration: dict, association_registration: dict
):
    create_user(email="admin@gaspirator.fr", password="adminPass1.", role=UserRole.ADMIN)
    admin = {"email": "admin@gaspirator.fr", "password": "adminPass1."}
    admin_token = _call(api, "POST", "/auth/login", json=admin)["access_token"]

    # The supplier and the association register, are approved and log in.
    supplier_token = _register_and_log_in(api, registration, admin_token)
    association_token = _register_and_log_in(api, association_registration, admin_token)
    supplier = _call(api, "GET", "/me", supplier_token)["supplier"]
    assert supplier["name"] == registration["supplier"]["name"]
    assert _call(api, "GET", "/me", association_token)["association"] is not None

    # The supplier publishes a lot.
    tomorrow = today() + timedelta(days=1)
    lot = _call(
        api,
        "POST",
        "/lots",
        supplier_token,
        json={
            "title": "Hachis parmentier",
            "category": "prepared_meal",
            "quantity": 30,
            "unit": "portions",
            "divisible": True,
            "use_by_date": (tomorrow + timedelta(days=1)).isoformat(),
            "allergens": ["milk"],
            "storage": "refrigerated",
            "pickup_start": iso(at(tomorrow, 13)),
            "pickup_end": iso(at(tomorrow, 15)),
        },
    )
    assert lot["status"] == "available"
    assert _call(api, "GET", f"/lots/{lot['id']}", supplier_token) == lot
    assert _call(api, "GET", "/me/lots", supplier_token)["data"] == [lot]

    # The association finds it near its address and reserves all of it.
    found = _call(api, "GET", "/suppliers", association_token)["data"]
    assert [(entry["id"], entry["available_lots_count"]) for entry in found] == [
        (supplier["id"], 1)
    ]
    offered = _call(api, "GET", f"/suppliers/{supplier['id']}/lots", association_token)["data"]
    assert [entry["id"] for entry in offered] == [lot["id"]]
    reservation = _call(
        api,
        "POST",
        f"/lots/{lot['id']}/reservations",
        association_token,
        json={"quantity": 30, "pickup_at": iso(at(tomorrow, 14))},
    )
    assert _call(api, "GET", "/me/reservations", association_token)["data"] == [reservation]
    assert _call(api, "GET", f"/lots/{lot['id']}", association_token)["status"] == "reserved"

    # The supplier sees it, without the pickup code, and confirms the pickup with it.
    seen_by_supplier = {key: value for key, value in reservation.items() if key != "pickup_code"}
    listed = _call(api, "GET", f"/lots/{lot['id']}/reservations", supplier_token)["data"]
    assert listed == [seen_by_supplier]
    path = f"/reservations/{reservation['id']}"
    assert _call(api, "GET", path, supplier_token) == seen_by_supplier
    collected = _call(
        api,
        "POST",
        path + "/confirm",
        supplier_token,
        json={"pickup_code": reservation["pickup_code"]},
    )

    # Both see the pickup.
    assert _call(api, "GET", path, association_token)["collected_at"] == collected["collected_at"]
    assert _call(api, "GET", "/me/lots", supplier_token)["data"][0]["status"] == "collected"
