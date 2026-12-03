
import React, { useEffect, useMemo, useState } from "react";
import "./App.css";
import OrderHistory from "./OrderHistory";
// AI/ML runs in the Python service (backend/ml_service); mlApi.js only calls it
import { wasteTypes, getReferencePrice, predictWasteFromImage, loadRates } from "./mlApi";
 
const API_BASE_URL =
  window.location.port === "3000" || window.location.port === "5173"
    ? "http://localhost:5001/api"
    : "/api";
const API_ORIGIN = API_BASE_URL.endsWith("/api")
  ? API_BASE_URL.slice(0, -4)
  : window.location.origin;
 
function assetUrl(value) {
  if (!value) return "";
  return value.startsWith("http") ? value : `${API_ORIGIN}${value}`;
}
 
async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch {}
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}). Make sure the updated Smart Scrap server.js is running on port 5001.`);
  }
  return data;
}
 
function Message({ text, type = "error" }) {
  return text ? <div className={`message ${type}`}>{text}</div> : null;
}
 
function Header({ user, page, setPage, logout }) {
  const links = user?.role === "admin"
    ? [["dashboard", "Dashboard"], ["users", "Users"], ["adminListings", "Waste Listings"], ["orders", "Orders"], ["pickup", "Pickups"], ["notifications", "Notifications"]]
    : user?.role === "seller"
      ? [["dashboard", "Dashboard"], ["myListings", "My Listings"], ["add", "Add Waste"], ["orders", "Orders"], ["history", "History"], ["feedback", "Feedback"], ["notifications", "Notifications"]]
      : user
        ? [["dashboard", "Home"], ["listings", "Waste Listings"], ["orders", "My Orders"], ["history", "History"], ["pickup", "Pickup"], ["notifications", "Notifications"]]
        : [["home", "Home"], ["listings", "Waste Listings"]];
 
  return (
    <header className="topbar">
      <button className="brand" onClick={() => setPage(user ? "dashboard" : "home")}>
        <span className="brand-mark">♻</span> Smart Scrap
      </button>
      <nav>
        {links.map(([key, label]) => (
          <button className={page === key ? "active" : ""} key={key} onClick={() => setPage(key)}>{label}</button>
        ))}
        {!user && <button onClick={() => setPage("login")}>Login</button>}
        {!user && <button className="nav-cta" onClick={() => setPage("register")}>Register</button>}
        {user && <button className="user-chip" onClick={() => setPage("profile")}>{user.name} · {user.role}</button>}
        {user && <button onClick={logout}>Logout</button>}
      </nav>
    </header>
  );
}
 
function Home({ setPage }) {
  return (
    <>
      <section className="hero">
        
        <div className="background">
          <image scr="C:\Users\nagu\Documents\fproject\smart-scrap-trade\frontend\src\bottelglass.webp"></image>
        </div>
        <div className="hero-copy">
          <image scr="C:\Users\nagu\Documents\fproject\smart-scrap-trade\frontend\src\bottelglass.webp"></image>
          <div className="background">
          <image scr="C:\Users\nagu\Documents\fproject\smart-scrap-trade\frontend\src\bottelglass.webp"></image>
        </div>
          <p className="eyebrow">A smarter way to recycle</p>
          <h1>Turn scrap into <span>positive change.</span></h1>
          <p className="hero-text">Connect with local buyers and sellers to give recyclable materials a second life — simple, transparent, and better for our communities.</p>
          <div className="hero-actions">
            <button className="primary large" onClick={() => setPage("listings")}>Browse scrap <span>→</span></button>
            <button className="text-button" onClick={() => setPage("register")}>Join the community <span>↗</span></button>
          </div>
          
          
        
        </div>
        <div className="hero-art" aria-label="Recycling illustration">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="hero-orb"><span>♻</span></div>
          <div className="float-card float-card-top"><b>₹80</b><small>per kg · E-Waste</small></div>
          <div className="float-card float-card-bottom"><span className="dot green" /> <b>1,248 kg</b><small>recycled this month</small></div>
        </div>
      </section>
      <section className="stats-strip">
        <div><strong>8</strong><span>Waste categories</span></div>
        <div><strong>100%</strong><span>Local transactions</span></div>
        <div><strong>24/7</strong><span>Open marketplace</span></div>
        <div><strong>₹5–₹80</strong><span>Fair price range / kg</span></div>
      </section>
      <section className="page intro-section">
        <div className="section-heading"><div><p className="eyebrow">How it works</p><h2>Small actions, real impact.</h2></div><p>Everything you need to sell, buy and manage recyclable waste in one simple platform.</p></div>
        <div className="feature-grid">
          <article className="feature-card"><span className="feature-number">01</span><div className="feature-icon">↗</div><h3>List your scrap</h3><p>Upload a photo, let the image AI suggest a category, and set a fair price.</p></article>
          <article className="feature-card featured"><span className="feature-number">02</span><div className="feature-icon">⌕</div><h3>Find what you need</h3><p>Browse local listings, compare prices and place a direct order.</p></article>
          <article className="feature-card"><span className="feature-number">03</span><div className="feature-icon">✓</div><h3>Schedule pickup</h3><p>Choose a convenient time and address. Track the order through completion.</p></article>
        </div>
        
      </section>
    </>
  );
}
 
function Auth({ mode, setUser, setPage }) {
  const isLogin = mode === "login";
  const [form, setForm] = useState(isLogin ? { email: "", password: "" } : { name: "", email: "", password: "", role: "buyer" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });
 
  async function submit(event) {
    event.preventDefault();
    setError(""); setMessage("");
    try {
      const data = await api(isLogin ? "/login" : "/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (isLogin) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setUser(data.user); setPage("dashboard");
      } else {
        setMessage(data.message); setTimeout(() => setPage("login"), 900);
      }
    } catch (error) { setError(error.message); }
  }
 
  return <main className="auth-shell"><div className="auth-panel"><p className="eyebrow">{isLogin ? "Welcome back" : "Join the movement"}</p><h1>{isLogin ? "Sign in to your account" : "Create your account"}</h1><p className="muted">{isLogin ? "Pick up where you left off." : "Buy, sell and make a difference locally."}</p><Message text={error} /><Message text={message} type="success" />
    <form onSubmit={submit} className="stack-form">
      {!isLogin && <label>Full name<input value={form.name} onChange={change("name")} placeholder="Your name" required /></label>}
      <label>Email address<input type="email" value={form.email} onChange={change("email")} placeholder="you@example.com" required /></label>
      <label>Password<input type="password" value={form.password} onChange={change("password")} placeholder="Enter password" required /></label>
      {!isLogin && <label>Account type<select value={form.role} onChange={change("role")}><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="admin">Admin</option></select></label>}
      <button className="primary large" type="submit">{isLogin ? "Sign in" : "Create account"} <span>→</span></button>
    </form>
    <p className="switch-auth">{isLogin ? "New here?" : "Already have an account?"} <button onClick={() => setPage(isLogin ? "register" : "login")}>{isLogin ? "Create an account" : "Sign in"}</button></p>
    {isLogin && <div className="demo-accounts"><b>Demo accounts</b><span>Admin: admin@gmail.com / admin123</span><span>Seller: seller@gmail.com / seller123</span><span>Buyer: buyer@gmail.com / buyer123</span></div>}
  </div></main>;
}
 
function Listings({ setPage, setSelected, canBuy = true }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  useEffect(() => { api("/waste").then(setItems).catch(() => setItems([])); }, []);
  const filtered = useMemo(() => items.filter((item) => (!type || item.wasteType === type) && `${item.wasteType} ${item.location} ${item.sellerName}`.toLowerCase().includes(search.toLowerCase())), [items, search, type]);
  return <main className="page"><div className="page-title"><div><p className="eyebrow">Marketplace</p><h1>Available scrap</h1></div><span className="result-count">{filtered.length} listings</span></div>
    <div className="filters"><div className="search-input">⌕<input placeholder="Search by type, location or seller" value={search} onChange={(event) => setSearch(event.target.value)} /></div><select value={type} onChange={(event) => setType(event.target.value)}><option value="">All waste types</option>{wasteTypes.map((item) => <option key={item}>{item}</option>)}</select></div>
    <div className="listing-grid">{filtered.map((item) => <article className="listing-card" key={item.id}><div className="listing-media" style={{ height: 190, overflow: "hidden" }}>{item.image ? <img className="listing-card-image" src={assetUrl(item.image)} alt={item.wasteType} style={{ width: "100%", height: "100%", display: "block", objectFit: "cover" }} /> : <div className={`listing-placeholder ${item.wasteType.toLowerCase().replace(/[^a-z]/g, "-")}`}><span>{item.wasteType === "Metal" ? "◈" : item.wasteType === "Glass" ? "◇" : "♻"}</span></div>}</div><div className="listing-content"><div className="card-topline"><span className="tag">{item.wasteType}</span><span className="available"><span className="dot green" /> {item.orderStatus === "PENDING" ? "Awaiting seller approval" : "Available"}</span></div><h3>{item.description || `${item.wasteType} scrap`}</h3><p className="seller-line">by {item.sellerName} · {item.location || "Local pickup"}</p><div className="listing-bottom"><div><strong>₹{item.pricePerKg}</strong><small>/ kg</small><p>{item.weight} kg available</p></div><button className="outline" onClick={() => { setSelected(item.id); setPage(canBuy ? "details" : "adminListings"); }}>View details</button></div></div></article>)}</div>
    {!filtered.length && <div className="empty-state"><span>⌕</span><h3>No listings found</h3><p>Try a different search or category.</p></div>}
  </main>;
}
 
function Details({ id, user, setPage }) {
  const [item, setItem] = useState(null); const [quantity, setQuantity] = useState(""); const [bidPricePerKg, setBidPricePerKg] = useState(""); const [error, setError] = useState(""); const [message, setMessage] = useState("");
  useEffect(() => { api(`/waste/${id}`).then(setItem).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => {
    if (message) api(`/waste/${id}`).then(setItem).catch(() => {});
  }, [message, id]);
  async function placeOrder() {
    if (!user) return setPage("login");
    try {
      const data = await api("/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: id,
          quantity: Number(quantity || item.weight),
          bidPricePerKg: Number(bidPricePerKg || item.pricePerKg)
        })
      });
      setMessage(data.message);
    } catch (e) { setError(e.message); }
  }
  if (!item) return <main className="page"><Message text={error || "Loading listing..."} /></main>;
  if (user?.role === "buyer" && ["PENDING", "ACCEPTED"].includes(item.orderStatus)) {
    return <main className="page"><button className="back-button" onClick={() => setPage("listings")}>← Back to listings</button><div className="panel"><span className="tag">{item.wasteType}</span><h1>{item.orderStatus === "PENDING" ? "Request sent to seller" : "Order accepted"}</h1><p>{item.orderStatus === "PENDING" ? "Your buyer request is waiting for the seller to accept it. The listing remains visible until the seller decides." : "The seller accepted your request. You can now schedule pickup from My Orders."}</p><Message text={message} type="success" /></div></main>;
  }
  return <main className="page"><button className="back-button" onClick={() => setPage("listings")}>← Back to listings</button><div className="detail-layout"><div className={`detail-image listing-placeholder ${item.wasteType.toLowerCase().replace(/[^a-z]/g, "-")}`}>{item.image ? <img src={assetUrl(item.image)} alt={item.wasteType} /> : <span>♻</span>}</div><div className="detail-copy"><span className="tag">{item.wasteType}</span><h1>{item.description || `${item.wasteType} scrap`}</h1><p className="muted">Listed by {item.sellerName} · {item.location || "Local pickup"}</p><div className="detail-price"><strong>₹{item.pricePerKg}</strong><span>seller price / kg</span><b>₹{item.totalPrice}</b><span>estimated listing total</span></div><p>{item.weight} kg of {item.wasteType} available for responsible recycling.</p>{user?.role === "buyer" ? <div className="order-box"><label>Quantity to bid (kg)<input type="number" min="0.1" max={item.weight} step="0.1" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder={`Up to ${item.weight} kg`} /></label><label>Your bid price per kg (₹)<input type="number" min="1" step="0.01" value={bidPricePerKg} onChange={(event) => setBidPricePerKg(event.target.value)} placeholder={`Seller price ₹${item.pricePerKg}`} /></label><button className="primary large" onClick={placeOrder}>Submit bid <span>→</span></button><small className="muted">Your bid is confirmed only after the seller accepts it. Other bids can be rejected.</small></div> : !user ? <button className="primary large" onClick={() => setPage("login")}>Login to place a bid <span>→</span></button> : <p className="muted">Buyers can place bids for this listing.</p>}<Message text={error} /><Message text={message} type="success" /></div></div></main>;
}
 
function AddWaste({ setPage }) {
  const [form, setForm] = useState({ wasteType: "Plastic", weight: "", pricePerKg: getReferencePrice("Plastic"), description: "", location: "" });
  const [file, setFile] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  async function predict() {
    if (!file) return setError("Please select a waste image.");
    try {
      setError("");
      setPrediction(null);
      const result = await predictWasteFromImage(file); // AI module
      setPrediction(result);
      setForm((current) => ({ ...current, wasteType: result.predictedType, pricePerKg: result.pricePerKg }));
    } catch (e) { setError(e.message); }
  }
  async function submit(event) {
    event.preventDefault(); setError(""); setMessage("");
    const data = new FormData(); Object.entries(form).forEach(([key, value]) => data.append(key, value)); if (file) data.append("image", file);
    try { await api("/waste", { method: "POST", body: data }); setMessage("Waste listing created successfully."); setForm({ wasteType: "Plastic", weight: "", pricePerKg: getReferencePrice("Plastic"), description: "", location: "" }); setFile(null); setPrediction(null); } catch (e) { setError(e.message); }
  }
  const total = Number(form.weight || 0) * Number(form.pricePerKg || 0);
  return <main className="page narrow-page"><button className="back-button" onClick={() => setPage("dashboard")}>← Back to dashboard</button><div className="page-title"><div><p className="eyebrow">Seller workspace</p><h1>Add waste listing</h1></div></div><Message text={error} /><Message text={message} type="success" /><form className="panel stack-form" onSubmit={submit}><label>Waste image <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setFile(event.target.files[0])} /><small>JPG, PNG or WEBP · maximum 5 MB</small></label><button type="button" className="secondary" onClick={predict}>✦ Identify image with AI</button>{prediction && <div className="prediction"><span>Image waste analysis</span><strong>{prediction.predictedType} · {prediction.majorPercentage}% major waste</strong><b>Suggested price: ₹{prediction.pricePerKg}/kg</b><small>{prediction.message}</small><small>Detected as: {prediction.matchedLabel}</small><div className="prediction-breakdown">{prediction.distribution.map((item) => <div className="prediction-row" key={item.type}><span>{item.type}</span><div className="prediction-track"><i style={{ width: `${item.percentage}%` }} /></div><b>{item.percentage}%</b></div>)}</div><button type="button" className="link-button" onClick={() => setForm({ ...form, wasteType: prediction.predictedType, pricePerKg: prediction.pricePerKg })}>Use this prediction</button></div>}<div className="form-two"><label>Waste type<select value={form.wasteType} onChange={(event) => setForm({ ...form, wasteType: event.target.value, pricePerKg: getReferencePrice(event.target.value) })}>{wasteTypes.map((item) => <option key={item}>{item}</option>)}</select></label><label>Weight in kg<input type="number" min="0.1" step="0.1" value={form.weight} onChange={change("weight")} required /></label></div><div className="form-two"><label>Price per kg (₹)<input type="number" min="1" value={form.pricePerKg} onChange={change("pricePerKg")} required /></label><label>Pickup location<input value={form.location} onChange={change("location")} placeholder="City or area" /></label></div><label>Description<textarea value={form.description} onChange={change("description")} placeholder="Describe the condition and type of scrap" /></label><div className="estimate"><span>Estimated total</span><strong>₹{total.toFixed(2)}</strong><small>Weight × price per kg</small></div><button className="primary large" type="submit">Create listing <span>→</span></button></form></main>;
}
 
function MyListings({ user }) {
  const emptyForm = { wasteType: "Plastic", weight: "", pricePerKg: getReferencePrice("Plastic"), description: "", location: "" };
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
 
  async function load() {
    try {
      const data = await api("/waste");
      setItems(data.filter((item) => item.sellerId === user.id));
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, [user.id]);
 
  function startEdit(item) {
    setEditing(item.id);
    setForm({ wasteType: item.wasteType, weight: item.weight, pricePerKg: item.pricePerKg, description: item.description || "", location: item.location || "" });
    setMessage("");
  }
  async function saveEdit(event) {
    event.preventDefault();
    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => data.append(key, value));
      await api(`/waste/${editing}`, { method: "PUT", body: data });
      setEditing(null); setMessage("Listing updated successfully."); load();
    } catch (e) { setError(e.message); }
  }
  async function remove(id) {
    if (!window.confirm("Remove this listing?")) return;
    try { await api(`/waste/${id}`, { method: "DELETE" }); setMessage("Listing removed."); load(); } catch (e) { setError(e.message); }
  }
 
  return <main className="page"><div className="page-title"><div><p className="eyebrow">Seller workspace</p><h1>My listings</h1></div><span className="result-count">{items.length} active listings</span></div><Message text={error} /><Message text={message} type="success" />
    {editing && <form className="panel edit-panel stack-form" onSubmit={saveEdit}><div className="panel-heading"><h2>Edit listing #{editing}</h2><button type="button" className="link-button" onClick={() => setEditing(null)}>Cancel</button></div><div className="form-two"><label>Waste type<select value={form.wasteType} onChange={(e) => setForm({ ...form, wasteType: e.target.value, pricePerKg: getReferencePrice(e.target.value) })}>{wasteTypes.map((item) => <option key={item}>{item}</option>)}</select></label><label>Weight in kg<input type="number" min="0.1" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} required /></label></div><div className="form-two"><label>Price per kg (₹)<input type="number" min="1" value={form.pricePerKg} onChange={(e) => setForm({ ...form, pricePerKg: e.target.value })} required /></label><label>Pickup location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label></div><label>Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><button className="primary" type="submit">Save changes</button></form>}
    <div className="seller-list">{items.map((item) => <article className="seller-list-row" key={item.id}><div className={`mini-thumb listing-placeholder ${item.wasteType.toLowerCase().replace(/[^a-z]/g, "-")}`}>{item.image ? <img className="listing-card-image" src={assetUrl(item.image)} alt={item.wasteType} /> : <span>{item.wasteType === "Metal" ? "◈" : "♻"}</span>}</div><div className="seller-list-info"><span className="tag">{item.wasteType}</span><h3>{item.description || "Untitled listing"}</h3><p>{item.weight} kg · ₹{item.pricePerKg}/kg · {item.location || "Local pickup"}</p></div><div className="seller-list-actions"><span className="status">{item.status}</span><button className="small-button" onClick={() => startEdit(item)}>Edit</button><button className="small-button danger" onClick={() => remove(item.id)}>Remove</button></div></article>)}</div>
    {!items.length && <div className="panel empty-state"><h3>No active listings</h3><p>Add your first waste listing from the dashboard.</p></div>}
  </main>;
}
 
function Orders({ user, setPage }) {
  const [orders, setOrders] = useState([]); const [error, setError] = useState("");
  async function load() { try { setOrders(await api("/orders")); } catch (e) { setError(e.message); } }
  useEffect(() => { load(); }, []);
  async function status(id, next) { try { await api(`/orders/${id}/status`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }); load(); } catch (e) { setError(e.message); } }
  function updateFeedback(orderId, feedback) {
    setOrders((current) => current.map((order) => order.id === orderId ? { ...order, feedback } : order));
  }
  return <main className="page"><div className="page-title"><div><p className="eyebrow">Activity</p><h1>{user.role === "buyer" ? "My bids" : "Buyer bids"}</h1></div></div><Message text={error} /><div className="panel table-scroll"><table><thead><tr><th>Bid</th><th>Waste</th><th>{user.role === "buyer" ? "Seller" : "Buyer"}</th><th>Quantity</th><th>Bid price</th><th>Total</th><th>Status</th><th>Action</th>{user.role === "buyer" && <th>Feedback</th>}</tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td>#{order.id}<small>{new Date(order.createdAt).toLocaleDateString()}</small></td><td>{order.wasteType}</td><td>{user.role === "buyer" ? order.sellerName : order.buyerName}</td><td>{order.quantity} kg</td><td>₹{order.bidPricePerKg || (order.totalPrice / order.quantity).toFixed(2)}/kg</td><td>₹{order.totalPrice}</td><td><span className={`status status-${order.status.toLowerCase()}`}>{order.status.replace("_", " ")}</span></td><td>{user.role !== "buyer" && order.status === "PENDING" && <><button className="small-button" onClick={() => status(order.id, "ACCEPTED")}>Accept</button><button className="small-button danger" onClick={() => status(order.id, "REJECTED")}>Reject</button></>}{user.role !== "buyer" && order.status === "ACCEPTED" && <button className="small-button" onClick={() => status(order.id, "COMPLETED")}>Complete</button>}{user.role === "buyer" && order.status === "ACCEPTED" && <button className="small-button" onClick={() => setPage("pickup")}>Schedule</button>}</td>{user.role === "buyer" && <td><BuyerFeedback order={order} onSubmitted={(feedback) => updateFeedback(order.id, feedback)} /></td>}</tr>)}</tbody></table>{!orders.length && <div className="empty-state"><h3>No bids yet</h3><p>Your orders will appear here.</p></div>}</div></main>;
}
 
function BuyerFeedback({ order, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
 
  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const data = await api("/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, rating: Number(rating), comment }) });
      onSubmitted(data.feedback);
      setOpen(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }
 
  if (order.feedback) return <div style={{ minWidth: 150 }}><div aria-label={`${order.feedback.rating} out of 5 stars`} style={{ color: "#d99a24", letterSpacing: 1 }}>{"★".repeat(order.feedback.rating)}{"☆".repeat(5 - order.feedback.rating)}</div><small>{order.feedback.comment || "Rating submitted"}</small></div>;
  if (order.status !== "COMPLETED") return <small className="muted">Available after order completion</small>;
  if (!open) return <button className="small-button" onClick={() => setOpen(true)}>Rate seller</button>;
 
  return <form onSubmit={submit} style={{ minWidth: 190, display: "grid", gap: 6 }}>
    <select aria-label="Seller rating" value={rating} onChange={(event) => setRating(event.target.value)}>
      <option value="5">★★★★★ Excellent</option><option value="4">★★★★ Very good</option><option value="3">★★★ Good</option><option value="2">★★ Needs improvement</option><option value="1">★ Poor</option>
    </select>
    <textarea aria-label="Feedback comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} rows={2} placeholder="Share your experience (optional)" />
    {error && <small className="message error">{error}</small>}
    <div style={{ display: "flex", gap: 6 }}><button className="small-button" type="submit" disabled={saving}>{saving ? "Saving..." : "Submit"}</button><button className="link-button" type="button" onClick={() => setOpen(false)}>Cancel</button></div>
  </form>;
}
 
function Pickup() {
  const [orders, setOrders] = useState([]); const [pickups, setPickups] = useState([]); const [form, setForm] = useState({ orderId: "", pickupDate: "", pickupTime: "", address: "" }); const [error, setError] = useState(""); const [message, setMessage] = useState("");
  async function load() { try { const [orderData, pickupData] = await Promise.all([api("/orders"), api("/pickup")]); setOrders(orderData); setPickups(pickupData); } catch (e) { setError(e.message); } }
  useEffect(() => { load(); }, []);
  async function submit(event) { event.preventDefault(); try { const data = await api("/pickup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); setMessage(data.message); load(); } catch (e) { setError(e.message); } }
  return <main className="page narrow-page"><div className="page-title"><div><p className="eyebrow">Logistics</p><h1>Schedule a pickup</h1></div></div><Message text={error} /><Message text={message} type="success" /><form className="panel stack-form" onSubmit={submit}><label>Accepted order<select value={form.orderId} onChange={(event) => setForm({ ...form, orderId: event.target.value })} required><option value="">Select an accepted order</option>{orders.filter((order) => ["ACCEPTED", "PICKUP_SCHEDULED"].includes(order.status)).map((order) => <option key={order.id} value={order.id}>Order #{order.id} · {order.wasteType}</option>)}</select></label><div className="form-two"><label>Date<input type="date" value={form.pickupDate} onChange={(event) => setForm({ ...form, pickupDate: event.target.value })} required /></label><label>Time<input type="time" value={form.pickupTime} onChange={(event) => setForm({ ...form, pickupTime: event.target.value })} required /></label></div><label>Pickup address<textarea value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Full address for pickup" required /></label><button className="primary large">Confirm pickup <span>→</span></button></form><h2 className="subheading">Your pickup requests</h2>{pickups.map((pickup) => <div className="pickup-row" key={pickup.id}><b>Order #{pickup.orderId}</b><span>{pickup.pickupDate} at {pickup.pickupTime}</span><span>{pickup.address}</span></div>)}</main>;
}
 
function Notifications() {
  const [items, setItems] = useState([]); useEffect(() => { api("/notifications").then(setItems).catch(() => {}); }, []);
  async function markRead(id) { await api(`/notifications/${id}/read`, { method: "PUT" }); setItems(items.map((item) => item.id === id ? { ...item, read: true } : item)); }
  return <main className="page narrow-page"><div className="page-title"><div><p className="eyebrow">Updates</p><h1>Notifications</h1></div></div><div className="panel notification-list">{items.map((item) => <div className={`notification ${item.read ? "read" : ""}`} key={item.id}><span className="notification-icon">♧</span><div><b>{item.message}</b><small>{new Date(item.createdAt).toLocaleString()}</small></div>{!item.read && <button className="link-button" onClick={() => markRead(item.id)}>Mark read</button>}</div>)}{!items.length && <div className="empty-state"><h3>You're all caught up</h3><p>New activity will appear here.</p></div>}</div></main>;
}
 
function findAssistantWasteType(query) {
  return wasteTypes.find((type) => query.includes(type.toLowerCase())) ||
    (query.includes("bottle") || query.includes("pet") ? "Plastic" : null);
}
 
function sellerAssistantReply(question) {
  const query = question.trim().toLowerCase();
  const material = findAssistantWasteType(query);
 
  if (!query) return "Please ask about a material, selling time, reference price, or estimated earnings.";
 
  if (query.includes("current") || query.includes("today") || query.includes("news") || query.includes("next two") || query.includes("increase") || query.includes("decrease") || query.includes("future")) {
    return "I work offline, so I cannot read current affairs or live Indian scrap-market prices. I can still help you compare the reference rate in this app, estimate earnings, and prepare your material for sale. Check with a local recycler before deciding to wait for a price change.";
  }
 
  if (query.includes("time") || query.includes("when") || query.includes("sell now") || query.includes("wait")) {
    return "General selling guidance: contact recyclers during business hours, preferably 9:00 AM–12:00 PM or 4:00 PM–7:00 PM. Sort and dry the material before contacting buyers, and compare at least two local quotes. This is general guidance, not a live market prediction.";
  }
 
  if (query.includes("earn") || query.includes("total") || query.includes("worth") || query.includes("calculate")) {
    const weight = Number((query.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo|kilos|kilogram)/) || [])[1]);
    const rate = material ? getReferencePrice(material) : null;
    if (weight && rate) return `${weight} kg of ${material} at the app reference rate of ₹${rate}/kg is approximately ₹${(weight * rate).toFixed(2)}. Actual buyer offers may be different.`;
    return "Tell me the material and weight, for example: “How much can I earn from 20 kg plastic?”";
  }
 
  if (query.includes("price") || query.includes("rate") || query.includes("cost") || query.includes("quote")) {
    if (material) return `${material} has an app reference rate of ₹${getReferencePrice(material)}/kg. This is only a stored reference value, not a current India-wide market quote. Clean, sorted material usually receives better buyer interest.`;
    return "Tell me the material name, for example plastic, metal, paper, cardboard, e-waste, or organic waste, and I will show its app reference rate.";
  }
 
  if (material) {
    return `${material} is supported. The app reference rate is ₹${getReferencePrice(material)}/kg. Keep it separated, dry, and free from non-recyclable items before requesting buyer quotes.`;
  }
 
  return "I can help with reference prices, estimated earnings, preparation, and general selling times. Try: “What is the price of metal?”, “When should I sell bottles?”, or “How much can I earn from 10 kg cardboard?”";
}
 
function SellerAssistant() {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hello. I’m your offline Seller Assistant. Ask about reference prices, selling times, preparation, or estimated earnings." }
  ]);
  const [input, setInput] = useState("");
 
  function sendMessage(event) {
    event?.preventDefault();
    const question = input.trim();
    if (!question) return;
    setMessages((current) => [...current, { role: "user", text: question }, { role: "assistant", text: sellerAssistantReply(question) }]);
    setInput("");
  }
 
  return <section className="panel seller-assistant" style={{ marginTop: 24 }}>
    <div className="panel-heading"><div><p className="eyebrow">Seller support</p><h2>Seller Assistant</h2></div><span className="tag">Offline</span></div>
    <p className="muted"> Reference prices are stored in this app and are not live market prices.</p>
    <div className="assistant-messages" style={{ display: "grid", gap: 10, maxHeight: 260, overflowY: "auto", margin: "18px 0" }}>
      {messages.map((message, index) => <div key={`${message.role}-${index}`} style={{ justifySelf: message.role === "user" ? "end" : "start", maxWidth: "85%", padding: "10px 13px", borderRadius: 10, background: message.role === "user" ? "#6e10f0" : "#4c17eb" }}><b>{message.role === "user" ? "You" : "Assistant"}</b><div>{message.text}</div></div>)}
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
      {["What is the price of metal?", "When should I sell bottles?", "How much can I earn from 20 kg cardboard?"].map((prompt) => <button type="button" className="small-button" key={prompt} onClick={() => { setInput(prompt); }}>{prompt}</button>)}
    </div>
    <form onSubmit={sendMessage} style={{ display: "flex", gap: 8 }}>
      <input aria-label="Ask the Seller Assistant" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about selling your scrap..." />
      <button className="primary" type="submit">Ask</button>
    </form>
  </section>;
}
 
function FeedbackStars({ rating }) {
  return <span aria-label={`${rating} out of 5 stars`} style={{ color: "#d99a24", letterSpacing: 1 }}>{"★".repeat(rating)}{"☆".repeat(5 - rating)}</span>;
}
 
function FeedbackList({ items }) {
  if (!items.length) return <div className="empty-state"><h3>No feedback yet</h3><p>Buyer ratings and comments will appear here after an order is completed.</p></div>;
  return <div style={{ display: "grid", gap: 12 }}>{items.map((item) => <article key={item.id} style={{ padding: "14px 0", borderBottom: "1px solid #e7ece8" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><FeedbackStars rating={item.rating} /> <b style={{ marginLeft: 8 }}>{item.rating}/5</b></div><small className="muted">{new Date(item.createdAt).toLocaleDateString()}</small></div><p style={{ margin: "8px 0 4px" }}><b>{item.buyerName}</b> · {item.wasteType}{item.listingDescription ? ` · ${item.listingDescription}` : ""}</p><p className="muted" style={{ margin: 0 }}>{item.comment || "No written comment."}</p></article>)}</div>;
}
 
function SellerFeedbackPage() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => { api("/feedback").then(setItems).catch((e) => setError(e.message)); }, []);
  const average = items.length ? (items.reduce((total, item) => total + Number(item.rating), 0) / items.length).toFixed(1) : "—";
  return <main className="page"><div className="page-title"><div><p className="eyebrow">Seller workspace</p><h1>Buyer feedback</h1><p className="muted">See ratings and comments connected to your listings.</p></div><div className="stat-card" style={{ minWidth: 130 }}><strong>{average}</strong><small>Average rating · {items.length} review{items.length === 1 ? "" : "s"}</small></div></div><Message text={error} /><section className="panel"><FeedbackList items={items} /></section></main>;
}
 
function Dashboard({ user, setPage }) {
  <image scr="C:\Users\nagu\Documents\fproject\smart-scrap-trade\frontend\src\bottelglass.webp"></image>
  const [stats, setStats] = useState(null); const [listings, setListings] = useState([]); const [users, setUsers] = useState([]); const [feedback, setFeedback] = useState([]);
  useEffect(() => {
    if (user.role === "admin") {
      api("/admin/statistics").then(setStats); api("/users").then(setUsers); api("/admin/waste").then(setListings);
    } else if (user.role === "seller") {
      Promise.all([api("/waste"), api("/feedback")]).then(([waste, reviews]) => {
        setListings(waste.filter((item) => item.sellerId === user.id));
        setFeedback(reviews);
      }).catch(() => {});
    }
  }, [user]);
  if (user.role === "admin") return <main className="page"><div className="page-title"><div><p className="eyebrow">Administration</p></div><button className="primary" onClick={() => setPage("notifications")}>View updates →</button></div><div className="stats-grid">{stats && Object.entries(stats).map(([key, value]) => <div className="stat-card" key={key}><span>{key === "totalUsers" ? "◉" : key === "totalOrders" ? "▣" : "♻"}</span><strong>{value}</strong><small>{key.replace(/[A-Z]/g, " $&").replace(/^./, (x) => x.toUpperCase())}</small></div>)}</div><div className="dashboard-columns"><section className="panel"><div className="panel-heading"><h2>Recent users</h2><button className="link-button" onClick={() => setPage("users")}>View all</button></div>{users.slice(-5).reverse().map((item) => <div className="person-row" key={item.id}><span className="avatar">{item.name[0]}</span><div><b>{item.name}</b><small>{item.email}</small></div><span className="tag">{item.role}</span></div>)}</section><section className="panel"><div className="panel-heading"><h2>Waste listings</h2><button className="link-button" onClick={() => setPage("adminListings")}>Manage</button></div>{listings.slice(0, 4).map((item) => <div className="simple-row" key={item.id}><span className="tag">{item.wasteType}</span><b>₹{item.pricePerKg}/kg</b><span>{item.status}</span></div>)}</section></div></main>;
  return <main className="page"><div className="page-title"><div><p className="eyebrow">{user.role === "seller" ? "Seller workspace" : "Buyer workspace"}</p><p className="muted">{user.role === "seller" ? "Manage your listings and keep materials moving." : "Find useful materials and keep them in circulation."}</p></div></div><div className="quick-grid">{user.role === "seller" ? <><button className="quick-card" onClick={() => setPage("add")}><span>＋</span><b>Add a waste listing</b><small>Upload, predict and publish</small></button><button className="quick-card" onClick={() => setPage("myListings")}><span>▤</span><b>My listings</b><small>{listings.length} active listings</small></button><button className="quick-card" onClick={() => setPage("orders")}><span>▣</span><b>View orders</b><small>Manage buyer requests</small></button></> : <><button className="quick-card" onClick={() => setPage("listings")}><span>⌕</span><b>Browse scrap</b><small>Find materials near you</small></button><button className="quick-card" onClick={() => setPage("orders")}><span>▣</span><b>My bids</b><small>Track your requests</small></button><button className="quick-card" onClick={() => setPage("pickup")}><span>⌖</span><b>Schedule pickup</b><small>Choose a time that works</small></button></>}</div>{user.role === "seller" && <><section className="panel" style={{ marginTop: 24 }}><div className="panel-heading"><div><p className="eyebrow">Customer voice</p><h2>Recent feedback</h2></div><button className="link-button" onClick={() => setPage("feedback")}>View all →</button></div><FeedbackList items={feedback.slice(0, 3)} /></section><SellerAssistant /></>}</main>;
}
 
function AdminList({ users = false, setPage }) {
  const [items, setItems] = useState([]); const [message, setMessage] = useState("");
  useEffect(() => { api(users ? "/users" : "/admin/waste").then(setItems).catch(() => {}); }, [users]);
  async function remove(id) { try { await api(`/waste/${id}`, { method: "DELETE" }); setItems(items.map((item) => item.id === id ? { ...item, status: "REMOVED" } : item)); setMessage("Listing removed."); } catch (e) { setMessage(e.message); } }
  return <main className="page"><button className="back-button" onClick={() => setPage("dashboard")}>← Back to dashboard</button><div className="page-title"><div><p className="eyebrow">Administration</p><h1>{users ? "All users" : "All waste listings"}</h1></div></div><Message text={message} type={message === "Listing removed." ? "success" : "error"} /><div className="panel table-scroll"><table><thead><tr>{users ? <><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></> : <><th>Listing</th><th>Seller</th><th>Weight</th><th>Price</th><th>Status</th><th>Action</th></>}</tr></thead><tbody>{items.map((item) => users ? <tr key={item.id}><td>{item.name}</td><td>{item.email}</td><td><span className="tag">{item.role}</span></td><td>{new Date(item.createdAt).toLocaleDateString()}</td></tr> : <tr key={item.id}><td><b>{item.wasteType}</b><small>{item.description}</small></td><td>{item.sellerName}</td><td>{item.weight} kg</td><td>₹{item.pricePerKg}/kg</td><td><span className="status">{item.status}</span></td><td>{item.status === "AVAILABLE" && <button className="small-button danger" onClick={() => remove(item.id)}>Remove</button>}</td></tr>)}</tbody></table></div></main>;
}
 
function Profile({ user }) {
  return <main className="page narrow-page"><div className="page-title"><div><p className="eyebrow">Account</p><h1>Your profile</h1></div></div><div className="panel profile-card"><div className="profile-avatar">{user.name[0]}</div><h2>{user.name}</h2><span className="tag">{user.role}</span><div className="profile-details"><div><small>Email</small><b>{user.email}</b></div><div><small>Account ID</small><b>#{user.id}</b></div></div></div></main>;
}
 
export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const [page, setPage] = useState("home"); const [selected, setSelected] = useState(null);
  const [, setRatesLoaded] = useState(false);
  useEffect(() => { loadRates().then(() => setRatesLoaded(true)); }, []);
  function navigate(nextPage) { setPage(nextPage); window.scrollTo(0, 0); }
  function logout() { localStorage.removeItem("token"); localStorage.removeItem("user"); setUser(null); navigate("home"); }
  let content = <Home setPage={navigate} />;
  if (page === "login" || page === "register") content = <Auth mode={page} setUser={setUser} setPage={navigate} />;
  if (page === "listings") content = <Listings setPage={navigate} setSelected={setSelected} />;
  if (page === "details") content = <Details id={selected} user={user} setPage={navigate} />;
  if (page === "add") content = user?.role === "seller" ? <AddWaste setPage={navigate} /> : content;
  if (page === "dashboard") content = user ? <Dashboard user={user} setPage={navigate} /> : <Auth mode="login" setUser={setUser} setPage={navigate} />;
  if (page === "orders") content = user ? <Orders user={user} setPage={navigate} /> : content;
  if (page === "history") content = user ? <OrderHistory user={user} api={api} setPage={navigate} /> : content;
  if (page === "pickup") content = user ? <Pickup /> : content;
  if (page === "notifications") content = user ? <Notifications /> : content;
  if (page === "users") content = user?.role === "admin" ? <AdminList users setPage={navigate} /> : content;
  if (page === "adminListings") content = user?.role === "admin" ? <AdminList setPage={navigate} /> : <Listings setPage={navigate} setSelected={setSelected} canBuy={false} />;
  if (page === "myListings") content = user?.role === "seller" ? <MyListings user={user} /> : content;
  if (page === "feedback") content = user?.role === "seller" ? <SellerFeedbackPage /> : content;
  if (page === "profile") content = user ? <Profile user={user} /> : content;
  return <div className="app"><Header user={user} page={page} setPage={navigate} logout={logout} />{content}<footer><div><b><span className="brand-mark">♻</span> Smart Scrap</b><span>Building a cleaner tomorrow, one transaction at a time.</span></div><span>Smart recycling marketplace</span></footer></div>;
}