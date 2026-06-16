import json
import os

DATA_FILE = "companies.json"


def _load() -> list:
    if not os.path.exists(DATA_FILE):
        return []
    with open(DATA_FILE, "r") as f:
        return json.load(f)


def _save(companies: list) -> None:
    with open(DATA_FILE, "w") as f:
        json.dump(companies, f, indent=2)


def add_company(name: str) -> dict:
    companies = _load()
    company = {"id": len(companies) + 1, "name": name}
    companies.append(company)
    _save(companies)
    return company


def get_all_companies() -> list:
    return _load()
