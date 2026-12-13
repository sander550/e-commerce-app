import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorScreen from "../components/ErrorScreen";

type Product = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category_id: number;
  image_url: string | null;
  is_active: boolean;
};

function getErrorMessage(json: any, fallback: string) {
  if (typeof json?.detail === "string") return json.detail;
  if (typeof json?.message === "string") return json.message;
  if (typeof json?.error === "string") return json.error;
  return fallback;
}

export default function ProductPage() {
  const { product_id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);

  const [pageError, setPageError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);

  const [animateAdd, setAnimateAdd] = useState(false);

  const redirectToLogin = () => {
    navigate("/login", { replace: true, state: { from: `/product/${product_id}` } });
  };

  const handleRateLimit = () => { setRateLimited(true); setPageError(null); setErrorMsg(""); setSuccessMsg(""); setMessageType(null); };
  const handleServerError = (status: number) => { setPageError(status >= 500 ? "Something went wrong on the server. Please try again later." : `Something went wrong (${status}). Please try again.`); setErrorMsg(""); setSuccessMsg(""); setMessageType(null); };
  const handleUnexpectedError = (message: string) => { setPageError(message); setErrorMsg(""); setSuccessMsg(""); setMessageType(null); };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setErrorMsg(""); setPageError(null); setRateLimited(false);
      try {
        const res = await fetch(`/api/products/${product_id}`, { credentials: "include" });
        let json: any = {}; try { json = await res.json(); } catch { json = {}; }
        if (cancelled) return;
        if (res.status === 401) { setErrorMsg(getErrorMessage(json, "You are not authorized to view this product.")); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status >= 500) { handleServerError(res.status); return; }
        if (!res.ok) { setErrorMsg(getErrorMessage(json, `Product not found (${res.status})`)); return; }
        setProduct(json);
        if (Number(json?.stock) > 0) setQuantity(1); else setQuantity(1);
      } catch (err) { if (cancelled) return; console.error("Product fetch error:", err); handleUnexpectedError("Unable to connect to the server. Please try again."); }
    }
    if (product_id) load();
    return () => { cancelled = true; };
  }, [product_id]);

  async function addToCart() {
    if (!product) return;
    setErrorMsg(""); setSuccessMsg(""); setPageError(null);
    if (authLoading) return;
    if (product.stock <= 0) { setErrorMsg("Out of stock"); setMessageType('error'); setTimeout(() => { setErrorMsg(""); setMessageType(null); }, 3000); return; }
    if (quantity > product.stock) { setErrorMsg("Cannot add more, out of stock"); setMessageType('error'); setTimeout(() => { setErrorMsg(""); setMessageType(null); }, 3000); return; }
    if (!user) { setErrorMsg("Please log in to add items to cart."); setMessageType('error'); setTimeout(() => { redirectToLogin(); }, 1000); setTimeout(() => { setErrorMsg(""); setMessageType(null); }, 3000); return; }
    try {
      const res = await fetch("/api/cart/add", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ product_id: product.id, quantity: quantity }) });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }
      if (res.status === 401) { redirectToLogin(); return; }
      if (res.status === 429) { handleRateLimit(); return; }
      if (res.status >= 500) { handleServerError(res.status); return; }
      if (!res.ok) { setErrorMsg(getErrorMessage(json, `Failed to add to cart (${res.status})`)); setMessageType('error'); setTimeout(() => { setErrorMsg(""); setMessageType(null); }, 3000); return; }
      setSuccessMsg(json?.message || "Added to cart!"); setMessageType('success');
      setAnimateAdd(true);
      setTimeout(() => { setAnimateAdd(false); }, 400);
      setTimeout(() => { setSuccessMsg(""); setMessageType(null); }, 3000);
    } catch (err) { console.error("Add to cart fetch error:", err); handleUnexpectedError("Unable to connect to the server. Please try again."); }
  }

  if (authLoading) return <div className="prod-root"><LoadingScreen /></div>;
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
  if (errorMsg && !product) {
    return (
      <ErrorScreen
        icon="⚠"
        title="Error"
        message={errorMsg}
        variant="error"
        backLinkHref="/"
        backLinkText="← Back to Store"
      />
    );
  }
  if (!product) return <div className="prod-root"><LoadingScreen /></div>;

  return (
    <div className="prod-root">
      <style>{`
        /* =====================================================
           PRODUCT PAGE - Warm Minimalist Theme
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

        .prod-root { min-height: 100vh; background: var(--bg); color: var(--fg); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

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

        .card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 32px; box-shadow: var(--shadow-sm); }

        .product-title { font-size: 32px; font-weight: 700; color: var(--fg); margin-bottom: 24px; letter-spacing: -0.01em; }

        .product-image-wrap { position: relative; aspect-ratio: 1; background: var(--bg-muted); border-radius: var(--radius-lg); overflow: hidden; margin-bottom: 24px; }
        .product-image { width: 100%; height: 100%; object-fit: contain; padding: 24px; transition: transform var(--transition-base); }
        .product-image-wrap:hover .product-image { transform: scale(1.03); }

        .product-price { font-size: 28px; font-weight: 800; color: var(--brand); margin-bottom: 16px; }

        .product-desc { font-size: 16px; line-height: 1.7; color: var(--fg-muted); margin-bottom: 24px; }

        .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 24px; padding: 20px; background: var(--bg-muted); border: 1px solid var(--border); border-radius: var(--radius-lg); }
        .info-item { display: flex; flex-direction: column; gap: 4px; }
        .info-label { font-size: 12px; font-weight: 600; color: var(--fg-subtle); text-transform: uppercase; letter-spacing: 0.06em; }
        .info-value { font-size: 15.5px; font-weight: 500; color: var(--fg); }
        .info-value.low { color: var(--warning); }
        .info-value.out { color: var(--error); }

        .qty-group { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
        .qty-btn { width: 48px; height: 48px; border-radius: var(--radius-full); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; font-size: 20px; box-shadow: var(--shadow-sm); }
        .qty-btn:hover:not(:disabled) { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); transform: scale(1.05); }
        .qty-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .qty-value { font-size: 20px; font-weight: 700; color: var(--fg); min-width: 48px; text-align: center; }

        .btn-add { width: 100%; padding: 16px 24px; border-radius: var(--radius-md); background: var(--brand); border: none; color: white; font-weight: 600; font-size: 16px; cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25); position: relative; }
        .btn-add:hover:not(:disabled) { background: var(--brand-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35); }
        .btn-add:active:not(:disabled) { transform: translateY(0); }
        .btn-add:disabled { opacity: 0.5; cursor: not-allowed; background: var(--fg-subtle); box-shadow: none; }
        .btn-add.animate { animation: pop 0.3s var(--transition-spring); }
        @keyframes pop { 0% { transform: scale(1); } 50% { transform: scale(1.08); } 100% { transform: scale(1); } }

        .category-link { display: inline-flex; align-items: center; gap: 6px; color: var(--brand); font-weight: 600; font-size: 14px; text-decoration: none; margin-top: 16px; transition: all var(--transition-fast); }
        .category-link:hover { color: var(--brand-dark); gap: 10px; }

        .empty-state { text-align: center; padding: 60px 24px; color: var(--fg-muted); }
        .empty-icon { font-size: 48px; margin-bottom: 16px; opacity: 0.5; }
        .empty-title { font-size: 18px; font-weight: 600; color: var(--fg); margin-bottom: 8px; }
        .empty-desc { font-size: 14px; line-height: 1.6; margin-bottom: 24px; }

        .loading-screen { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--bg); }
        .loading-card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 48px 32px; text-align: center; box-shadow: var(--shadow-lg); color: var(--brand); font-weight: 700; font-size: 18px; }

        @media (max-width: 600px) {
          .page-wrapper { padding: 20px 16px; }
          .brand { font-size: 24px; }
          .brand-mark { width: 36px; height: 36px; font-size: 16px; }
          .card { padding: 24px; }
          .product-title { font-size: 24px; }
          .info-grid { grid-template-columns: 1fr; }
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

        {(errorMsg || successMsg) && (
          <div className={`toast ${messageType}`}>{errorMsg || successMsg}</div>
        )}

        <section className="card">
          <Link to={`/category/${product.category_id}`} className="category-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            Category {product.category_id}
          </Link>

          <h1 className="product-title">{product.name}</h1>

          <div className="product-image-wrap">
            <img
              src={product.image_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23f3f0eb'/%3E%3Ctext x='50%25' y='50%25' font-size='42' fill='%23a8a098' text-anchor='middle' dominant-baseline='middle'%3ENo Image%3C/text%3E%3C/svg%3E"}
              alt={product.name}
              className="product-image"
              loading="lazy"
            />
          </div>

          <div className="product-price">${Number(product.price).toFixed(2)}</div>

          <p className="product-desc">{product.description || "No description available."}</p>

          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Stock</span>
              <span className={`info-value ${product.stock <= 5 && product.stock > 0 ? 'low' : ''} ${product.stock <= 0 ? 'out' : ''}`}>
                {product.stock <= 0 ? "Out of stock" : `${product.stock} ${product.stock === 1 ? "item" : "items"} left`}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Category</span>
              <span className="info-value">Category {product.category_id}</span>
            </div>
          </div>

          <div className="qty-group">
            <button className="qty-btn" onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1} aria-label="Decrease quantity">−</button>
            <span className="qty-value">{quantity}</span>
            <button className="qty-btn" onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} disabled={quantity >= product.stock} aria-label="Increase quantity">+</button>
          </div>

          <button
            className={`btn-add ${animateAdd ? 'animate' : ''}`}
            onClick={addToCart}
            disabled={product.stock <= 0 || authLoading}
            aria-label={product.stock <= 0 ? "Out of stock" : `Add ${quantity} to cart`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
            {product.stock <= 0 ? "Out of stock" : `Add ${quantity} to cart`}
          </button>

          <Link to={`/category/${product.category_id}`} className="category-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            Back to Category {product.category_id}
          </Link>
        </section>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <div className="loading-card">Loading product…</div>
    </div>
  );
}