import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorScreen from "../components/ErrorScreen";

function getErrorMessage(json: any, fallback: string) {
  if (typeof json?.detail === "string") return json.detail;
  if (typeof json?.message === "string") return json.message;
  if (typeof json?.error === "string") return json.error;
  return fallback;
}

export default function CartPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const redirectingRef = useRef(false);
  const mountedRef = useRef(true);

  const [cart, setCart] = useState<any>({ items: [] });
  const [totals, setTotals] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [street, setStreet] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("");

  const [deliveryMethod, setDeliveryMethod] = useState("standard");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);

  const [rateLimited, setRateLimited] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const [highlightErrors, setHighlightErrors] = useState(false);

  // CLEANUP
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // AUTH REDIRECT
  const redirectToLogin = () => {
    if (redirectingRef.current) return;
    redirectingRef.current = true;
    setLoading(false);
    navigate("/login", { replace: true, state: { from: "/cart" } });
  };

  // RATE LIMIT
  const handleRateLimit = () => {
    if (!mountedRef.current) return;
    setRateLimited(true);
    setPageError(null);
    setError(null);
    setSuccess(null);
    setMessageType(null);
    setLoading(false);
  };

  // SERVER ERROR
  const handleServerError = (message?: string) => {
    if (!mountedRef.current) return;
    setPageError(message || "Something went wrong on the server. Please try again later.");
    setRateLimited(false);
    setError(null);
    setSuccess(null);
    setMessageType(null);
    setLoading(false);
  };

  // NETWORK ERROR
  const handleUnexpectedError = () => {
    if (!mountedRef.current) return;
    setPageError("Something went wrong. Please check your connection and try again.");
    setRateLimited(false);
    setError(null);
    setSuccess(null);
    setMessageType(null);
    setLoading(false);
  };

  // LOAD CART
  const fetchCart = async (): Promise<boolean> => {
    if (redirectingRef.current) return false;
    try {
      const res = await fetch("/api/cart/", { method: "GET", credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return false; }
        if (res.status === 429) { handleRateLimit(); return false; }
        if (res.status >= 500) { handleServerError("Something went wrong on the server while loading your cart."); return false; }
        if (mountedRef.current) setError(getErrorMessage(json, `Failed to load cart (${res.status}).`));
        return false;
      }
      if (!mountedRef.current) return false;
      setCart(json && Array.isArray(json.items) ? json : { items: [] });
      return true;
    } catch (err) { if (redirectingRef.current) return false; console.error("Load cart failed:", err); handleUnexpectedError(); return false; }
  };

  // LOAD TOTALS
  const fetchTotals = async (): Promise<boolean> => {
    if (redirectingRef.current) return false;
    try {
      const res = await fetch("/api/cart/totals", { method: "GET", credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return false; }
        if (res.status === 429) { handleRateLimit(); return false; }
        if (res.status >= 500) { handleServerError("Something went wrong while calculating your cart total."); return false; }
        if (mountedRef.current) setError(getErrorMessage(json, `Failed to load totals (${res.status}).`));
        return false;
      }
      if (!mountedRef.current) return false;
      setTotals(json); return true;
    } catch (err) { if (redirectingRef.current) return false; console.error("Load totals failed:", err); handleUnexpectedError(); return false; }
  };

  // LOAD PROFILE
  const fetchProfile = async (): Promise<boolean> => {
    if (redirectingRef.current) return false;
    try {
      const res = await fetch("/api/auth/profile", { method: "GET", credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) { if (res.status === 401) { redirectToLogin(); return false; } return false; }
      if (!mountedRef.current) return false;
      if (json.shipping_address) {
        const parts = json.shipping_address.split(",").map((p: string) => p.trim());
        setStreet(parts[0] || ""); setHouseNumber(parts[1] || ""); setCity(parts[2] || ""); setPostalCode(parts[3] || ""); setCountry(parts[4] || "");
      }
      return true;
    } catch (err) { if (redirectingRef.current) return false; console.error("Load profile failed:", err); return false; }
  };

  // INITIAL LOAD
  useEffect(() => {
    if (authLoading) return;
    if (!user) { redirectToLogin(); return; }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      const cartLoaded = await fetchCart(); if (cancelled || redirectingRef.current) return;
      if (!cartLoaded) { setLoading(false); return; }
      const totalsLoaded = await fetchTotals(); if (cancelled || redirectingRef.current) return;
      if (!totalsLoaded) { setLoading(false); return; }
      await fetchProfile(); if (cancelled || redirectingRef.current) return;
      setLoading(false);
    };
    load(); return () => { cancelled = true; };
  }, [authLoading, user]);

  // UPDATE QUANTITY
  const updateQuantity = async (productId: number, quantity: number) => {
    if (redirectingRef.current) return;
    setError(null); setSuccess(null); setMessageType(null);
    try {
      const res = await fetch(`/api/cart/item/${productId}`, { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quantity }) });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status >= 500) { handleServerError("Something went wrong while updating your cart."); return; }
        setError(getErrorMessage(json, `Failed to update quantity (${res.status}).`)); setMessageType('error');
        setTimeout(() => { setError(null); setMessageType(null); }, 3000); return;
      }
      if (!mountedRef.current) return;
      setCart(json && Array.isArray(json.items) ? json : { items: [] });
      const totalsLoaded = await fetchTotals();
      if (totalsLoaded && mountedRef.current) { setSuccess("Quantity updated!"); setMessageType('success'); setTimeout(() => { setSuccess(null); setMessageType(null); }, 3000); }
    } catch (err) { if (redirectingRef.current) return; console.error("Update quantity failed:", err); handleUnexpectedError(); }
  };

  // REMOVE ITEM
  const removeItem = async (productId: number) => {
    if (redirectingRef.current) return;
    setError(null); setSuccess(null); setMessageType(null);
    try {
      const res = await fetch(`/api/cart/item/${productId}`, { method: "DELETE", credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status >= 500) { handleServerError("Something went wrong while removing this item."); return; }
        setError(getErrorMessage(json, `Failed to remove item (${res.status}).`)); setMessageType('error');
        setTimeout(() => { setError(null); setMessageType(null); }, 3000); return;
      }
      if (!mountedRef.current) return;
      setCart(json && Array.isArray(json.items) ? json : { items: [] });
      setSuccess("Item removed!"); setMessageType('success');
      setTimeout(() => { setSuccess(null); setMessageType(null); }, 3000);
      await fetchTotals();
    } catch (err) { if (redirectingRef.current) return; console.error("Remove item failed:", err); handleUnexpectedError(); }
  };

  // CLEAR CART
  const clearCart = async () => {
    if (redirectingRef.current) return;
    setError(null); setSuccess(null); setMessageType(null);
    try {
      const res = await fetch("/api/cart/clear", { method: "POST", credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status >= 500) { handleServerError("Something went wrong while clearing your cart."); return; }
        setError(getErrorMessage(json, `Failed to clear cart (${res.status}).`)); setMessageType('error');
        setTimeout(() => { setError(null); setMessageType(null); }, 3000); return;
      }
      if (!mountedRef.current) return;
      setCart({ items: [] });
      setTotals({ subtotal: 0, tax: 0, total: 0 });
      setSuccess("Cart cleared!"); setMessageType('success');
      setTimeout(() => { setSuccess(null); setMessageType(null); }, 3000);
    } catch (err) { if (redirectingRef.current) return; console.error("Clear cart failed:", err); handleUnexpectedError(); }
  };

  // PAY WITH PAYPAL
  const payWithPayPal = async () => {
    if (redirectingRef.current) return;
    setError(null); setSuccess(null); setMessageType(null);
    setHighlightErrors(true);
    const missing = !street || !houseNumber || !city || !postalCode || !country;
    if (missing) { setError("Please fill in all shipping fields."); setMessageType('error'); setTimeout(() => { setError(null); setMessageType(null); }, 3000); return; }
    const fullAddress = `${street}, ${houseNumber}, ${city}, ${postalCode}, ${country}`;
    try {
      const orderRes = await fetch("/api/orders/", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ shipping_address: fullAddress, delivery_method: deliveryMethod }) });
      let orderJson: any = {}; try { orderJson = await orderRes.json(); } catch { orderJson = {}; }
      if (!orderRes.ok) {
        if (orderRes.status === 401) { redirectToLogin(); return; }
        if (orderRes.status === 429) { handleRateLimit(); return; }
        if (orderRes.status >= 500) { handleServerError("Something went wrong while creating your order. Please try again later."); return; }
        setError(getErrorMessage(orderJson, `Failed to create order (${orderRes.status}).`)); setMessageType('error'); setTimeout(() => { setError(null); setMessageType(null); }, 3000); return;
      }
      const orderId = orderJson.id;
      if (!orderId) { setError("The order was created, but no order ID was returned."); return; }
      const payRes = await fetch("/api/payment/create", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: orderId }) });
      let payJson: any = {}; try { payJson = await payRes.json(); } catch { payJson = {}; }
      if (!payRes.ok) {
        if (payRes.status === 401) { redirectToLogin(); return; }
        if (payRes.status === 429) { handleRateLimit(); return; }
        if (payRes.status >= 500) { handleServerError("Something went wrong while starting the payment. Please try again later."); return; }
        setError(getErrorMessage(payJson, `Failed to start PayPal payment (${payRes.status}).`)); setMessageType('error'); setTimeout(() => { setError(null); setMessageType(null); }, 3000); return;
      }
      if (!payJson.approval_url) { setError("PayPal did not return a payment link. Please try again."); setMessageType('error'); setTimeout(() => { setError(null); setMessageType(null); }, 3000); return; }
      window.location.href = payJson.approval_url;
    } catch (err) { if (redirectingRef.current) return; console.error("PayPal payment failed:", err); handleUnexpectedError(); }
  };

  // AUTH LOADING
  if (authLoading) {
    return <div className="cart-root"><CartLoading /></div>;
  }

  // NOT AUTHENTICATED
  if (!user) { return null; }

  // CART LOADING
  if (loading) { return <div className="cart-root"><CartLoading /></div>; }

  // RATE LIMIT
  if (rateLimited) {
    return (
      <ErrorScreen
        icon="⏱"
        title="Too Many Requests"
        message="You're sending requests too quickly. Please wait a moment and try again."
        variant="warning"
        autoRetry={true}
        retryDelay={5000}
      />
    );
  }

  // PAGE ERROR
  if (pageError) {
    return (
      <ErrorScreen
        icon="⚠"
        title="Something went wrong"
        message={pageError}
        variant="error"
      />
    );
  }

  return (
    <div className="cart-root">
      <style>{`
        /* =====================================================
           CART PAGE - Warm Minimalist Theme
           ===================================================== */
        
        :root {
          --bg: #faf8f5; --bg-elevated: #ffffff; --bg-muted: #f3f0eb;
          --fg: #1c1a18; --fg-muted: #6b6660; --fg-subtle: #a8a098;
          --brand: #c45d3d; --brand-light: #d97a5a; --brand-pale: #fceee8; --brand-dark: #9d4a2f;
          --accent: #7d9b76; --accent-light: #9abd93; --accent-pale: #eef5ed;
          --success: #6b8e5c; --success-pale: #eef5ec;
          --error: #c04d4d; --error-pale: #fceeee;
          --warning: #c9823c; --warning-pale: #fdf3e7;
          --border: #e8e4df; --border-strong: #ddd8d3;
          --shadow-sm: 0 1px 2px rgba(28,26,24,0.04), 0 1px 4px rgba(28,26,24,0.03);
          --shadow-md: 0 4px 12px rgba(28,26,24,0.06), 0 2px 4px rgba(28,26,24,0.04);
          --shadow-lg: 0 12px 32px rgba(28,26,24,0.08), 0 4px 12px rgba(28,26,24,0.05);
          --shadow-xl: 0 20px 48px rgba(28,26,24,0.1), 0 8px 16px rgba(28,26,24,0.06);
          --radius-sm: 8px; --radius-md: 12px; --radius-lg: 16px; --radius-xl: 24px; --radius-full: 9999px;
          --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-spring: 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .cart-root { min-height: 100vh; background: var(--bg); color: var(--fg); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

        .page-wrapper { max-width: 1100px; margin: 0 auto; padding: 32px 24px; }

        .header-bar { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-bottom: 40px; flex-wrap: wrap; }

        .brand { font-size: 28px; font-weight: 800; color: var(--fg); letter-spacing: -0.02em; text-decoration: none; display: flex; align-items: center; gap: 10px; }
        .brand-mark { width: 40px; height: 40px; border-radius: 10px; background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%); display: flex; align-items: center; justify-content: center; color: white; font-size: 18px; box-shadow: var(--shadow-md); }

        .back-link { padding: 10px 20px; border-radius: var(--radius-full); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 14px; text-decoration: none; transition: all var(--transition-fast); box-shadow: var(--shadow-sm); }
        .back-link:hover { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); }

        .toast { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); padding: 14px 24px; border-radius: var(--radius-lg); font-weight: 600; font-size: 14px; box-shadow: var(--shadow-xl); z-index: 1000; animation: toastIn 0.4s var(--transition-spring); }
        .toast.success { background: var(--success-pale); border: 1px solid var(--success); color: var(--success); }
        .toast.error { background: var(--error-pale); border: 1px solid var(--error); color: var(--error); }
        .toast.warning { background: var(--warning-pale); border: 1px solid var(--warning); color: var(--warning); }

        @keyframes toastIn { from { opacity: 0; transform: translate(-50%, -10px); } to { opacity: 1; transform: translate(-50%, 0); } }

        .layout { display: grid; grid-template-columns: 1fr 420px; gap: 24px; align-items: start; }

        .card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 24px; box-shadow: var(--shadow-sm); }

        .section-title { font-size: 20px; font-weight: 700; color: var(--fg); margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
        .section-title::after { content: ""; flex: 1; height: 2px; background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%); border-radius: var(--radius-full); }

        /* Cart Items */
        .cart-items { display: flex; flex-direction: column; gap: 12px; }
        .cart-item { display: flex; gap: 16px; padding: 16px; background: var(--bg-muted); border-radius: var(--radius-lg); border: 1px solid var(--border); transition: all var(--transition-fast); }
        .cart-item:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); }
        .cart-item-image { width: 72px; height: 72px; border-radius: var(--radius-md); background: var(--bg-elevated); display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0; }
        .cart-item-image img { width: 100%; height: 100%; object-fit: contain; padding: 8px; }
        .cart-item-info { flex: 1; min-width: 0; }
        .cart-item-name { font-size: 15px; font-weight: 600; color: var(--fg); line-height: 1.35; margin-bottom: 6px; }
        .cart-item-price { font-size: 13.5px; color: var(--fg-muted); font-weight: 500; }
        .cart-item-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

        .qty-group { display: flex; align-items: center; gap: 8px; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-full); padding: 4px 8px; }
        .qty-btn { width: 32px; height: 32px; border-radius: var(--radius-full); background: transparent; border: none; color: var(--fg-muted); cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; font-size: 16px; }
        .qty-btn:hover:not(:disabled) { background: var(--brand-pale); color: var(--brand); }
        .qty-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .qty-value { font-weight: 600; color: var(--fg); min-width: 28px; text-align: center; font-size: 14px; }

        .remove-btn { padding: 8px 14px; border-radius: var(--radius-md); background: var(--error-pale); border: 1px solid var(--error); color: var(--error); font-weight: 600; font-size: 13px; cursor: pointer; transition: all var(--transition-fast); }
        .remove-btn:hover { background: var(--error); color: white; }

        .clear-btn { margin-top: 16px; padding: 12px 20px; border-radius: var(--radius-md); background: transparent; border: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 14px; cursor: pointer; transition: all var(--transition-fast); width: 100%; }
        .clear-btn:hover { background: var(--error-pale); border-color: var(--error); color: var(--error); }

        /* Shipping Form */
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .form-field { display: flex; flex-direction: column; gap: 6px; }
        .form-field.full-width { grid-column: 1 / -1; }
        .form-label { font-size: 13px; font-weight: 600; color: var(--fg-muted); text-transform: uppercase; letter-spacing: 0.04em; }
        .form-input { padding: 14px 16px; border-radius: var(--radius-md); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg); font-size: 15px; font-family: inherit; transition: all var(--transition-fast); box-shadow: var(--shadow-sm); }
        .form-input:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md); }
        .form-input::placeholder { color: var(--fg-subtle); }
        .form-input.error { border-color: var(--error); background: var(--error-pale); }
        .form-select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b6660' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 16px center; padding-right: 48px; }

        .btn-primary { width: 100%; padding: 16px 24px; border-radius: var(--radius-md); background: var(--brand); border: none; color: white; font-weight: 600; font-size: 15px; cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25); margin-top: 8px; }
        .btn-primary:hover:not(:disabled) { background: var(--brand-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35); }
        .btn-primary:active:not(:disabled) { transform: translateY(0); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Totals */
        .totals-list { display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px; }
        .total-row { display: flex; justify-content: space-between; align-items: center; font-size: 15px; }
        .total-row.grand { font-size: 18px; font-weight: 800; color: var(--brand); padding-top: 8px; border-top: 1px solid var(--border); margin-top: 4px; }
        .total-label { color: var(--fg-muted); }
        .total-value { font-weight: 600; color: var(--fg); }
        .total-row.grand .total-value { color: var(--brand); }

        /* Empty State */
        .empty-state { text-align: center; padding: 60px 24px; color: var(--fg-muted); }
        .empty-icon { font-size: 48px; margin-bottom: 16px; opacity: 0.5; }
        .empty-title { font-size: 18px; font-weight: 600; color: var(--fg); margin-bottom: 8px; }
        .empty-desc { font-size: 14px; line-height: 1.6; }

        /* Loading */
        .cart-loading { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--bg); }
        .loading-card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 48px 32px; text-align: center; box-shadow: var(--shadow-lg); color: var(--brand); font-weight: 700; font-size: 18px; }

        @media (max-width: 900px) {
          .layout { grid-template-columns: 1fr; }
          .header-bar { flex-direction: column; align-items: stretch; }
        }

        @media (max-width: 600px) {
          .form-grid { grid-template-columns: 1fr; }
          .brand { font-size: 24px; }
          .brand-mark { width: 36px; height: 36px; font-size: 16px; }
        }
      `}</style>

      <div className="page-wrapper">
        <header className="header-bar">
          <a href="/" className="brand" onClick={() => navigate("/")}>
            <span className="brand-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
              </svg>
            </span>
            Ecommarce
          </a>
          <Link to="/" className="back-link">← Back to Store</Link>
        </header>

        {(error || success) && (
          <div className={`toast ${messageType}`}>{error || success}</div>
        )}

        <div className="layout">
          <section className="card" style={{ flex: 1 }}>
            <h2 className="section-title">Your Cart</h2>
            {cart.items.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🛒</div>
                <div className="empty-title">Your cart is empty</div>
                <div className="empty-desc">Looks like you haven't added anything yet.</div>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.items.map((item: any) => (
                    <article key={item.product_id} className="cart-item">
                      <div className="cart-item-image">
                        <img
                          src={item.image_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23f3f0eb'/%3E%3Ctext x='50%25' y='50%25' font-size='42' fill='%23a8a098' text-anchor='middle' dominant-baseline='middle'%3ENo Image%3C/text%3E%3C/svg%3E"}
                          alt={item.name}
                          loading="lazy"
                        />
                      </div>
                      <div className="cart-item-info">
                        <h3 className="cart-item-name">{item.name}</h3>
                        <div className="cart-item-price">${Number(item.price).toFixed(2)} × {item.quantity}</div>
                      </div>
                      <div className="cart-item-actions">
                        <div className="qty-group">
                          <button className="qty-btn" onClick={() => updateQuantity(item.product_id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">−</button>
                          <span className="qty-value">{item.quantity}</span>
                          <button className="qty-btn" onClick={() => updateQuantity(item.product_id, item.quantity + 1)} aria-label="Increase quantity">+</button>
                        </div>
                        <button className="remove-btn" onClick={() => removeItem(item.product_id)} aria-label="Remove item">Remove</button>
                      </div>
                    </article>
                  ))}
                </div>
                {cart.items.length > 0 && (
                  <button className="clear-btn" onClick={clearCart}>Clear Cart</button>
                )}
              </>
            )}
          </section>

          <aside className="card" style={{ position: "sticky", top: 100 }}>
            <h2 className="section-title">Checkout</h2>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Street</label>
                <input className={`form-input ${highlightErrors && !street ? 'error' : ''}`} placeholder="Street name" value={street} onChange={e => setStreet(e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">House Number</label>
                <input className={`form-input ${highlightErrors && !houseNumber ? 'error' : ''}`} placeholder="123" value={houseNumber} onChange={e => setHouseNumber(e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">City</label>
                <input className={`form-input ${highlightErrors && !city ? 'error' : ''}`} placeholder="City" value={city} onChange={e => setCity(e.target.value)} />
              </div>
              <div className="form-field">
                <label className="form-label">Postal Code</label>
                <input className={`form-input ${highlightErrors && !postalCode ? 'error' : ''}`} placeholder="12345" value={postalCode} onChange={e => setPostalCode(e.target.value)} />
              </div>
              <div className="form-field full-width">
                <label className="form-label">Country</label>
                <input className={`form-input ${highlightErrors && !country ? 'error' : ''}`} placeholder="Country" value={country} onChange={e => setCountry(e.target.value)} />
              </div>
            </div>

            <h3 className="section-title" style={{ marginTop: "28px" }}>Delivery Method</h3>
            <select className="form-input form-select" value={deliveryMethod} onChange={e => setDeliveryMethod(e.target.value)} style={{ marginBottom: "24px" }}>
              <option value="standard">Standard Delivery (3–5 days)</option>
              <option value="express">Express Delivery (1–2 days)</option>
              <option value="pickup">Pickup Point</option>
            </select>

            <h3 className="section-title">Totals</h3>
            {totals ? (
              <div className="totals-list">
                <div className="total-row"><span className="total-label">Subtotal</span><span className="total-value">${Number(totals.subtotal).toFixed(2)}</span></div>
                <div className="total-row"><span className="total-label">Tax</span><span className="total-value">${Number(totals.tax).toFixed(2)}</span></div>
                <div className="total-row grand"><span className="total-label">Total</span><span className="total-value">${Number(totals.total).toFixed(2)}</span></div>
              </div>
            ) : (
              <div style={{ opacity: 0.6, textAlign: "center", padding: "20px" }}>Calculating totals...</div>
            )}

            {cart.items.length > 0 && (
              <button className="btn-primary" onClick={payWithPayPal} disabled={loading}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L12 18l-6-6" /></svg>
                Pay with PayPal
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function CartLoading() {
  return (
    <div className="cart-loading">
      <div className="loading-card">Loading your cart…</div>
    </div>
  );
}