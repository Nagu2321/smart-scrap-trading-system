
"""
Smart Scrap backend  -  Flask + JSON file database + AI prediction
 
Run:   python server.py        ->  http://localhost:5001
 
Keep waste_prediction.py in the SAME folder as this file.
Created automatically next to this file:
    data/db.json   (database)       uploads/   (listing images)
"""
import datetime
import json
import os
import threading
import time
from functools import wraps
 
import jwt
from flask import Flask, g, jsonify, request, send_from_directory
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash
 
# ---------------------------------------------------------------
# AI / ML module (waste_prediction.py). The server still starts
# (register/login work) even if TensorFlow is not installed yet.
# ---------------------------------------------------------------
try:
    from waste_prediction import (
        REFERENCE_RATES, WASTE_TYPES, get_reference_price,
        load_model, predict_waste_from_image,
    )
    ML_ERROR = None
except Exception as exc:  # missing package, missing file, ...
    ML_ERROR = str(exc)
    REFERENCE_RATES = {"Plastic": 30, "Metal": 50, "Paper": 15, "Glass": 10,
                       "Cardboard": 12, "E-Waste": 80, "Organic Waste": 5}
    WASTE_TYPES = list(REFERENCE_RATES)
    get_reference_price = lambda t: REFERENCE_RATES.get(t, 0)  # noqa: E731
    load_model = None
    predict_waste_from_image = None
 
PORT = int(os.environ.get("PORT", 5001))
JWT_SECRET = os.environ.get("JWT_SECRET", "smart-scrap-dev-secret-change-me")
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
DB_FILE = os.path.join(DATA_DIR, "db.json")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)
 
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB uploads
CORS(app)
 
# ---------------------------------------------------------------
# JSON file database
# ---------------------------------------------------------------
_lock = threading.RLock()
COLLECTIONS = ["users", "listings", "orders", "pickups", "notifications", "feedback"]
 
 
def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()
 
 
def seed_db():
    def user(i, name, email, pw, role):
        return {"id": i, "name": name, "email": email,
                "password": generate_password_hash(pw), "role": role, "createdAt": now()}
    data = {key: [] for key in COLLECTIONS}
    data["users"] = [
        user(1, "Admin", "admin@gmail.com", "admin123", "admin"),
        user(2, "Seller", "seller@gmail.com", "seller123", "seller"),
        user(3, "Buyer", "buyer@gmail.com", "buyer123", "buyer"),
    ]
    return data
 
 
def save_db():
    with _lock:
        tmp = DB_FILE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(db, f, indent=2)
        os.replace(tmp, DB_FILE)
 
 
def load_db():
    if not os.path.exists(DB_FILE):
        data = seed_db()
        with open(DB_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        return data
    with open(DB_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    for key in COLLECTIONS:
        data.setdefault(key, [])
    return data
 
 
db = load_db()
 
# ---------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------
def next_id(items):
    return max((item["id"] for item in items), default=0) + 1
 
 
def num(value, default=0.0):
    try:
        return float(value)
    except (TypeError, ValueError):
        return default
 
 
def user_name(user_id):
    return next((u["name"] for u in db["users"] if u["id"] == user_id), "Unknown")
 
 
def notify(user_id, message):
    db["notifications"].append({
        "id": next_id(db["notifications"]), "userId": user_id,
        "message": message, "read": False, "createdAt": now(),
    })
 
 
def error(message, status=400):
    return jsonify({"message": message}), status
 
 
def full_url(path):
    """Turn /uploads/x.jpg into http://host:port/uploads/x.jpg so any browser can load it."""
    if not path:
        return ""
    return path if path.startswith("http") else request.host_url.rstrip("/") + path
 
 
def listing_view(listing, viewer=None):
    order_status = None
    if viewer and viewer["role"] == "buyer":
        open_orders = [o for o in db["orders"]
                       if o["listingId"] == listing["id"] and o["buyerId"] == viewer["id"]
                       and o["status"] in ("PENDING", "ACCEPTED")]
        if open_orders:
            order_status = open_orders[-1]["status"]
    view = dict(listing)
    view["sellerName"] = user_name(listing["sellerId"])
    view["totalPrice"] = round(listing["weight"] * listing["pricePerKg"], 2)
    view["orderStatus"] = order_status
    view["image"] = full_url(listing.get("image"))
    return view
 
 
def order_view(order):
    """Full order details used by the order history pages."""
    listing = next((l for l in db["listings"] if l["id"] == order["listingId"]), None)
    fb = next((f for f in db["feedback"] if f["orderId"] == order["id"]), None)
    pickup = next((p for p in db["pickups"] if p["orderId"] == order["id"]), None)
    buyer = next((u for u in db["users"] if u["id"] == order["buyerId"]), None)
    seller = next((u for u in db["users"] if u["id"] == order["sellerId"]), None)
 
    # Snapshot taken when the bid was placed; falls back to the live listing for old orders.
    item = dict(order.get("item") or {
        "wasteType": listing["wasteType"] if listing else "Removed listing",
        "description": listing.get("description", "") if listing else "",
        "location": listing.get("location", "") if listing else "",
        "image": listing.get("image", "") if listing else "",
        "listingPricePerKg": listing["pricePerKg"] if listing else None,
        "listingWeight": listing["weight"] if listing else None,
    })
    item["image"] = full_url(item.get("image"))
 
    view = dict(order)
    view["item"] = item
    view["wasteType"] = item.get("wasteType", "Removed listing")
    view["buyerName"] = buyer["name"] if buyer else "Unknown"
    view["buyerEmail"] = buyer["email"] if buyer else ""
    view["sellerName"] = seller["name"] if seller else "Unknown"
    view["sellerEmail"] = seller["email"] if seller else ""
    view["pickup"] = ({"pickupDate": pickup["pickupDate"], "pickupTime": pickup["pickupTime"],
                       "address": pickup["address"]} if pickup else None)
    view["history"] = order.get("history") or [{"status": order["status"], "at": order["createdAt"]}]
    view["feedback"] = ({"rating": fb["rating"], "comment": fb["comment"], "createdAt": fb["createdAt"]}
                        if fb else None)
    return view
 
 
ALLOWED_IMAGES = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp"}
 
 
def save_image(file):
    """Save an uploaded image, return its URL path (or None if no file)."""
    if not file or not file.filename:
        return None
    ext = ALLOWED_IMAGES.get(file.mimetype)
    if not ext:
        raise ValueError("Only JPG, PNG or WEBP images are allowed.")
    name = f"{int(time.time() * 1000)}-{os.urandom(3).hex()}{ext}"
    file.save(os.path.join(UPLOAD_DIR, name))
    return f"/uploads/{name}"
 
 
def delete_image(path):
    if path and path.startswith("/uploads/"):
        try:
            os.remove(os.path.join(UPLOAD_DIR, os.path.basename(path)))
        except OSError:
            pass
 
 
# ---------------------------------------------------------------
# Auth
# ---------------------------------------------------------------
def current_user():
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        return None
    try:
        payload = jwt.decode(header[7:], JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None
    return next((u for u in db["users"] if u["id"] == payload.get("id")), None)
 
 
def login_required(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = current_user()
            if not user:
                return error("Please log in to continue.", 401)
            if roles and user["role"] not in roles:
                return error("You do not have permission to do this.", 403)
            g.user = user
            return fn(*args, **kwargs)
        return wrapper
    return decorator
 
 
def public_user(u):
    return {"id": u["id"], "name": u["name"], "email": u["email"], "role": u["role"]}
 
 
@app.post("/api/register")
def register():
    body = request.get_json(silent=True) or {}
    name = str(body.get("name", "")).strip()
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))
    role = body.get("role")
    if not name or not email or not password:
        return error("Name, email and password are required.")
    if role not in ("buyer", "seller", "admin"):
        return error("Please choose a valid account type.")
    with _lock:
        if any(u["email"].lower() == email for u in db["users"]):
            return error("An account with this email already exists.")
        db["users"].append({
            "id": next_id(db["users"]), "name": name, "email": email,
            "password": generate_password_hash(password), "role": role, "createdAt": now(),
        })
        save_db()
    return jsonify({"message": "Account created successfully. Please sign in."})
 
 
@app.post("/api/login")
def login():
    body = request.get_json(silent=True) or {}
    email = str(body.get("email", "")).strip().lower()
    user = next((u for u in db["users"] if u["email"].lower() == email), None)
    if not user or not check_password_hash(user["password"], str(body.get("password", ""))):
        return error("Invalid email or password.", 401)
    token = jwt.encode(
        {"id": user["id"], "exp": datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7)},
        JWT_SECRET, algorithm="HS256")
    return jsonify({"token": token, "user": public_user(user)})
 
 
# ---------------------------------------------------------------
# Waste listings
# ---------------------------------------------------------------
@app.get("/api/waste")
def list_waste():
    viewer = current_user()
    items = [listing_view(l, viewer) for l in db["listings"] if l["status"] == "AVAILABLE"]
    return jsonify(items[::-1])
 
 
@app.get("/api/waste/<int:listing_id>")
def get_waste(listing_id):
    listing = next((l for l in db["listings"] if l["id"] == listing_id), None)
    if not listing or listing["status"] == "REMOVED":
        return error("Listing not found.", 404)
    return jsonify(listing_view(listing, current_user()))
 
 
@app.post("/api/waste")
@login_required("seller")
def create_waste():
    form = request.form
    waste_type = form.get("wasteType", "").strip()
    weight, price = num(form.get("weight")), num(form.get("pricePerKg"))
    if not waste_type or weight <= 0 or price <= 0:
        return error("Waste type, weight and price per kg are required.")
    try:
        image = save_image(request.files.get("image"))
    except ValueError as e:
        return error(str(e))
    with _lock:
        listing = {
            "id": next_id(db["listings"]), "sellerId": g.user["id"], "wasteType": waste_type,
            "weight": weight, "pricePerKg": price,
            "description": form.get("description", "").strip(),
            "location": form.get("location", "").strip(),
            "image": image or "", "status": "AVAILABLE", "createdAt": now(),
        }
        db["listings"].append(listing)
        save_db()
    return jsonify({"message": "Listing created.", "listing": listing_view(listing, g.user)})
 
 
@app.put("/api/waste/<int:listing_id>")
@login_required("seller", "admin")
def update_waste(listing_id):
    listing = next((l for l in db["listings"] if l["id"] == listing_id), None)
    if not listing or listing["status"] == "REMOVED":
        return error("Listing not found.", 404)
    if g.user["role"] != "admin" and listing["sellerId"] != g.user["id"]:
        return error("You can only edit your own listings.", 403)
    form = request.form
    try:
        new_image = save_image(request.files.get("image"))
    except ValueError as e:
        return error(str(e))
    with _lock:
        if form.get("wasteType"):
            listing["wasteType"] = form["wasteType"]
        if num(form.get("weight")) > 0:
            listing["weight"] = num(form.get("weight"))
        if num(form.get("pricePerKg")) > 0:
            listing["pricePerKg"] = num(form.get("pricePerKg"))
        if "description" in form:
            listing["description"] = form["description"].strip()
        if "location" in form:
            listing["location"] = form["location"].strip()
        if new_image:
            delete_image(listing.get("image"))
            listing["image"] = new_image
        save_db()
    return jsonify({"message": "Listing updated.", "listing": listing_view(listing, g.user)})
 
 
@app.delete("/api/waste/<int:listing_id>")
@login_required("seller", "admin")
def delete_waste(listing_id):
    listing = next((l for l in db["listings"] if l["id"] == listing_id), None)
    if not listing or listing["status"] == "REMOVED":
        return error("Listing not found.", 404)
    if g.user["role"] != "admin" and listing["sellerId"] != g.user["id"]:
        return error("You can only remove your own listings.", 403)
    with _lock:
        listing["status"] = "REMOVED"
        save_db()
    return jsonify({"message": "Listing removed."})
 
 
@app.get("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOAD_DIR, filename)
 
 
# ---------------------------------------------------------------
# Admin
# ---------------------------------------------------------------
@app.get("/api/admin/waste")
@login_required("admin")
def admin_waste():
    return jsonify([listing_view(l, g.user) for l in db["listings"]][::-1])
 
 
@app.get("/api/admin/statistics")
@login_required("admin")
def admin_statistics():
    return jsonify({
        "totalUsers": len(db["users"]),
        "totalListings": len([l for l in db["listings"] if l["status"] != "REMOVED"]),
        "totalOrders": len(db["orders"]),
    })
 
 
@app.get("/api/users")
@login_required("admin")
def list_users():
    return jsonify([{k: u[k] for k in ("id", "name", "email", "role", "createdAt")} for u in db["users"]])
 
 
# ---------------------------------------------------------------
# Orders (bids)
# ---------------------------------------------------------------
@app.get("/api/orders")
@login_required()
def list_orders():
    orders = db["orders"]
    if g.user["role"] == "buyer":
        orders = [o for o in orders if o["buyerId"] == g.user["id"]]
    elif g.user["role"] == "seller":
        orders = [o for o in orders if o["sellerId"] == g.user["id"]]
    return jsonify([order_view(o) for o in orders][::-1])
 
 
@app.post("/api/orders")
@login_required("buyer")
def create_order():
    body = request.get_json(silent=True) or {}
    listing = next((l for l in db["listings"] if l["id"] == int(num(body.get("listingId")))), None)
    if not listing or listing["status"] != "AVAILABLE":
        return error("This listing is no longer available.", 404)
    quantity, bid = num(body.get("quantity")), num(body.get("bidPricePerKg"))
    if quantity <= 0 or quantity > listing["weight"]:
        return error(f"Quantity must be between 0.1 and {listing['weight']} kg.")
    if bid <= 0:
        return error("Enter a valid bid price per kg.")
    if any(o["listingId"] == listing["id"] and o["buyerId"] == g.user["id"]
           and o["status"] in ("PENDING", "ACCEPTED") for o in db["orders"]):
        return error("You already have an open bid on this listing.")
    with _lock:
        order = {
            "id": next_id(db["orders"]), "listingId": listing["id"], "buyerId": g.user["id"],
            "sellerId": listing["sellerId"], "quantity": quantity, "bidPricePerKg": bid,
            "totalPrice": round(quantity * bid, 2), "status": "PENDING", "createdAt": now(),
            "item": {"wasteType": listing["wasteType"], "description": listing.get("description", ""),
                     "location": listing.get("location", ""), "image": listing.get("image", ""),
                     "listingPricePerKg": listing["pricePerKg"], "listingWeight": listing["weight"]},
            "history": [{"status": "PENDING", "at": now()}],
        }
        db["orders"].append(order)
        notify(listing["sellerId"],
               f"{g.user['name']} bid ₹{bid}/kg for {quantity} kg of {listing['wasteType']}.")
        save_db()
    return jsonify({"message": "Bid submitted. Waiting for the seller to respond.", "order": order_view(order)})
 
 
@app.put("/api/orders/<int:order_id>/status")
@login_required("seller", "admin")
def update_order_status(order_id):
    order = next((o for o in db["orders"] if o["id"] == order_id), None)
    if not order:
        return error("Order not found.", 404)
    if g.user["role"] != "admin" and order["sellerId"] != g.user["id"]:
        return error("This is not your order.", 403)
    new_status = (request.get_json(silent=True) or {}).get("status")
    allowed = {"PENDING": ["ACCEPTED", "REJECTED"], "ACCEPTED": ["COMPLETED"]}
    if new_status not in allowed.get(order["status"], []):
        return error(f"An order that is {order['status']} cannot be changed to {new_status}.")
    listing = next((l for l in db["listings"] if l["id"] == order["listingId"]), None)
    if new_status == "ACCEPTED" and (not listing or listing["status"] != "AVAILABLE"
                                     or order["quantity"] > listing["weight"]):
        return error("The listing no longer has enough quantity for this bid.")
    with _lock:
        if new_status == "COMPLETED" and listing:
            listing["weight"] = round(max(0, listing["weight"] - order["quantity"]), 2)
            if listing["weight"] <= 0:
                listing["status"] = "SOLD"
        order["status"] = new_status
        order.setdefault("history", [{"status": "PENDING", "at": order["createdAt"]}])
        order["history"].append({"status": new_status, "at": now()})
        order["updatedAt"] = now()
        notify(order["buyerId"], f"Your bid #{order['id']} was {new_status.lower()}.")
        save_db()
    return jsonify({"message": f"Order {new_status.lower()}.", "order": order_view(order)})
 
 
# ---------------------------------------------------------------
# Pickup
# ---------------------------------------------------------------
@app.get("/api/pickup")
@login_required()
def list_pickups():
    pickups = db["pickups"]
    if g.user["role"] == "buyer":
        pickups = [p for p in pickups if p["buyerId"] == g.user["id"]]
    elif g.user["role"] == "seller":
        mine = {o["id"] for o in db["orders"] if o["sellerId"] == g.user["id"]}
        pickups = [p for p in pickups if p["orderId"] in mine]
    return jsonify(pickups[::-1])
 
 
@app.post("/api/pickup")
@login_required("buyer")
def schedule_pickup():
    body = request.get_json(silent=True) or {}
    order = next((o for o in db["orders"]
                  if o["id"] == int(num(body.get("orderId"))) and o["buyerId"] == g.user["id"]), None)
    if not order:
        return error("Order not found.", 404)
    if order["status"] != "ACCEPTED":
        return error("Pickup can only be scheduled for accepted orders.")
    date, time_, address = body.get("pickupDate"), body.get("pickupTime"), str(body.get("address", "")).strip()
    if not date or not time_ or not address:
        return error("Date, time and address are required.")
    with _lock:
        pickup = next((p for p in db["pickups"] if p["orderId"] == order["id"]), None)
        if pickup:
            pickup.update({"pickupDate": date, "pickupTime": time_, "address": address})
        else:
            pickup = {"id": next_id(db["pickups"]), "orderId": order["id"], "buyerId": g.user["id"],
                      "pickupDate": date, "pickupTime": time_, "address": address, "createdAt": now()}
            db["pickups"].append(pickup)
        notify(order["sellerId"],
               f"{g.user['name']} scheduled a pickup for order #{order['id']} on {date} at {time_}.")
        save_db()
    return jsonify({"message": "Pickup scheduled successfully.", "pickup": pickup})
 
 
# ---------------------------------------------------------------
# Notifications
# ---------------------------------------------------------------
@app.get("/api/notifications")
@login_required()
def list_notifications():
    return jsonify([n for n in db["notifications"] if n["userId"] == g.user["id"]][::-1])
 
 
@app.put("/api/notifications/<int:notification_id>/read")
@login_required()
def mark_notification_read(notification_id):
    n = next((x for x in db["notifications"]
              if x["id"] == notification_id and x["userId"] == g.user["id"]), None)
    if not n:
        return error("Notification not found.", 404)
    with _lock:
        n["read"] = True
        save_db()
    return jsonify({"message": "Marked as read."})
 
 
# ---------------------------------------------------------------
# Feedback
# ---------------------------------------------------------------
@app.post("/api/feedback")
@login_required("buyer")
def create_feedback():
    body = request.get_json(silent=True) or {}
    order = next((o for o in db["orders"]
                  if o["id"] == int(num(body.get("orderId"))) and o["buyerId"] == g.user["id"]), None)
    if not order:
        return error("Order not found.", 404)
    if order["status"] != "COMPLETED":
        return error("You can rate the seller after the order is completed.")
    if any(f["orderId"] == order["id"] for f in db["feedback"]):
        return error("You already rated this order.")
    rating = int(num(body.get("rating")))
    if rating < 1 or rating > 5:
        return error("Rating must be between 1 and 5.")
    with _lock:
        fb = {"id": next_id(db["feedback"]), "orderId": order["id"], "buyerId": g.user["id"],
              "sellerId": order["sellerId"], "rating": rating,
              "comment": str(body.get("comment", ""))[:1000], "createdAt": now()}
        db["feedback"].append(fb)
        notify(order["sellerId"], f"{g.user['name']} rated you {rating}/5 for order #{order['id']}.")
        save_db()
    return jsonify({"message": "Thank you for your feedback.",
                    "feedback": {"rating": fb["rating"], "comment": fb["comment"]}})
 
 
@app.get("/api/feedback")
@login_required()
def list_feedback():
    items = db["feedback"]
    if g.user["role"] == "seller":
        items = [f for f in items if f["sellerId"] == g.user["id"]]
    elif g.user["role"] == "buyer":
        items = [f for f in items if f["buyerId"] == g.user["id"]]
    result = []
    for f in items:
        order = next((o for o in db["orders"] if o["id"] == f["orderId"]), None)
        listing = next((l for l in db["listings"] if order and l["id"] == order["listingId"]), None)
        result.append({**f, "buyerName": user_name(f["buyerId"]),
                       "wasteType": listing["wasteType"] if listing else "Removed listing",
                       "listingDescription": listing["description"] if listing else ""})
    return jsonify(result[::-1])
 
 
# ---------------------------------------------------------------
# AI / ML routes (category prediction + price prediction)
# ---------------------------------------------------------------
@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "ml": ML_ERROR is None})
 
 
@app.get("/api/rates")
def rates():
    return jsonify({"wasteTypes": WASTE_TYPES, "rates": REFERENCE_RATES})
 
 
@app.get("/api/price/<waste_type>")
def price(waste_type):
    if waste_type not in REFERENCE_RATES:
        return error("Unknown waste type.", 404)
    return jsonify({"wasteType": waste_type, "pricePerKg": get_reference_price(waste_type)})
 
 
@app.post("/api/predict")
def predict():
    if ML_ERROR or predict_waste_from_image is None:
        return error(f"The AI model is not ready. Install the packages from requirements.txt. ({ML_ERROR})", 503)
    file = request.files.get("image")
    if not file:
        return error("Please select a waste image.")
    try:
        return jsonify(predict_waste_from_image(file.read()))
    except ValueError as e:
        return error(str(e))
    except Exception as e:
        return error(f"Prediction failed: {e}", 500)
 
 
# ---------------------------------------------------------------
# Errors
# ---------------------------------------------------------------
@app.errorhandler(413)
def too_large(_):
    return error("Image must be 5 MB or smaller.", 413)
 
 
@app.errorhandler(404)
def not_found(_):
    return error("API route not found.", 404)
 
 
@app.errorhandler(500)
def server_error(_):
    return error("Something went wrong on the server.", 500)
 
 
def _preload_model():
    try:
        load_model()
    except Exception as e:
        print("AI model could not be preloaded:", e)
 
 
if __name__ == "__main__":
    if load_model is not None:
        threading.Thread(target=_preload_model, daemon=True).start()
    if ML_ERROR:
        print("WARNING: AI module not loaded:", ML_ERROR)
    print(f"Smart Scrap backend running on http://localhost:{PORT}")
    app.run(host="0.0.0.0", port=PORT, debug=False, threaded=True)
 