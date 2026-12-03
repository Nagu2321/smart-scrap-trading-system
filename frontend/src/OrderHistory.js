import React, { useEffect, useMemo, useState } from "react";
 
// Order history for buyers (purchases) and sellers (sales).
// Props come from App.js: user, api (fetch helper), setPage.
 
const FILTERS = [
  ["all", "All"],
  ["COMPLETED", "Completed"],
  ["active", "In progress"],
  ["REJECTED", "Rejected"]
];
 
const formatDate = (value) => (value ? new Date(value).toLocaleString() : "—");
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const statusText = (status) => String(status || "").replace(/_/g, " ");
 
function Detail({ label, children }) {
  return (
    <div style={{ minWidth: 170 }}>
      <small className="muted" style={{ display: "block" }}>{label}</small>
      <b>{children || "—"}</b>
    </div>
  );
}
 
function OrderDetails({ order, role }) {
  const item = order.item || {};
  const isBuyer = role === "buyer";
  const otherName = isBuyer ? order.sellerName : order.buyerName;
  const otherEmail = isBuyer ? order.sellerEmail : order.buyerEmail;
 
  return (
    <div style={{ padding: "16px 0 4px", borderTop: "1px solid #e7ece8", marginTop: 14, display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
        <Detail label="Order ID">#{order.id}</Detail>
        <Detail label="Placed on">{formatDate(order.createdAt)}</Detail>
        <Detail label="Last updated">{formatDate(order.updatedAt || order.createdAt)}</Detail>
        <Detail label={isBuyer ? "Seller" : "Buyer"}>{otherName}</Detail>
        <Detail label={isBuyer ? "Seller email" : "Buyer email"}>{otherEmail}</Detail>
      </div>
 
      <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
        <Detail label="Material">{order.wasteType}</Detail>
        <Detail label="Quantity">{order.quantity} kg</Detail>
        <Detail label="Listed price">{item.listingPricePerKg != null ? `${money(item.listingPricePerKg)}/kg` : "—"}</Detail>
        <Detail label="Bid price">{money(order.bidPricePerKg)}/kg</Detail>
        <Detail label="Total amount">{money(order.totalPrice)}</Detail>
        <Detail label="Pickup location (listing)">{item.location || "Local pickup"}</Detail>
      </div>
 
      {item.description ? <div><small className="muted" style={{ display: "block" }}>Listing description</small><span>{item.description}</span></div> : null}
 
      <div>
        <small className="muted" style={{ display: "block", marginBottom: 6 }}>Pickup details</small>
        {order.pickup ? (
          <span><b>{order.pickup.pickupDate}</b> at <b>{order.pickup.pickupTime}</b> · {order.pickup.address}</span>
        ) : (
          <span className="muted">No pickup scheduled yet.</span>
        )}
      </div>
 
      <div>
        <small className="muted" style={{ display: "block", marginBottom: 6 }}>Status timeline</small>
        <div style={{ display: "grid", gap: 6 }}>
          {(order.history || []).map((step, index) => (
            <div key={`${step.status}-${index}`} style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <span className={`status status-${String(step.status).toLowerCase()}`}>{statusText(step.status)}</span>
              <small className="muted">{formatDate(step.at)}</small>
            </div>
          ))}
        </div>
      </div>
 
      <div>
        <small className="muted" style={{ display: "block", marginBottom: 6 }}>Feedback</small>
        {order.feedback ? (
          <div>
            <span aria-label={`${order.feedback.rating} out of 5 stars`} style={{ color: "#d99a24", letterSpacing: 1 }}>
              {"★".repeat(order.feedback.rating)}{"☆".repeat(5 - order.feedback.rating)}
            </span>{" "}
            <b>{order.feedback.rating}/5</b>
            <div className="muted">{order.feedback.comment || "No written comment."}</div>
          </div>
        ) : (
          <span className="muted">{order.status === "COMPLETED" ? "No rating given yet." : "Available after the order is completed."}</span>
        )}
      </div>
    </div>
  );
}
 
export default function OrderHistory({ user, api, setPage }) {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
 
  useEffect(() => {
    api("/orders")
      .then(setOrders)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [api]);
 
  const isBuyer = user.role === "buyer";
  const title = user.role === "buyer" ? "Purchase history" : user.role === "seller" ? "Sales history" : "All order history";
 
  const completed = orders.filter((order) => order.status === "COMPLETED");
  const completedTotal = completed.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);
  const completedKg = completed.reduce((sum, order) => sum + Number(order.quantity || 0), 0);
 
  const visible = useMemo(() => {
    const text = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "active" ? ["PENDING", "ACCEPTED"].includes(order.status) : order.status === filter);
      const haystack = `${order.id} ${order.wasteType} ${order.buyerName} ${order.sellerName} ${order.item?.description || ""}`.toLowerCase();
      return matchesFilter && (!text || haystack.includes(text));
    });
  }, [orders, filter, search]);
 
  return (
    <main className="page">
      <div className="page-title">
        <div>
          <p className="eyebrow">{isBuyer ? "Buyer workspace" : user.role === "seller" ? "Seller workspace" : "Administration"}</p>
          <h1>{title}</h1>
          <p className="muted">Every bid and order with its date, amount, people involved and full status trail.</p>
        </div>
        <span className="result-count">{visible.length} of {orders.length} orders</span>
      </div>
 
      {error ? <div className="message error">{error}</div> : null}
 
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="stat-card"><strong>{orders.length}</strong><small>Total orders</small></div>
        <div className="stat-card"><strong>{completed.length}</strong><small>Completed</small></div>
        <div className="stat-card"><strong>{completedKg.toFixed(1)} kg</strong><small>{isBuyer ? "Material bought" : "Material sold"}</small></div>
        <div className="stat-card"><strong>{money(completedTotal)}</strong><small>{isBuyer ? "Total spent" : "Total earned"}</small></div>
      </div>
 
      <div className="filters">
        <div className="search-input">⌕
          <input placeholder="Search by material, person or order number" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" className={filter === key ? "small-button" : "link-button"} onClick={() => setFilter(key)}>{label}</button>
          ))}
        </div>
      </div>
 
      <div style={{ display: "grid", gap: 14 }}>
        {visible.map((order) => {
          const open = openId === order.id;
          const otherName = isBuyer ? order.sellerName : order.buyerName;
          return (
            <article className="panel" key={order.id}>
              <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                  <div style={{ width: 64, height: 64, borderRadius: 10, overflow: "hidden", background: "#eef3ef", display: "grid", placeItems: "center", flexShrink: 0 }}>
                    {order.item?.image ? <img src={order.item.image} alt={order.wasteType} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 26 }}>♻</span>}
                  </div>
                  <div>
                    <span className="tag">{order.wasteType}</span>
                    <h3 style={{ margin: "6px 0 2px" }}>{order.item?.description || `${order.wasteType} scrap`}</h3>
                    <small className="muted">
                      Order #{order.id} · {formatDate(order.createdAt)} · {isBuyer ? "Seller" : "Buyer"}: {otherName}
                    </small>
                  </div>
                </div>
 
                <div style={{ textAlign: "right" }}>
                  <strong>{money(order.totalPrice)}</strong>
                  <div><small className="muted">{order.quantity} kg × {money(order.bidPricePerKg)}/kg</small></div>
                  <div style={{ marginTop: 6, display: "flex", gap: 8, justifyContent: "flex-end", alignItems: "center" }}>
                    <span className={`status status-${String(order.status).toLowerCase()}`}>{statusText(order.status)}</span>
                    <button type="button" className="small-button" onClick={() => setOpenId(open ? null : order.id)}>
                      {open ? "Hide details" : "View details"}
                    </button>
                  </div>
                </div>
              </div>
 
              {open ? <OrderDetails order={order} role={user.role} /> : null}
            </article>
          );
        })}
      </div>
 
      {!loading && !visible.length ? (
        <div className="panel empty-state">
          <h3>{orders.length ? "No orders match your filters" : "No order history yet"}</h3>
          <p>{orders.length ? "Try a different filter or search." : isBuyer ? "Place a bid on a listing and it will appear here." : "Orders from buyers will appear here."}</p>
          {!orders.length && isBuyer ? <button className="primary" onClick={() => setPage("listings")}>Browse scrap</button> : null}
        </div>
      ) : null}
    </main>
  );
}

