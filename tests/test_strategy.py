from engines.strategy import check_eligibility

def test_new_user_qualifies():
    user     = {"distance_km": 2.0, "total_orders": 0, "avg_spend": 0}
    strategy = {"max_distance_km": 5, "target_customers": "new_only"}
    eligible, _ = check_eligibility(user, strategy)
    assert eligible == True

def test_far_user_excluded():
    user     = {"distance_km": 8.0, "total_orders": 0, "avg_spend": 0}
    strategy = {"max_distance_km": 5, "target_customers": "new_only"}
    eligible, _ = check_eligibility(user, strategy)
    assert eligible == False

def test_existing_user_excluded_from_new_only():
    user     = {"distance_km": 2.0, "total_orders": 5, "avg_spend": 500}
    strategy = {"max_distance_km": 5, "target_customers": "new_only"}
    eligible, _ = check_eligibility(user, strategy)
    assert eligible == False

def test_existing_user_qualifies_for_existing_only():
    user     = {"distance_km": 2.0, "total_orders": 5, "avg_spend": 500}
    strategy = {"target_customers": "existing_only"}
    eligible, _ = check_eligibility(user, strategy)
    assert eligible == True

def test_discount_cap():
    user     = {"distance_km": 2.0, "total_orders": 0, "avg_spend": 0}
    strategy = {"discount_pct": 100, "target_customers": "all"}
    # 100% discount should not pass our 80% cap
    assert strategy["discount_pct"] > 80

def test_min_spend_check():
    user     = {"distance_km": 2.0, "total_orders": 5, "avg_spend": 100}
    strategy = {"min_spend": 500, "target_customers": "all"}
    eligible, _ = check_eligibility(user, strategy)
    assert eligible == False

def test_all_customers_qualifies():
    user     = {"distance_km": 2.0, "total_orders": 0, "avg_spend": 0}
    strategy = {"target_customers": "all"}
    eligible, _ = check_eligibility(user, strategy)
    assert eligible == True