from dotenv import load_dotenv
load_dotenv()

from engines.auth import hash_password, verify_password, create_token, decode_token
from database import ( 
    get_db,
    create_indexes, seed_sellers, seed_products,
    get_all_sellers, get_seller_by_id,
    save_strategy, get_strategies_for_seller,
    get_strategy_by_id, get_all_strategies,
    get_unsupported_strategies, get_active_seller_ids,
    save_click, get_click_stats,
    soft_delete_strategy, reactivate_strategy,
    get_all_products, get_products_by_seller,
    get_products_by_category, search_products,
    get_categories, get_subcategories,
    create_user, get_user_by_email, get_user_by_id,
    create_seller_account, get_seller_account_by_email,
    users_col, create_user_indexes,
    products_col,    
)

import os
import uuid
from datetime import datetime
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq

from engines.strategy import parse_strategy, check_eligibility
from engines.intent   import infer_intent
from engines.ranker   import train_model, rank_sellers
from database import (
    create_indexes, seed_sellers, seed_products,
    get_all_sellers, get_seller_by_id,
    save_strategy, get_strategies_for_seller,
    get_strategy_by_id, get_all_strategies,
    get_unsupported_strategies, get_active_seller_ids,
    save_click, get_click_stats,
    soft_delete_strategy, reactivate_strategy,
    get_all_products, get_products_by_seller,
    get_products_by_category, search_products,
    get_categories, get_subcategories,
)


class AppState:
    model = None
    groq  = None

state = AppState()

@asynccontextmanager
async def lifespan(app: FastAPI):
    if not os.getenv("GROQ_API_KEY"):
        raise RuntimeError("GROQ_API_KEY not set!")
    if not os.getenv("MONGODB_URI"):
        raise RuntimeError("MONGODB_URI not set!")

    state.groq   = Groq(api_key=os.getenv("GROQ_API_KEY"))
    create_indexes()
    create_user_indexes()   
    seed_sellers()

    sellers     = get_all_sellers()
    state.model = train_model(sellers)
    seed_products()

    print(f"✅ MongoDB connected")
    print(f"✅ {len(sellers)} sellers loaded")
    print(f"✅ XGBoost model trained")
    print(f"✅ Groq client ready")
    print(f"✅ Server ready!")
    yield

app = FastAPI(
    title="Marketplace API",
    description="Hyperlocal clothing marketplace with AI-powered ranking",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────
# SCHEMAS
# ─────────────────────────────────────────
class StrategyRequest(BaseModel):
    seller_id: str
    strategy : str

class SearchRequest(BaseModel):
    query        : str
    user_id      : Optional[str]   = None
    session_id   : Optional[str]   = None
    distance_km  : Optional[float] = 2.0
    total_orders : Optional[int]   = 0
    avg_spend    : Optional[float] = 0.0
    category     : Optional[str]   = None


class TrackRequest(BaseModel):
    user_id    : Optional[str] = None
    session_id : Optional[str] = None
    query      : str
    seller_id  : str
    position   : int
    action     : str
    time_spent : Optional[int] = 0

security = HTTPBearer()

# ─────────────────────────────────────────
# AUTH HELPER
# ─────────────────────────────────────────
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    data  = decode_token(token)
    if not data:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return data

# ─────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────
@app.get("/")
def root():
    sellers = get_all_sellers()
    return {
        "name"   : "Marketplace API v1",
        "status" : "running",
        "sellers": len(sellers),
        "routes" : ["/sellers", "/search", "/strategy", "/track", "/analytics"]
    }

# ── SELLERS ──
@app.get("/sellers")
def get_sellers():
    sellers = get_all_sellers()
    return {"count": len(sellers), "sellers": sellers}

@app.get("/sellers/{seller_id}")
def get_seller(seller_id: str):
    seller = get_seller_by_id(seller_id)
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
    return {
        "seller"    : seller,
        "strategies": get_strategies_for_seller(seller_id)
    }

# ── CREATE STRATEGY ──
@app.post("/strategy")
async def set_strategy(req: StrategyRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can set strategies")

    # Seller can only set strategy for themselves
    if current_user["seller_id"] != req.seller_id:
        raise HTTPException(status_code=403, detail="You can only set strategy for your own store")

    seller = get_seller_by_id(req.seller_id)
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")

    try:
        config = parse_strategy(req.strategy, state.groq)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM parsing failed: {str(e)}")

    # Cap discount at 80%
    if not config.get("unsupported") and config.get("discount_pct", 0) > 80:
        return {
            "success": False,
            "message": "Maximum discount allowed is 80%. Please set a realistic discount."
        }

    strategy_id = save_strategy(req.seller_id, config, req.strategy)

    if config.get("unsupported"):
        return {
            "success"    : False,
            "supported"  : False,
            "saved"      : True,
            "strategy_id": strategy_id,
            "reason"     : config.get("unsupported_reason", "Feature not supported yet"),
            "message"    : "This feature is not available yet but we have noted your request. We will notify you when it launches!"
        }

    return {
        "success"    : True,
        "supported"  : True,
        "strategy_id": strategy_id,
        "seller_id"  : req.seller_id,
        "seller_name": seller["name"],
        "parsed"     : config
    }

# ── GET ALL STRATEGIES FOR SELLER ──
@app.get("/strategy/{seller_id}")
def get_seller_strategies(seller_id: str):
    strategies = get_strategies_for_seller(seller_id)
    if not strategies:
        return {"seller_id": seller_id, "strategies": [], "message": "No active strategies"}
    return {"seller_id": seller_id, "count": len(strategies), "strategies": strategies}

# ── DELETE SPECIFIC STRATEGY ──
@app.delete("/strategy/{strategy_id}")
def delete_strategy(strategy_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can delete strategies")

    doc = get_strategy_by_id(strategy_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Strategy not found")

    # Only owner can delete
    if doc["seller_id"] != current_user["seller_id"]:
        raise HTTPException(status_code=403, detail="You can only delete your own strategies")

# ── REACTIVATE SPECIFIC STRATEGY ──
@app.patch("/strategy/{strategy_id}/reactivate")
def reactivate_seller_strategy(strategy_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can reactivate strategies")

    doc = get_strategy_by_id(strategy_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Strategy not found")

    # Only owner can reactivate
    if doc["seller_id"] != current_user["seller_id"]:
        raise HTTPException(status_code=403, detail="You can only reactivate your own strategies")

# ── SEARCH ──
@app.post("/search")
async def search(req: SearchRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    session_id = req.session_id or str(uuid.uuid4())
    user_id    = req.user_id    or f"anon_{str(uuid.uuid4())[:8]}"

    # Step 1 — Infer intent
    try:
        intent = infer_intent(req.query, state.groq)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Intent inference failed: {str(e)}")

    # Step 2 — Find matching products
    products = search_products(req.query, req.category)
    if not products:
        return {
            "session_id"  : session_id,
            "user_id"     : user_id,
            "query"       : req.query,
            "intent"      : intent,
            "result_count": 0,
            "results"     : [],
            "message"     : "No products found"
        }

    # Step 3 — Rank sellers via XGBoost
    sellers     = get_all_sellers()
    ranked      = rank_sellers(intent, sellers, state.model)
    seller_rank = {s["id"]: s["base_score"] for s in ranked}

    # Step 4 — Build user profile
    user_profile = {
        "distance_km" : req.distance_km,
        "total_orders": req.total_orders,
        "avg_spend"   : req.avg_spend,
        "is_new"      : req.total_orders == 0,
    }

    # Step 5 — Group products by seller + apply strategies
    seller_map = {s["id"]: s for s in sellers}
    groups     = {}

    for product in products:
        sid = product["seller_id"]
        if sid not in groups:
            groups[sid] = {"products": []}
        groups[sid]["products"].append(product)

    results = []
    for sid, group in groups.items():
        seller      = seller_map.get(sid, {})
        base_score  = seller_rank.get(sid, 0)
        final_score = base_score
        discount_shown      = seller.get("discount_pct", 0)
        badge               = None
        badge_type          = None
        strategy_note       = None
        applied_strategy_id = None

        # Find best matching strategy
        strategies = get_strategies_for_seller(sid)
        best_boost    = 0
        best_strategy = None

        for strat in strategies:
            config = strat["config"]
            if config.get("unsupported"):
                continue
            eligible, _ = check_eligibility(user_profile, config)
            if eligible:
                boost = config.get("discount_pct", 0) / 20
                if boost > best_boost:
                    best_boost    = boost
                    best_strategy = strat

        if best_strategy:
            config              = best_strategy["config"]
            final_score        += best_boost
            discount_shown      = config["discount_pct"]
            badge               = f"{config['discount_pct']}% OFF"
            badge_type          = "discount"
            strategy_note       = config.get("reason")
            applied_strategy_id = best_strategy["strategy_id"]

        review_str = (
            f"{seller.get('avg_review')} stars ({seller.get('review_count')} reviews)"
            if seller.get("review_count", 0) > 0 else "New seller"
        )

        results.append({
            "seller_id"          : sid,
            "seller_name"        : seller.get("name"),
            "area"               : seller.get("location", {}).get("area"),
            "distance_km"        : seller.get("distance_km"),
            "delivery_days"      : seller.get("delivery_days"),
            "reviews"            : review_str,
            "avg_review"         : seller.get("avg_review"),
            "review_count"       : seller.get("review_count"),
            "is_new"             : seller.get("is_new"),
            "price_range"        : seller.get("price_range"),
            "discount_pct"       : discount_shown,
            "base_score"         : round(base_score, 4),
            "final_score"        : round(final_score, 4),
            "badge"              : badge,
            "badge_type"         : badge_type,
            "strategy_note"      : strategy_note,
            "applied_strategy_id": applied_strategy_id,
            "products"           : sorted(
                group["products"],
                key=lambda p: p.get("rating", 0),
                reverse=True
            ),
            "product_count"      : len(group["products"]),
        })

    results.sort(key=lambda x: x["final_score"], reverse=True)

    return {
        "session_id"  : session_id,
        "user_id"     : user_id,
        "query"       : req.query,
        "intent"      : intent,
        "result_count": len(results),
        "results"     : results,
    }

# ── TRACK ──
@app.post("/track")
def track(req: TrackRequest):
    event = {
        "id"        : str(uuid.uuid4()),
        "timestamp" : datetime.utcnow().isoformat(),
        "user_id"   : req.user_id    or "anon",
        "session_id": req.session_id or "unknown",
        "query"     : req.query,
        "seller_id" : req.seller_id,
        "position"  : req.position,
        "action"    : req.action,
        "time_spent": req.time_spent,
    }
    save_click(event)
    return {"success": True, "event_id": event["id"]}

# ── ANALYTICS ──
@app.get("/analytics")
def analytics():
    stats      = get_click_stats()
    active     = get_active_seller_ids()
    strategies = get_all_strategies()
    return {
        **stats,
        "active_strategies"     : active,
        "total_strategies_saved": len(strategies),
    }

# ── UNSUPPORTED DEMAND ──
@app.get("/analytics/unsupported")
def unsupported_demand():
    from collections import Counter
    unsupported = get_unsupported_strategies()
    reasons     = Counter(
        s["config"].get("unsupported_reason", "unknown")
        for s in unsupported
    )
    return {
        "total_unsupported": len(unsupported),
        "feature_demand"   : reasons.most_common(),
        "requests"         : [
            {
                "strategy_id"   : s["strategy_id"],
                "seller_id"     : s["seller_id"],
                "original_input": s["original_input"],
                "reason"        : s["config"].get("unsupported_reason"),
                "saved_at"      : s["saved_at"],
            }
            for s in unsupported
        ]
    }

# ── PRODUCTS ──
@app.get("/products")
def get_products():
    products = get_all_products()
    return {"count": len(products), "products": products}

@app.get("/products/categories")
def get_product_categories():
    categories = get_categories()
    result = {}
    for cat in categories:
        result[cat] = get_subcategories(cat)
    return {"categories": result}

@app.get("/products/category/{category}")
def get_by_category(category: str):
    products = get_products_by_category(category)
    if not products:
        raise HTTPException(status_code=404, detail="No products found in this category")
    return {"category": category, "count": len(products), "products": products}

@app.get("/products/seller/{seller_id}")
def get_seller_products(seller_id: str):
    seller = get_seller_by_id(seller_id)
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")
    products = get_products_by_seller(seller_id)
    return {
        "seller_id"  : seller_id,
        "seller_name": seller["name"],
        "count"      : len(products),
        "products"   : products
    }

@app.post("/admin/seed-products")
def manual_seed_products():
    from database import seed_products
    seed_products()
    from database import get_all_products
    count = len(get_all_products())
    return {"success": True, "products_in_db": count}



@app.get("/products/{product_id}")
def get_product(product_id: str):
    from database import products_col
    product = products_col().find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    seller = get_seller_by_id(product["seller_id"])
    strategies = get_strategies_for_seller(product["seller_id"])
    active_strategies = [
        s for s in strategies
        if not s["config"].get("unsupported")
    ]
    return {
        "product"   : product,
        "seller"    : seller,
        "strategies": active_strategies
    }



# ─────────────────────────────────────────
# AUTH SCHEMAS
# ─────────────────────────────────────────
class UserRegister(BaseModel):
    name    : str
    email   : str
    password: str

class UserLogin(BaseModel):
    email   : str
    password: str

class SellerRegister(BaseModel):
    email      : str
    password   : str
    name       : str        # seller/owner name
    shop_name  : str        # store name
    area       : str        # location area
    phone      : str        # contact



# ─────────────────────────────────────────
# USER AUTH ROUTES
# ─────────────────────────────────────────
@app.post("/auth/user/register")
def user_register(req: UserRegister):
    existing = get_user_by_email(req.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(req.password)
    user   = create_user(req.email, hashed, req.name)
    token  = create_token({"user_id": user["id"], "role": "user"})
    return {"success": True, "token": token, "user": user}

@app.post("/auth/user/login")
def user_login(req: UserLogin):
    user = get_user_by_email(req.email)
    if not user or not verify_password(req.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token({"user_id": user["id"], "role": "user"})
    return {
        "success": True,
        "token"  : token,
        "user"   : {k: v for k, v in user.items() if k != "password"}
    }

# ─────────────────────────────────────────
# SELLER AUTH ROUTES
# ─────────────────────────────────────────
@app.post("/auth/seller/register")
def seller_register(req: SellerRegister):
    existing = get_seller_account_by_email(req.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Create new seller in sellers collection
    import uuid
    seller_id = f"s_{str(uuid.uuid4())[:6]}"
    new_seller = {
        "id"          : seller_id,
        "name"        : req.shop_name,
        "description" : f"Shop by {req.name}",
        "location"    : {"lat": 0, "lng": 0, "area": req.area},
        "distance_km" : 0,
        "discount_pct": 0,
        "avg_review"  : 0,
        "review_count": 0,
        "delivery_days": 2,
        "is_new"      : True,
        "price_range" : "medium",
        "categories"  : [],
        "active"      : True,
        "phone"       : req.phone,
        "owner_name"  : req.name,
        "created_at"  : datetime.utcnow().isoformat(),
    }
    from database import sellers_col
    sellers_col().insert_one({k: v for k, v in new_seller.items()})

    # Create auth account
    hashed  = hash_password(req.password)
    account = create_seller_account(req.email, hashed, seller_id)
    token   = create_token({"seller_id": seller_id, "role": "seller"})

    sellers     = get_all_sellers()
    state.model = train_model(sellers)

    return {
        "success"  : True,
        "token"    : token,
        "seller_id": seller_id,
        "seller"   : new_seller
    }
@app.post("/auth/seller/login")
def seller_login(req: UserLogin):
    account = get_seller_account_by_email(req.email)
    if not account or not verify_password(req.password, account["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    seller = get_seller_by_id(account["seller_id"])
    token  = create_token({"seller_id": account["seller_id"], "role": "seller"})
    return {"success": True, "token": token, "seller": seller}

# ─────────────────────────────────────────
# GET CURRENT USER PROFILE
# ─────────────────────────────────────────
@app.get("/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "seller":
        seller = get_seller_by_id(current_user["seller_id"])
        return {"role": "seller", "seller": seller}
    user = get_user_by_id(current_user["user_id"])
    return {"role": "user", "user": user}


class AddProduct(BaseModel):
    name        : str
    category    : str
    subcategory : str
    price       : float
    stock       : int
    description : str

@app.post("/products/add")
def add_product(req: AddProduct, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "seller":
        raise HTTPException(status_code=403, detail="Only sellers can add products")

    seller_id = current_user["seller_id"]
    seller    = get_seller_by_id(seller_id)
    if not seller:
        raise HTTPException(status_code=404, detail="Seller not found")

    product = {
        "id"          : f"p_{str(uuid.uuid4())[:8]}",
        "seller_id"   : seller_id,
        "name"        : req.name,
        "category"    : req.category,
        "subcategory" : req.subcategory,
        "price"       : req.price,
        "stock"       : req.stock,
        "description" : req.description,
        "rating"      : 0,
        "rating_count": 0,
        "images"      : [],
        "active"      : True,
        "created_at"  : datetime.utcnow().isoformat(),
    }
    products_col().insert_one({k: v for k, v in product.items()})
    return {"success": True, "product": product}


# ── CART SCHEMAS ──
class AddToCart(BaseModel):
    product_id: str
    quantity  : int = 1

# ── CART ENDPOINTS ──
@app.get("/cart")
def get_cart(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "user":
        raise HTTPException(status_code=403, detail="Only users can access cart")
    user_id = current_user["user_id"]
    cart    = list(get_db()["carts"].find({"user_id": user_id}, {"_id": 0}))
    
    # Enrich with product details
    enriched = []
    for item in cart:
        product = products_col().find_one({"id": item["product_id"]}, {"_id": 0})
        seller  = get_seller_by_id(product["seller_id"]) if product else None
        if product:
            enriched.append({
                **item,
                "product": product,
                "seller_name": seller["name"] if seller else "Unknown"
            })
    
    total = sum(
        item["product"]["price"] * item["quantity"]
        for item in enriched
    )
    return {"items": enriched, "total": round(total, 2), "count": len(enriched)}

@app.post("/cart")
def add_to_cart(req: AddToCart, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "user":
        raise HTTPException(status_code=403, detail="Only users can add to cart")
    
    user_id = current_user["user_id"]
    product = products_col().find_one({"id": req.product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    carts = get_db()["carts"]
    existing = carts.find_one({"user_id": user_id, "product_id": req.product_id})
    
    if existing:
        carts.update_one(
            {"user_id": user_id, "product_id": req.product_id},
            {"$inc": {"quantity": req.quantity}}
        )
    else:
        carts.insert_one({
            "user_id"   : user_id,
            "product_id": req.product_id,
            "quantity"  : req.quantity,
            "added_at"  : datetime.utcnow().isoformat(),
        })
    return {"success": True}

@app.delete("/cart/{product_id}")
def remove_from_cart(product_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "user":
        raise HTTPException(status_code=403, detail="Only users can remove from cart")
    get_db()["carts"].delete_one({
        "user_id"   : current_user["user_id"],
        "product_id": product_id
    })
    return {"success": True}

@app.delete("/cart")
def clear_cart(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "user":
        raise HTTPException(status_code=403, detail="Only users can clear cart")
    get_db()["carts"].delete_many({"user_id": current_user["user_id"]})
    return {"success": True}