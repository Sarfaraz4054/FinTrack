from decimal import Decimal

import pytest

from app.services.budget_service import budget_status
from app.services.goal_service import goal_progress
from app.tests.helpers import add_tx, category_id


@pytest.mark.parametrize(
    "spent, amount, expected",
    [
        (0, 1000, (0.0, "safe")),
        (799, 1000, (79.9, "safe")),
        (800, 1000, (80.0, "warning")),
        (999, 1000, (99.9, "warning")),
        (1000, 1000, (100.0, "exceeded")),
        (1500, 1000, (150.0, "exceeded")),
    ],
)
def test_budget_status_thresholds(spent, amount, expected):
    assert budget_status(Decimal(spent), Decimal(amount)) == expected


def test_goal_progress_math():
    assert goal_progress(Decimal(200), Decimal(50)) == (25.0, Decimal(150))
    assert goal_progress(Decimal(100), Decimal(150)) == (100.0, Decimal(0))  # capped


def seed_month(client):
    add_tx(client, title="Pay", amount="50000", type="income",
           category_id=category_id(client, "Salary"), transaction_date="2026-12-01")
    add_tx(client, title="Rent", amount="12000", category_id=category_id(client, "Rent"),
           transaction_date="2026-12-02")
    add_tx(client, title="Groceries", amount="8000", transaction_date="2026-12-03")
    add_tx(client, title="Old bill", amount="3000", transaction_date="2026-11-10")


def test_dashboard_summary_is_calculated_from_real_data(client):
    seed_month(client)
    s = client.get("/dashboard/summary", params={"year": 2026, "month": 12}).json()
    assert s["income"] == 50000
    assert s["expenses"] == 20000
    assert s["savings"] == 30000
    assert s["savings_rate"] == 60.0
    assert s["total_balance"] == 27000  # 50000 - 20000 - 3000 from November


def test_category_breakdown_and_overview(client):
    seed_month(client)
    breakdown = client.get("/dashboard/category-breakdown",
                           params={"type": "expense", "year": 2026, "month": 12}).json()
    assert [i["name"] for i in breakdown["items"]] == ["Rent", "Food"]
    assert breakdown["items"][0]["percent"] == 60.0
    overview = client.get("/dashboard/monthly-overview",
                          params={"months": 3, "year": 2026, "month": 12}).json()["months"]
    assert len(overview) == 3
    assert overview[1]["balance"] == -3000  # November: only the old bill
    assert overview[2]["label"] == "Dec 2026"
    assert overview[2]["balance"] == 27000


def test_dashboard_only_counts_own_data(client, other_client):
    seed_month(client)
    s = other_client.get("/dashboard/summary", params={"year": 2026, "month": 12}).json()
    assert s["income"] == 0 and s["expenses"] == 0 and s["total_balance"] == 0


def test_yearly_report_and_csv_export(client):
    seed_month(client)
    add_tx(client, title="=cmd|' /C calc'!A0", amount="10", transaction_date="2026-12-05")
    yearly = client.get("/reports/yearly", params={"year": 2026}).json()
    assert len(yearly["months"]) == 12
    assert yearly["months"][11]["income"] == 50000
    res = client.get("/reports/export")
    assert res.status_code == 200
    assert "text/csv" in res.headers["content-type"]
    assert "Groceries" in res.text
    assert "'=cmd" in res.text  # formula injection is neutralised


def test_budget_lifecycle(client):
    food = category_id(client, "Food")
    payload = {"amount": "1000", "month": 12, "year": 2026, "category_id": food}
    assert client.post("/budgets", json=payload).status_code == 201
    assert client.post("/budgets", json=payload).status_code == 409  # duplicate

    add_tx(client, amount="900", transaction_date="2026-12-10")
    budget = client.get("/budgets", params={"month": 12, "year": 2026}).json()[0]
    assert budget["spent"] == 900 and budget["percent_spent"] == 90.0 and budget["status"] == "warning"

    add_tx(client, amount="200", transaction_date="2026-12-11")
    budget = client.get("/budgets", params={"month": 12, "year": 2026}).json()[0]
    assert budget["status"] == "exceeded" and budget["remaining"] == -100


def test_budget_must_use_expense_category(client):
    salary = category_id(client, "Salary")
    res = client.post("/budgets", json={"amount": "1000", "month": 12, "year": 2026, "category_id": salary})
    assert res.status_code == 400


def test_savings_goal_contributions(client):
    goal = client.post("/goals", json={"name": "Laptop", "target_amount": "100000",
                                       "current_amount": "10000"}).json()
    assert goal["percent_complete"] == 10.0
    res = client.post(f"/goals/{goal['id']}/contributions", json={"amount": "5000"})
    assert res.status_code == 201
    body = res.json()
    assert body["current_amount"] == 15000
    assert body["percent_complete"] == 15.0
    assert body["remaining_amount"] == 85000
    assert client.post(f"/goals/{goal['id']}/contributions", json={"amount": "0"}).status_code == 422
    assert len(client.get(f"/goals/{goal['id']}").json()["contributions"]) == 1


def test_goals_are_private(client, other_client):
    goal_id = client.post("/goals", json={"name": "Trip", "target_amount": "5000"}).json()["id"]
    assert other_client.get(f"/goals/{goal_id}").status_code == 404
    assert other_client.post(f"/goals/{goal_id}/contributions", json={"amount": "10"}).status_code == 404
    assert other_client.delete(f"/goals/{goal_id}").status_code == 404
