import numpy as np
import pickle
import os
from xgboost import XGBRanker

PRICE_MAP     = {"low": 0, "medium": 1, "high": 2}
URGENCY_MAP   = {"low": 0, "normal": 1, "high": 2}
OCCASION_MAP  = {"unknown": 0, "casual": 1, "formal": 2, "sports": 3, "ethnic": 4, "gift": 5}

FEATURE_NAMES = [
    "budget", "brand_conscious", "price_sensitive", "urgency", "quality_over_price", "occasion",
    "distance", "discount", "review_score", "review_count", "delivery_days", "is_new", "price_range",
    "budget_price_match", "discount_x_price_sensitive", "urgency_x_delivery", "review_trust", "new_seller_penalty",
]

def build_features(intent: dict, seller: dict) -> list:
    budget_val      = PRICE_MAP.get(intent.get("budget", "medium"), 1)
    brand_conscious = int(intent.get("brand_conscious", False))
    price_sensitive = int(intent.get("price_sensitive", False))
    urgency_val     = URGENCY_MAP.get(intent.get("urgency", "normal"), 1)
    qop             = int(intent.get("quality_over_price", False))
    occasion_val    = OCCASION_MAP.get(intent.get("occasion", "unknown"), 0)

    distance        = seller["distance_km"]
    discount        = seller["discount_pct"]
    review_score    = seller["avg_review"]
    review_count    = min(seller["review_count"], 500)
    delivery_days   = seller["delivery_days"]
    is_new          = int(seller["is_new"])
    price_range_val = PRICE_MAP.get(seller["price_range"], 1)

    return [
        budget_val, brand_conscious, price_sensitive, urgency_val, qop, occasion_val,
        distance, discount, review_score, review_count, delivery_days, is_new, price_range_val,
        int(budget_val == price_range_val),
        discount * price_sensitive,
        urgency_val * (1 / max(delivery_days, 1)),
        review_score * min(review_count / 100, 1.0),
        -2.0 if is_new else 0.0,
    ]

def generate_training_data(sellers: list):
    sessions = [
        {"intent": {"budget": "low",    "brand_conscious": False, "price_sensitive": True,  "urgency": "normal", "quality_over_price": False, "occasion": "casual"},  "clicks": {"s1": 3, "s2": 2, "s3": 0, "s4": 1, "s5": 2, "s6": 0, "s7": 3}},
        {"intent": {"budget": "high",   "brand_conscious": True,  "price_sensitive": False, "urgency": "low",    "quality_over_price": True,  "occasion": "formal"},  "clicks": {"s1": 0, "s2": 1, "s3": 3, "s4": 0, "s5": 0, "s6": 3, "s7": 0}},
        {"intent": {"budget": "medium", "brand_conscious": False, "price_sensitive": False, "urgency": "high",   "quality_over_price": False, "occasion": "casual"},  "clicks": {"s1": 2, "s2": 1, "s3": 0, "s4": 3, "s5": 1, "s6": 0, "s7": 2}},
        {"intent": {"budget": "low",    "brand_conscious": False, "price_sensitive": True,  "urgency": "low",    "quality_over_price": False, "occasion": "casual"},  "clicks": {"s1": 1, "s2": 2, "s3": 0, "s4": 1, "s5": 3, "s6": 0, "s7": 1}},
        {"intent": {"budget": "high",   "brand_conscious": False, "price_sensitive": False, "urgency": "normal", "quality_over_price": True,  "occasion": "formal"},  "clicks": {"s1": 1, "s2": 1, "s3": 2, "s4": 0, "s5": 0, "s6": 3, "s7": 1}},
        {"intent": {"budget": "low",    "brand_conscious": False, "price_sensitive": True,  "urgency": "high",   "quality_over_price": False, "occasion": "casual"},  "clicks": {"s1": 3, "s4": 2, "s2": 1, "s5": 1, "s3": 0, "s6": 0, "s7": 3}},
        {"intent": {"budget": "medium", "brand_conscious": False, "price_sensitive": False, "urgency": "normal", "quality_over_price": False, "occasion": "ethnic"},  "clicks": {"s1": 0, "s2": 1, "s3": 0, "s4": 0, "s5": 1, "s6": 3, "s7": 0}},
        {"intent": {"budget": "medium", "brand_conscious": True,  "price_sensitive": False, "urgency": "low",    "quality_over_price": True,  "occasion": "sports"},  "clicks": {"s1": 0, "s2": 0, "s3": 3, "s4": 0, "s5": 1, "s6": 0, "s7": 0}},
        {"intent": {"budget": "low",    "brand_conscious": False, "price_sensitive": True,  "urgency": "normal", "quality_over_price": False, "occasion": "casual"},  "clicks": {"s1": 3, "s2": 1, "s3": 0, "s4": 2, "s5": 2, "s6": 0, "s7": 3}},
        {"intent": {"budget": "high",   "brand_conscious": False, "price_sensitive": False, "urgency": "normal", "quality_over_price": True,  "occasion": "gift"},    "clicks": {"s1": 1, "s2": 2, "s3": 2, "s4": 0, "s5": 1, "s6": 3, "s7": 0}},
    ]

    X, y, qid = [], [], []
    for sid, session in enumerate(sessions):
        for seller in sellers:
            X.append(build_features(session["intent"], seller))
            y.append(session["clicks"].get(seller["id"], 0))
            qid.append(sid)

    return np.array(X), np.array(y), np.array(qid)

def train_model(sellers: list) -> XGBRanker:
    X, y, qid = generate_training_data(sellers)
    model = XGBRanker(
        objective="rank:ndcg",
        learning_rate=0.1,
        n_estimators=200,
        max_depth=4,
        verbosity=0,
    )
    model.fit(X, y, qid=qid)
    return model

def rank_sellers(intent: dict, sellers: list, model: XGBRanker) -> list:
    rows   = [build_features(intent, s) for s in sellers]
    scores = model.predict(np.array(rows))
    ranked = [{**s, "base_score": round(float(scores[i]), 4)} for i, s in enumerate(sellers)]
    ranked.sort(key=lambda x: x["base_score"], reverse=True)
    return ranked
