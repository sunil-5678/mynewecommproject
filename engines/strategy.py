import json
from groq import Groq

SUPPORTED_RULES = {
    "max_distance_km": {
        "description": "Maximum distance from seller (km)",
        "check"  : lambda user, val: user["distance_km"] <= val,
        "error"  : lambda user, val: f"too far ({user['distance_km']}km > {val}km)",
        "display": lambda val: f"{val} km radius",
    },
    "target_customers": {
        "description": "new_only | existing_only | all",
        "check": lambda user, val: (
            True if val == "all"
            else user["total_orders"] == 0 if val == "new_only"
            else user["total_orders"] > 0
        ),
        "error": lambda user, val: (
            "not a new customer" if val == "new_only" else "not an existing customer"
        ),
        "display": lambda val: val.replace("_", " "),
    },
    "min_orders": {
        "description": "Minimum past orders to qualify",
        "check"  : lambda user, val: user["total_orders"] >= val,
        "error"  : lambda user, val: f"too few orders ({user['total_orders']} < {val})",
        "display": lambda val: f"{val}+ past orders",
    },
    "max_orders": {
        "description": "Maximum past orders to qualify",
        "check"  : lambda user, val: user["total_orders"] <= val,
        "error"  : lambda user, val: f"too many orders ({user['total_orders']} > {val})",
        "display": lambda val: f"<= {val} orders",
    },
    "min_spend": {
        "description": "Minimum average spend (INR)",
        "check"  : lambda user, val: user["avg_spend"] >= val,
        "error"  : lambda user, val: f"avg spend too low (Rs.{user['avg_spend']} < Rs.{val})",
        "display": lambda val: f"Rs.{val}+ avg spend",
    },
}

def build_system_prompt() -> str:
    # Auto build allowed fields from SUPPORTED_RULES
    # When you add a new rule above, prompt updates automatically
    supported_fields = "\n".join(
        f'  "{key}": {meta["description"]}'
        for key, meta in SUPPORTED_RULES.items()
    )
    return f"""You are a strategy parser for a clothing & apparel ecommerce marketplace.

Convert seller plain English strategy to JSON only.

You can ONLY use these fields and nothing else:
{supported_fields}
  "discount_pct": number 0-100 (always required)
  "reason": one line explanation of strategy (always required)

STRICT RULES:
- "new users/customers" → target_customers = "new_only"
- "loyal/existing/returning" → target_customers = "existing_only"
- No customer type mentioned → target_customers = "all"
- No distance mentioned → max_distance_km = null
- Return ONLY valid JSON, no markdown, no explanation
- Do NOT invent fields outside the allowed list above
- Do NOT add fields like free_gift, cashback, priority, points, bundle, weekends, or anything not listed above

If the strategy requires ANYTHING outside the allowed fields above — no matter how it is phrased — return ONLY:
  "unsupported": true
  "unsupported_reason": one line explaining what the seller wanted

No exceptions. No creativity. No new fields. Ever."""

def parse_strategy(seller_input: str, client: Groq) -> dict:
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": build_system_prompt()},
            {"role": "user",   "content": seller_input}
        ],
        temperature=0.1
    )
    raw = response.choices[0].message.content.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return json.loads(raw.strip())

def check_eligibility(user_profile: dict, strategy: dict) -> tuple:
    for rule_key, rule in SUPPORTED_RULES.items():
        val = strategy.get(rule_key)
        if val is None:
            continue
        if rule_key == "target_customers" and val == "all":
            continue
        if not rule["check"](user_profile, val):
            return False, rule["error"](user_profile, val)
    return True, None
