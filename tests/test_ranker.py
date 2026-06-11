from engines.ranker import build_features, PRICE_MAP

def test_build_features_returns_correct_length():
    intent = {
        "budget": "low", "brand_conscious": False,
        "price_sensitive": True, "urgency": "normal",
        "quality_over_price": False, "occasion": "casual"
    }
    seller = {
        "distance_km": 2.0, "discount_pct": 10,
        "avg_review": 4.5, "review_count": 100,
        "delivery_days": 1, "is_new": False,
        "price_range": "low"
    }
    features = build_features(intent, seller)
    assert len(features) == 18

def test_new_seller_penalty():
    intent = {
        "budget": "low", "brand_conscious": False,
        "price_sensitive": True, "urgency": "normal",
        "quality_over_price": False, "occasion": "casual"
    }
    new_seller = {
        "distance_km": 0.5, "discount_pct": 10,
        "avg_review": 0, "review_count": 0,
        "delivery_days": 1, "is_new": True,
        "price_range": "low"
    }
    old_seller = {**new_seller, "is_new": False}
    new_features = build_features(intent, new_seller)
    old_features = build_features(intent, old_seller)
    # new seller should have penalty (-2.0)
    assert new_features[-1] == -2.0
    assert old_features[-1] == 0.0

def test_price_map():
    assert PRICE_MAP["low"]    == 0
    assert PRICE_MAP["medium"] == 1
    assert PRICE_MAP["high"]   == 2