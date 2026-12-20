import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorScreen from "../components/ErrorScreen";

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState<any[]>([]);
  const [openOrders, setOpenOrders] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [rateLimited, setRateLimited] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const [paypalLoading, setPaypalLoading] = useState<number | null>(null);
  const [paypalError, setPaypalError] = useState<string | null>(null);

  const getErrorMessage = (json: any, fallback: string) => {
    if (typeof json?.detail === "string") return json.detail;
    if (typeof json?.message === "string") return json.message;
    if (typeof json?.error === "string") return json.error;
    return fallback;
  };

  const redirectToLogin = () => {
    navigate("/login", { replace: true, state: { from: "/orders" } });
  };

  const handleRateLimit = () => {
    setRateLimited(true); setError(null); setDetailsError(null); setPageError(null); setPaypalError(null);
  };
  const handleServerError = () => {
    setPageError("Something went wrong on the server. Please try again later.");
    setError(null); setDetailsError(null); setPaypalError(null);
  };
  const handleUnexpectedError = () => {
    setPageError("Unable to connect to the server. Please check your connection and try again.");
    setError(null); setDetailsError(null); setPaypalError(null);
  };

  const listOrders = async () => {
    try {
      const res = await fetch("/api/orders/list", { credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return false; }
        if (res.status === 429) { handleRateLimit(); return false; }
        if (res.status >= 500) { handleServerError(); return false; }
        setError(getErrorMessage(json, `Unable to load your orders (${res.status}).`));
        setTimeout(() => setError(null), 3000); return false;
      }
      setOrders(Array.isArray(json) ? json : []); return true;
    } catch (err) { console.error("Orders fetch error:", err); handleUnexpectedError(); return false; }
  };

  const getOrderDetails = async (orderId: number) => {
    setDetailsError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, { credentials: "include" });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (!res.ok) {
        if (res.status === 401) { redirectToLogin(); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status === 404) { setDetailsError("This order could not be found."); setTimeout(() => setDetailsError(null), 3000); return; }
        if (res.status >= 500) { handleServerError(); return; }
        setDetailsError(getErrorMessage(json, `Unable to load order details (${res.status}).`));
        setTimeout(() => setDetailsError(null), 3000); return;
      }
      setOpenOrders(prev => prev.includes(orderId) ? prev : [...prev, orderId]);
      setOrders(prev => prev.map(order => order.id === orderId ? { ...order, details: json } : order));
    } catch (err) { console.error("Order details fetch error:", err); handleUnexpectedError(); }
  };

  const payWithPayPalForOrder = async (orderId: number) => {
    setPaypalLoading(orderId); setPaypalError(null); setError(null); setDetailsError(null);
    try {
      const payRes = await fetch("/api/payment/create", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order_id: orderId }) });
      let payJson: any = {}; try { payJson = await payRes.json(); } catch { payJson = {}; }
      if (!payRes.ok) {
        if (payRes.status === 401) { redirectToLogin(); return; }
        if (payRes.status === 429) { handleRateLimit(); return; }
        if (payRes.status >= 500) { handleServerError(); return; }
        setPaypalError(getErrorMessage(payJson, `Failed to start PayPal payment (${payRes.status}).`));
        setTimeout(() => setPaypalError(null), 3000); return;
      }
      if (!payJson.approval_url) { setPaypalError("PayPal did not return a payment link. Please try again."); setTimeout(() => setPaypalError(null), 3000); return; }
      window.location.href = payJson.approval_url;
    } catch (err) { console.error("PayPal payment failed:", err); handleUnexpectedError(); } finally { setPaypalLoading(null); }
  };

  const unviewOrder = (orderId: number) => {
    setOpenOrders(prev => prev.filter(id => id !== orderId)); setDetailsError(null);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); redirectToLogin(); return; }
    const load = async () => { setLoading(true); await listOrders(); setLoading(false); };
    load();
  }, [authLoading, user]);

  if (authLoading) return <div className="orders-root"><OrdersLoading /></div>;
  if (!user) return null;
  if (loading) return <div className="orders-root"><OrdersLoading /></div>;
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
    <div className="orders-root">
      <style>{`
        /* =====================================================
           ORDERS PAGE - Warm Minimalist Theme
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

        .orders-root { min-height: 100vh; background: var(--bg); color: var(--fg); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

        .page-wrapper { max-width: 800px; margin: 0 auto; padding: 32px 24px; }

        .header-bar { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-bottom: 40px; flex-wrap: wrap; }
        .brand { font-size: 28px; font-weight: 800; color: var(--fg); letter-spacing: -0.02em; text-decoration: none; display: flex; align-items: center; gap: 10px; }
        .brand-mark { width: 40px; height: 40px; border-radius: 10px; background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%); display: flex; align-items: center; justify-content: center; color: white; font-size: 18px; box-shadow: var(--shadow-md); }

        .back-link { padding: 10px 20px; border-radius: var(--radius-full); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 14px; text-decoration: none; transition: all var(--transition-fast); box-shadow: var(--shadow-sm); }
        .back-link:hover { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); }

        .toast { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); padding: 14px 24px; border-radius: var(--radius-lg); font-weight: 600; font-size: 14px; box-shadow: var(--shadow-xl); z-index: 1000; animation: toastIn 0.4s var(--transition-spring); }
        .toast.success { background: var(--success-pale); border: 1px solid var(--success); color: var(--success); }
        .toast.error { background: var(--error-pale); border: 1px solid var(--error); color: var(--error); }
        @keyframes toastIn { from { opacity: 0; transform: translate(-50%, -10px); } to { opacity: 1; transform: translate(-50%, 0); } }

        .card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 24px; box-shadow: var(--shadow-sm); margin-bottom: 20px; }
        .card:last-child { margin-bottom: 0; }

        .section-title { font-size: 20px; font-weight: 700; color: var(--fg); margin-bottom: 20px; display: flex; align-items: center; gap: 10px; }
        .section-title::after { content: ""; flex: 1; height: 2px; background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%); border-radius: var(--radius-full); }

        .order-card { padding: 16px; background: var(--bg-muted); border-radius: var(--radius-lg); border: 1px solid var(--border); transition: all var(--transition-fast); margin-bottom: 12px; }
        .order-card:last-child { margin-bottom: 0; }
        .order-card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); transform: translateX(4px); }
        .order-header { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; }
        .order-info h3 { font-size: 16px; font-weight: 700; color: var(--fg); margin-bottom: 4px; }
        .order-meta { font-size: 13.5px; color: var(--fg-muted); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .order-status { padding: 4px 10px; border-radius: var(--radius-full); font-size: 11.5px; font-weight: 600; text-transform: capitalize; letter-spacing: 0.02em; }
        .order-status.pending { background: var(--warning-pale); color: var(--warning); }
        .order-status.paid { background: var(--success-pale); color: var(--success); }
        .order-status.shipped { background: var(--accent-pale); color: var(--accent); }
        .order-status.cancelled, .order-status.failed { background: var(--error-pale); color: var(--error); }
        .order-total { font-size: 17px; font-weight: 800; color: var(--brand); white-space: nowrap; }

        .btn { padding: 10px 18px; border-radius: var(--radius-full); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 13.5px; cursor: pointer; transition: all var(--transition-fast); box-shadow: var(--shadow-sm); white-space: nowrap; }
        .btn:hover:not(:disabled) { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); transform: translateY(-1px); box-shadow: var(--shadow-md); }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-primary { background: var(--brand); border-color: transparent; color: white; box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25); }
        .btn-primary:hover:not(:disabled) { background: var(--brand-dark); box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35); }

        .details-box { margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border); animation: slideDown 0.35s ease; }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }

        .detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px 24px; }
        .detail-item { display: flex; flex-direction: column; gap: 4px; }
        .detail-label { font-size: 12px; font-weight: 600; color: var(--fg-subtle); text-transform: uppercase; letter-spacing: 0.06em; }
        .detail-value { font-size: 14.5px; font-weight: 500; color: var(--fg); }

        .items-title { font-size: 15px; font-weight: 700; color: var(--fg); margin: 20px 0 12px; }
        .order-item { display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-md); margin-bottom: 8px; }
        .order-item:last-child { margin-bottom: 0; }
        .order-item-name { font-weight: 600; color: var(--fg); }
        .order-item-qty { font-size: 13px; color: var(--fg-muted); font-weight: 500; }

        .error-toast { margin-bottom: 20px; padding: 14px 16px; border-radius: var(--radius-md); font-weight: 600; font-size: 14px; }
        .error-toast.info { background: var(--brand-pale); border: 1px solid var(--brand); color: var(--brand); }
        .error-toast.error { background: var(--error-pale); border: 1px solid var(--error); color: var(--error); }

        .paypal-btn { width: 100%; padding: 14px 20px; border-radius: var(--radius-md); background: var(--brand); border: 1px solid transparent; color: white; font-weight: 600; font-size: 15px; cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25); margin-top: 16px; }
        .paypal-btn:hover:not(:disabled) { background: var(--brand-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35); }
        .paypal-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .paypal-btn.loading { background: var(--warning); box-shadow: 0 2px 8px rgba(201, 130, 60, 0.25); }

        .empty-state { text-align: center; padding: 60px 24px; color: var(--fg-muted); }
        .empty-icon { font-size: 48px; margin-bottom: 16px; opacity: 0.5; }
        .empty-title { font-size: 18px; font-weight: 600; color: var(--fg); margin-bottom: 8px; }
        .empty-desc { font-size: 14px; line-height: 1.6; }

        .orders-loading { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--bg); }
        .loading-card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 48px 32px; text-align: center; box-shadow: var(--shadow-lg); color: var(--brand); font-weight: 700; font-size: 18px; }

        @media (max-width: 600px) {
          .page-wrapper { padding: 20px 16px; }
          .brand { font-size: 24px; }
          .brand-mark { width: 36px; height: 36px; font-size: 16px; }
          .order-header { flex-direction: column; align-items: flex-start; }
          .order-total { order: -1; }
          .detail-grid { grid-template-columns: 1fr; }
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

        {(error || detailsError) && (
          <div className={`error-toast ${error ? 'error' : 'info'}`}>
            {error || detailsError}
          </div>
        )}

        <section className="card">
          <h2 className="section-title">Your Orders</h2>

          {orders.length === 0 && !error && (
            <div className="empty-state">
              <div className="empty-icon">📦</div>
              <div className="empty-title">No orders yet</div>
              <div className="empty-desc">When you place an order, it will appear here.</div>
            </div>
          )}

          {orders.map((order) => (
            <article key={order.id} className="order-card">
              <header className="order-header">
                <div className="order-info">
                  <h3>Order #{order.id}</h3>
                  <div className="order-meta">
                    <span className={`order-status ${order.status}`}>{order.status}</span>
                    <span>${Number(order.total).toFixed(2)}</span>
                  </div>
                </div>
                <div>
                  {!openOrders.includes(order.id) ? (
                    <button className="btn" onClick={() => getOrderDetails(order.id)}>View Details</button>
                  ) : (
                    <button className="btn" onClick={() => unviewOrder(order.id)}>Hide Details</button>
                  )}
                </div>
              </header>

              {openOrders.includes(order.id) && order.details && (
                <div className="details-box">
                  <div className="detail-grid">
                    <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value"><span className={`order-status ${order.details.status}`}>{order.details.status}</span></span></div>
                    <div className="detail-item"><span className="detail-label">Shipping Address</span><span className="detail-value">{order.details.shipping_address}</span></div>
                    <div className="detail-item"><span className="detail-label">Delivery Method</span><span className="detail-value">{order.details.delivery_method}</span></div>
                    <div className="detail-item"><span className="detail-label">Subtotal</span><span className="detail-value">${Number(order.details.subtotal).toFixed(2)}</span></div>
                    <div className="detail-item"><span className="detail-label">Tax</span><span className="detail-value">${Number(order.details.tax).toFixed(2)}</span></div>
                    <div className="detail-item"><span className="detail-label">Total</span><span className="detail-value" style={{color: "var(--brand)", fontWeight: 700}}>${Number(order.details.total).toFixed(2)}</span></div>
                    <div className="detail-item"><span className="detail-label">Created</span><span className="detail-value">{order.details.created_at}</span></div>
                  </div>

                  {order.details.status === 'pending' && (
                    <div style={{ marginTop: "20px" }}>
                      <button
                        className={`paypal-btn ${paypalLoading === order.id ? 'loading' : ''}`}
                        onClick={() => payWithPayPalForOrder(order.id)}
                        disabled={paypalLoading === order.id}
                      >
                        {paypalLoading === order.id ? (
                          <>Processing…</>
                        ) : (
                          <>Pay with PayPal</>
                        )}
                      </button>
                      {paypalError && (
                        <div className="error-toast error" style={{ marginTop: "12px" }}>{paypalError}</div>
                      )}
                    </div>
                  )}

                  <h3 className="items-title">Items</h3>
                  {Array.isArray(order.details.items) && order.details.items.map((item: any) => (
                    <div key={item.product_id} className="order-item">
                      <div className="order-item-name">{item.name}</div>
                      <div className="order-item-qty">${Number(item.price).toFixed(2)} × {item.quantity}</div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

function OrdersLoading() {
  return (
    <div className="orders-loading">
      <div className="loading-card">Loading your orders…</div>
    </div>
  );
}