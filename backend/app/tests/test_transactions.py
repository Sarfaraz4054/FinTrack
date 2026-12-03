import pytest

from app.tests.helpers import add_tx, category_id


def test_create_transaction(client):
    res = add_tx(client)
    assert res.status_code == 201
    body = res.json()
    assert body["amount"] == 250.5
    assert body["category"]["name"] == "Food"


@pytest.mark.parametrize(
    "override",
    [
        {"amount": "-5"},
        {"amount": "0"},
        {"amount": "1.234"},
        {"title": ""},
        {"type": "transfer"},
        {"transaction_date": "not-a-date"},
    ],
)
def test_invalid_transaction_is_rejected(client, override):
    assert add_tx(client, **override).status_code == 422


def test_category_must_match_type(client):
    res = add_tx(client, category_id=category_id(client, "Salary"))  # income category, expense type
    assert res.status_code == 400


def test_update_transaction(client):
    tx_id = add_tx(client).json()["id"]
    payload = {
        "title": "Dinner", "amount": "400", "type": "expense",
        "category_id": category_id(client, "Food"), "description": None,
        "transaction_date": "2026-12-02", "payment_method": "card",
    }
    res = client.put(f"/transactions/{tx_id}", json=payload)
    assert res.status_code == 200
    assert res.json()["title"] == "Dinner"
    assert res.json()["amount"] == 400


def test_delete_transaction(client):
    tx_id = add_tx(client).json()["id"]
    assert client.delete(f"/transactions/{tx_id}").status_code == 204
    assert client.get(f"/transactions/{tx_id}").status_code == 404


def test_user_cannot_touch_another_users_transaction(client, other_client):
    tx_id = add_tx(client).json()["id"]
    payload = {
        "title": "Hacked", "amount": "1", "type": "expense",
        "category_id": category_id(other_client, "Food"), "transaction_date": "2026-12-01",
    }
    assert other_client.get(f"/transactions/{tx_id}").status_code == 404
    assert other_client.put(f"/transactions/{tx_id}", json=payload).status_code == 404
    assert other_client.delete(f"/transactions/{tx_id}").status_code == 404
    assert other_client.get("/transactions").json()["total"] == 0
    # the owner's data is untouched
    assert client.get(f"/transactions/{tx_id}").json()["title"] == "Lunch"


def test_cannot_use_another_users_category(client, other_client):
    res = add_tx(other_client, category_id=category_id(client, "Food"))
    assert res.status_code == 400


def test_search_filter_sort_pagination(client):
    salary = category_id(client, "Salary")
    add_tx(client, title="Coffee", amount="100", transaction_date="2026-12-01")
    add_tx(client, title="Groceries", amount="900", transaction_date="2026-12-03", description="Weekly shop")
    add_tx(client, title="Pizza", amount="500", transaction_date="2026-11-20")
    add_tx(client, title="Pay", amount="50000", type="income", category_id=salary,
           transaction_date="2026-12-01")

    def get(**params):
        return client.get("/transactions", params=params).json()

    assert get()["total"] == 4
    assert get(search="shop")["total"] == 1
    assert get(search="%")["total"] == 0  # wildcard characters are escaped
    assert get(type="income")["total"] == 1
    assert get(date_from="2026-12-01", date_to="2026-12-31")["total"] == 3
    assert get(type="expense", min_amount="200", max_amount="600")["total"] == 1
    assert get(sort="highest")["items"][0]["title"] == "Pay"
    assert get(sort="oldest")["items"][0]["title"] == "Pizza"
    page_two = get(page_size=2, page=2)
    assert len(page_two["items"]) == 2 and page_two["pages"] == 2 and page_two["total"] == 4
