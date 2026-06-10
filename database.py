import os
import json
import uuid
from datetime import datetime
from pymongo import MongoClient, DESCENDING
from pymongo.collection import Collection

_client = None
_db     = None

def get_db():
    global _client, _db
    if _db is None:
        uri = os.getenv("MONGODB_URI")
        if not uri:
            raise RuntimeError("MONGODB_URI not set!")
        _client = MongoClient(uri)
        _db     = _client["marketplace"]
    return _db

def sellers_col()    -> Collection: return get_db()["sellers"]
def strategies_col() -> Collection: return get_db()["strategies"]
def clicks_col()     -> Collection: return get_db()["clicks"]
def products_col()   -> Collection: return get_db()["products"]

def create_indexes():
    sellers_col().create_index("id", unique=True)
    strategies_col().create_index("strategy_id", unique=True)
    strategies_col().create_index("seller_id")
    strategies_col().create_index("supported")
    strategies_col().create_index("active")
    clicks_col().create_index("seller_id")
    clicks_col().create_index("user_id")
    clicks_col().create_index("session_id")
    clicks_col().create_index([("timestamp", DESCENDING)])
    products_col().create_index("id", unique=True)
    products_col().create_index("seller_id")
    products_col().create_index("category")
    products_col().create_index("subcategory")

def seed_sellers():
    BASE      = os.path.dirname(__file__)
    sellers_f = os.path.join(BASE, "data/sellers.json")
    if not os.path.exists(sellers_f):
        print("No sellers.json found, skipping seed")
        return
    with open(sellers_f) as f:
        sellers = json.load(f)
    inserted = 0
    updated  = 0
    for s in sellers:
        existing = sellers_col().find_one({"id": s["id"]})
        if not existing:
            s["created_at"] = datetime.utcnow().isoformat()
            inserted += 1
        else:
            updated += 1
        sellers_col().update_one({"id": s["id"]}, {"$set": s}, upsert=True)
    print(f"Sellers synced — {inserted} inserted, {updated} updated, 0 deleted")

def seed_products():
    BASE       = os.path.dirname(__file__)
    products_f = os.path.join(BASE, "data/products.json")
    if not os.path.exists(products_f):
        print("No products.json found, skipping seed")
        return
    with open(products_f) as f:
        products = json.load(f)
    inserted = 0
    updated  = 0
    for p in products:
        existing = products_col().find_one({"id": p["id"]})
        if not existing:
            p["created_at"] = datetime.utcnow().isoformat()
            inserted += 1
        else:
            updated += 1
        products_col().update_one({"id": p["id"]}, {"$set": p}, upsert=True)
    print(f"Products synced — {inserted} inserted, {updated} updated, 0 deleted")

# SELLERS
def get_all_sellers() -> list:
    return list(sellers_col().find({}, {"_id": 0}))

def get_seller_by_id(seller_id: str) -> dict:
    return sellers_col().find_one({"id": seller_id}, {"_id": 0})

# STRATEGIES
def save_strategy(seller_id: str, config: dict, original_input: str) -> str:
    strategy_id = f"st_{str(uuid.uuid4())[:8]}"
    doc = {
        "strategy_id"   : strategy_id,
        "seller_id"     : seller_id,
        "config"        : config,
        "supported"     : not config.get("unsupported", False),
        "active"        : True,
        "original_input": original_input,
        "saved_at"      : datetime.utcnow().isoformat(),
    }
    strategies_col().insert_one(doc)
    return strategy_id

def get_strategies_for_seller(seller_id: str) -> list:
    return list(strategies_col().find(
        {"seller_id": seller_id, "active": {"$ne": False}},
        {"_id": 0}
    ))

def get_strategy_by_id(strategy_id: str) -> dict:
    return strategies_col().find_one({"strategy_id": strategy_id}, {"_id": 0})

def soft_delete_strategy(strategy_id: str) -> bool:
    result = strategies_col().update_one(
        {"strategy_id": strategy_id},
        {"$set": {"active": False, "deleted_at": datetime.utcnow().isoformat()}}
    )
    return result.modified_count > 0

def reactivate_strategy(strategy_id: str) -> bool:
    result = strategies_col().update_one(
        {"strategy_id": strategy_id},
        {"$set": {"active": True}, "$unset": {"deleted_at": ""}}
    )
    return result.modified_count > 0

def get_all_strategies() -> list:
    return list(strategies_col().find({"active": {"$ne": False}}, {"_id": 0}))

def get_unsupported_strategies() -> list:
    return list(strategies_col().find(
        {"supported": False, "active": {"$ne": False}},
        {"_id": 0}
    ))

def get_active_seller_ids() -> list:
    docs = strategies_col().find(
        {"supported": True, "active": {"$ne": False}},
        {"seller_id": 1}
    )
    return list(set(d["seller_id"] for d in docs))

# CLICKS
def save_click(event: dict):
    clicks_col().insert_one({**event, "_id": event["id"]})

def get_click_stats() -> dict:
    pipeline_actions = [
        {"$group": {"_id": "$action", "count": {"$sum": 1}}},
        {"$sort" : {"count": DESCENDING}}
    ]
    pipeline_sellers = [
        {"$match": {"action": "click"}},
        {"$group": {"_id": "$seller_id", "count": {"$sum": 1}}},
        {"$sort" : {"count": DESCENDING}},
        {"$limit": 5}
    ]
    pipeline_queries = [
        {"$group": {"_id": "$query", "count": {"$sum": 1}}},
        {"$sort" : {"count": DESCENDING}},
        {"$limit": 5}
    ]
    actions = {d["_id"]: d["count"] for d in clicks_col().aggregate(pipeline_actions)}
    sellers = [(d["_id"], d["count"]) for d in clicks_col().aggregate(pipeline_sellers)]
    queries = [(d["_id"], d["count"]) for d in clicks_col().aggregate(pipeline_queries)]
    return {
        "total_events": clicks_col().count_documents({}),
        "actions"     : actions,
        "top_sellers" : sellers,
        "top_queries" : queries,
    }

# PRODUCTS
def get_all_products() -> list:
    return list(products_col().find({"active": True}, {"_id": 0}))

def get_products_by_seller(seller_id: str) -> list:
    return list(products_col().find({"seller_id": seller_id, "active": True}, {"_id": 0}))

def get_products_by_category(category: str) -> list:
    return list(products_col().find({"category": category, "active": True}, {"_id": 0}))

def get_products_by_category_and_seller(category: str, seller_id: str) -> list:
    return list(products_col().find(
        {"category": category, "seller_id": seller_id, "active": True},
        {"_id": 0}
    ))

def search_products(query: str, category: str = None) -> list:
    if category:
        return list(products_col().find({"category": category, "active": True}, {"_id": 0}))
    # Split query into words so "casual shirt" matches "casual shirts" category
    words   = query.strip().split()
    pattern = "|".join(words)  # "casual|shirt" matches either word
    return list(products_col().find({
        "active": True,
        "$or": [
            {"name"       : {"$regex": pattern, "$options": "i"}},
            {"description": {"$regex": pattern, "$options": "i"}},
            {"category"   : {"$regex": pattern, "$options": "i"}},
            {"subcategory": {"$regex": pattern, "$options": "i"}},
        ]
    }, {"_id": 0}))

def get_categories() -> list:
    return products_col().distinct("category")

def get_subcategories(category: str) -> list:
    return products_col().distinct("subcategory", {"category": category})

# ─────────────────────────────────────────
# USERS COLLECTION
# ─────────────────────────────────────────
def users_col() -> Collection: return get_db()["users"]

def create_user_indexes():
    users_col().create_index("email", unique=True)

# ─────────────────────────────────────────
# USER AUTH
# ─────────────────────────────────────────
def create_user(email: str, hashed_password: str, name: str) -> dict:
    doc = {
        "id"          : f"u_{str(uuid.uuid4())[:8]}",
        "email"       : email,
        "password"    : hashed_password,
        "name"        : name,
        "role"        : "user",
        "total_orders": 0,
        "avg_spend"   : 0.0,
        "created_at"  : datetime.utcnow().isoformat(),
    }
    users_col().insert_one(doc)
    # Remove both _id and password before returning
    return {k: v for k, v in doc.items() if k not in ("password", "_id")}

def get_user_by_email(email: str) -> dict:
    return users_col().find_one({"email": email}, {"_id": 0})

def get_user_by_id(user_id: str) -> dict:
    return users_col().find_one(
        {"id": user_id},
        {"_id": 0, "password": 0}
    )

# ─────────────────────────────────────────
# SELLER AUTH
# ─────────────────────────────────────────
def create_seller_account(email: str, hashed_password: str, seller_id: str) -> dict:
    doc = {
        "email"     : email,
        "password"  : hashed_password,
        "seller_id" : seller_id,
        "role"      : "seller",
        "created_at": datetime.utcnow().isoformat(),
    }
    users_col().insert_one(doc)
    return {k: v for k, v in doc.items() if k not in ("password", "_id")}

def get_seller_account_by_email(email: str) -> dict:
    return users_col().find_one(
        {"email": email, "role": "seller"},
        {"_id": 0}
    )
