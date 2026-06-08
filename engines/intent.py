import json
from groq import Groq

INTENT_PROMPT = """
You are a user intent analyzer for a clothing & apparel ecommerce marketplace in India.

Given a search term, return ONLY this JSON:
{
  "budget": "low" | "medium" | "high",
  "brand_conscious": true | false,
  "urgency": "low" | "normal" | "high",
  "price_sensitive": true | false,
  "quality_over_price": true | false,
  "occasion": "casual" | "formal" | "sports" | "ethnic" | "gift" | "unknown",
  "confidence": 0.0 to 1.0
}

Rules:
- "simple", "basic", "cheap", "budget", "affordable" → budget: low, price_sensitive: true
- Brand names (Nike, Raymond, Zara, H&M) → brand_conscious: true, budget: high
- "urgent", "today", "fast", "quick", "now" → urgency: high
- "gift", "for someone", "for wife", "for husband" → occasion: gift
- "premium", "best", "quality", "top" → quality_over_price: true, budget: high
- "office", "formal", "interview", "meeting" → occasion: formal
- "gym", "sports", "running", "workout" → occasion: sports
- "kurta", "sherwani", "ethnic", "wedding", "festival" → occasion: ethnic
- confidence = how clear the intent signal is

Return ONLY valid JSON, no explanation, no markdown.
"""

def infer_intent(search_term: str, client: Groq) -> dict:
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": INTENT_PROMPT},
            {"role": "user",   "content": search_term}
        ],
        temperature=0.1
    )
    raw = response.choices[0].message.content.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    return json.loads(raw.strip())
