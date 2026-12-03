"""
AI / ML MODULE (pure Python, no web framework code)

Public API:
    WASTE_TYPES                       -> list of waste categories
    get_reference_price(waste_type)   -> price prediction (Rs/kg)
    predict_waste_from_image(bytes)   -> category prediction + price prediction
"""
import io
import re

import numpy as np
from PIL import Image

# ---------------------------------------------------------------
# 1. PRICE PREDICTION
# ---------------------------------------------------------------
REFERENCE_RATES = {
    "Plastic": 30,
    "Metal": 50,
    "Paper": 15,
    "Glass": 10,
    "Cardboard": 12,
    "E-Waste": 80,
    "Organic Waste": 5,
}
WASTE_TYPES = list(REFERENCE_RATES.keys())


def get_reference_price(waste_type: str) -> int:
    return REFERENCE_RATES.get(waste_type, 0)


# ---------------------------------------------------------------
# 2. MODEL LOADING (MobileNetV2 trained on ImageNet)
# ---------------------------------------------------------------
_model = None


def load_model():
    global _model
    if _model is None:
        from tensorflow.keras.applications.mobilenet_v2 import MobileNetV2
        _model = MobileNetV2(weights="imagenet")
    return _model


# ---------------------------------------------------------------
# 3. LABEL -> WASTE CATEGORY RULES
# MobileNet knows general objects, not waste categories. Whole-word
# matching is used on purpose: "candle" must NOT match "can".
# ---------------------------------------------------------------
WASTE_LABEL_RULES = [
    ("E-Waste", ["computer", "laptop", "keyboard", "mouse", "monitor", "screen", "television", "remote control", "cellular telephone", "phone", "ipod", "printer", "router", "modem", "console", "joystick", "microphone", "headphone", "camera"]),
    ("Glass", ["wine bottle", "beer bottle", "goblet", "vase", "glass", "pitcher", "jar"]),
    ("Metal", ["can", "tin", "chain", "hook", "screw", "nail", "spoon", "fork", "wrench", "hammer", "radiator"]),
    ("Cardboard", ["carton", "box", "crate", "package", "envelope"]),
    ("Paper", ["paper", "notebook", "book", "menu", "newspaper", "comic book", "letter"]),
    ("Organic Waste", ["banana", "apple", "orange", "lemon", "pineapple", "broccoli", "cauliflower", "cucumber", "mushroom", "pizza", "sandwich", "food", "potato", "tomato", "strawberry"]),
    ("Plastic", ["plastic", "water bottle", "squeeze bottle", "pill bottle", "bottle", "bucket", "bag", "container", "toiletry"]),
]

FALLBACK_SCORES = {
    "Plastic": 0.34, "Paper": 0.2, "Cardboard": 0.16, "Metal": 0.12,
    "Glass": 0.1, "Organic Waste": 0.05, "E-Waste": 0.03,
}


def _normalize(value) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()


def _label_contains_phrase(label: str, phrase: str) -> bool:
    return f" {_normalize(phrase)} " in f" {_normalize(label)} "


# ---------------------------------------------------------------
# 4. CATEGORY PREDICTION
# predictions: list of {"className": str, "probability": float}
# ---------------------------------------------------------------
def classify_waste_predictions(predictions):
    fallback_label = predictions[0]["className"] if predictions else "No matching label"
    scores = {t: 0.0 for t in WASTE_TYPES}
    matches = []

    for p in predictions:
        probability = float(p.get("probability") or 0)
        label = p.get("className", "")
        for waste_type, words in WASTE_LABEL_RULES:
            matching = [w for w in words if _label_contains_phrase(label, w)]
            if not matching:
                continue
            specificity = max(len(_normalize(w).split(" ")) for w in matching)
            weighted = probability * (1 + specificity * 0.08)
            matches.append({"label": label, "probability": weighted, "specificity": specificity})
            scores[waste_type] += weighted

    # Nothing matched: balanced estimate; the seller can correct it.
    if not matches:
        scores.update(FALLBACK_SCORES)

    total = sum(scores.values()) or 1
    distribution = sorted(
        ({"type": t, "percentage": round(scores[t] / total * 100)} for t in WASTE_TYPES),
        key=lambda d: d["percentage"],
        reverse=True,
    )
    distribution[0]["percentage"] += 100 - sum(d["percentage"] for d in distribution)

    best = max(matches, key=lambda m: (m["probability"], m["specificity"])) if matches else None
    predicted_type = distribution[0]["type"]
    major = distribution[0]["percentage"]

    return {
        "predictedType": predicted_type,
        "confidence": major / 100,
        "majorPercentage": major,
        "distribution": distribution,
        "pricePerKg": get_reference_price(predicted_type),  # price prediction
        "matchedLabel": best["label"] if best else fallback_label,
        "message": (
            "Estimated from the uploaded image. Verify the material before publishing."
            if matches else
            "The image was analyzed with a balanced waste estimate. Verify the material before publishing."
        ),
    }


# ---------------------------------------------------------------
# 5. MAIN ENTRY POINT (image bytes -> category + price)
# ---------------------------------------------------------------
def predict_waste_from_image(image_bytes: bytes):
    from tensorflow.keras.applications.mobilenet_v2 import preprocess_input, decode_predictions

    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB").resize((224, 224))
    except Exception:
        raise ValueError("The selected image could not be read.")

    batch = preprocess_input(np.expand_dims(np.array(image, dtype="float32"), axis=0))
    raw = load_model().predict(batch, verbose=0)
    top = decode_predictions(raw, top=5)[0]
    predictions = [{"className": name.replace("_", " "), "probability": float(prob)} for _, name, prob in top]
    return classify_waste_predictions(predictions)
