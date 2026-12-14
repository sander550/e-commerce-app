import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorScreen from "../components/ErrorScreen";

type ProductDTO = {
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

const categoryStyles = `
  /* =====================================================
     CATEGORY PAGE - Warm Minimalist Theme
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

  .cat-root { min-height: 100vh; background: var(--bg); color: var(--fg); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

  .page-wrapper { max-width: 1250px; margin: 0 auto; padding: 32px 24px; }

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

  .card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 24px; box-shadow: var(--shadow-sm); }

  .section-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; margin-bottom: 24px; flex-wrap: wrap; }
  .section-title { font-size: 24px; font-weight: 700; color: var(--fg); letter-spacing: -0.01em; }
  .section-accent { width: 48px; height: 3px; border-radius: var(--radius-full); background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%); margin-top: 8px; }
  .section-count { padding: 8px 16px; border-radius: var(--radius-full); background: var(--bg-muted); border: 1px solid var(--border); color: var(--fg-muted); font-size: 13px; font-weight: 600; white-space: nowrap; }

  .product-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 20px; }

  .product-card { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); overflow: hidden; transition: all var(--transition-base); box-shadow: var(--shadow-sm); display: flex; flex-direction: column; animation: cardIn 0.5s var(--transition-spring) both; }
  @keyframes cardIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
  .product-card:hover { transform: translateY(-6px); border-color: var(--border-strong); box-shadow: var(--shadow-xl); }

  .product-link { text-decoration: none; color: inherit; display: flex; flex-direction: column; flex: 1; }
  .product-image-wrap { position: relative; aspect-ratio: 1; background: var(--bg-muted); overflow: hidden; }
  .product-image { width: 100%; height: 100%; object-fit: contain; padding: 24px; transition: transform var(--transition-base); }
  .product-card:hover .product-image { transform: scale(1.05); }
  .product-badge { position: absolute; top: 12px; left: 12px; z-index: 2; padding: 6px 12px; border-radius: var(--radius-full); font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; backdrop-filter: blur(8px); }
  .badge-in-stock { background: rgba(107, 142, 92, 0.9); color: white; }
  .badge-low-stock { background: rgba(201, 130, 60, 0.9); color: white; }
  .badge-out-stock { background: rgba(192, 77, 77, 0.9); color: white; }

  .product-info { padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
  .product-name { font-size: 15.5px; font-weight: 600; color: var(--fg); line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .product-meta { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: auto; padding-top: 8px; }
  .product-price { font-size: 18px; font-weight: 800; color: var(--brand); }
  .product-stock { font-size: 12.5px; font-weight: 500; color: var(--fg-subtle); }
  .product-stock.low { color: var(--warning); }
  .product-stock.out { color: var(--error); }

  .card-actions { display: flex; gap: 8px; padding: 0 18px 18px; }
  .add-to-cart { flex: 1; height: 44px; border-radius: var(--radius-md); background: var(--brand); border: none; color: white; font-weight: 600; font-size: 14px; cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25); }
  .add-to-cart:hover:not(:disabled) { background: var(--brand-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35); }
  .add-to-cart:active:not(:disabled) { transform: translateY(0); }
  .add-to-cart:disabled { opacity: 0.45; cursor: not-allowed; background: var(--fg-subtle); box-shadow: none; }
  .wishlist-btn { width: 44px; height: 44px; border-radius: var(--radius-md); background: var(--bg-muted); border: 1px solid var(--border); color: var(--fg-muted); cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; }
  .wishlist-btn:hover { background: var(--error-pale); border-color: var(--error); color: var(--error); }

  .back-link { padding: 10px 20px; border-radius: var(--radius-full); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 14px; text-decoration: none; transition: all var(--transition-fast); box-shadow: var(--shadow-sm); display: inline-block; margin-top: 20px; }
  .back-link:hover { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); }

  /* Empty State */
  .empty-state {
    text-align: center;
    padding: 60px 24px;
    color: var(--fg-muted);
  }

  .empty-icon {
    font-size: 48px;
    margin-bottom: 16px;
    opacity: 0.5;
  }

  .empty-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--fg);
    margin-bottom: 8px;
  }

  .empty-desc { font-size: 14px; line-height: 1.6; margin-bottom: 24px; }

  @media (max-width: 1100px) { .product-grid { grid-template-columns: repeat(4, 1fr); } }
  @media (max-width: 850px) { .product-grid { grid-template-columns: repeat(3, 1fr); } }
  @media (max-width: 620px) { .product-grid { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 480px) { .product-grid { grid-template-columns: 1fr; } }
`;

export default function CategoryPage() {
  const { category_id } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categoryName, setCategoryName] = useState<string>("");

  const [errorMsg, setErrorMsg] = useState<string>("");
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [cartMessageType, setCartMessageType] = useState<'success' | 'error' | null>(null);

  const [pageError, setPageError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);

  const redirectToLogin = () => {
    navigate("/login", { replace: true, state: { from: `/category/${category_id}` } });
  };

  const handleRateLimit = () => { setRateLimited(true); setPageError(null); setErrorMsg(""); setCartMessage(null); };
  const handleServerError = (status: number) => { setPageError(status >= 500 ? "Something went wrong on the server. Please try again later." : `Something went wrong (${status}). Please try again.`); setRateLimited(false); setErrorMsg(""); setCartMessage(null); };
  const handleUnexpectedError = () => { setPageError("Something went wrong. Please check your connection and try again."); setRateLimited(false); setErrorMsg(""); setCartMessage(null); };

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    async function loadProducts() {
      setErrorMsg("");
      try {
        const res = await fetch(`/api/products/category/${category_id}`, { credentials: "include" });
        let json: any = null; try { json = await res.json(); } catch { json = null; }
        if (cancelled) return;
        if (res.status === 401) { setErrorMsg(getErrorMessage(json, "You are not authorized to view these products.")); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status >= 500) { handleServerError(res.status); return; }
        if (!res.ok) { setErrorMsg(getErrorMessage(json, "Failed to load category products.")); return; }
        setProducts(Array.isArray(json) ? json : []);
      } catch (err) { console.error("Load category products failed:", err); if (!cancelled) handleUnexpectedError(); }
    }
    loadProducts();
    return () => { cancelled = true; };
  }, [category_id, authLoading]);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    async function loadCategoryName() {
      try {
        const res = await fetch(`/api/categories/${category_id}`, { credentials: "include" });
        let json: any = null; try { json = await res.json(); } catch { json = null; }
        if (cancelled) return;
        if (res.status === 401) { setCategoryName(`Category ${category_id}`); return; }
        if (res.status === 429) { handleRateLimit(); return; }
        if (res.status >= 500) { handleServerError(res.status); return; }
        if (res.ok && json?.name) setCategoryName(json.name); else setCategoryName(`Category ${category_id}`);
      } catch (err) { console.error("Load category name failed:", err); if (!cancelled) handleUnexpectedError(); }
    }
    loadCategoryName();
    return () => { cancelled = true; };
  }, [category_id, authLoading]);

  async function addToCart(productId: number, stock: number) {
    if (stock <= 0) { setCartMessage("Out of stock"); setCartMessageType('error'); setTimeout(() => { setCartMessage(null); setCartMessageType(null); }, 1500); return; }
    if (!user) { setCartMessage("Please log in to add items to cart."); setCartMessageType('error'); setTimeout(() => { setCartMessage(null); setCartMessageType(null); }, 1500); setTimeout(() => { redirectToLogin(); }, 800); return; }
    try {
      const res = await fetch("/api/cart/add", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: productId, quantity: 1 }) });
      let json: any = null; try { json = await res.json(); } catch { json = null; }
      if (res.status === 401) { redirectToLogin(); return; }
      if (res.status === 429) { handleRateLimit(); return; }
      if (res.status >= 500) { handleServerError(res.status); return; }
      if (!res.ok) { setCartMessage(getErrorMessage(json, "Failed to add to cart.")); setCartMessageType('error'); setTimeout(() => { setCartMessage(null); setCartMessageType(null); }, 1500); return; }
      setCartMessage("Added to cart!"); setCartMessageType('success'); setTimeout(() => { setCartMessage(null); setCartMessageType(null); }, 1500);
    } catch (err) { console.error("Add to cart failed:", err); handleUnexpectedError(); }
  }

  if (authLoading) return <div className="cat-root"><style>{categoryStyles}</style><LoadingScreen /></div>;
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
  if (errorMsg) {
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
  if (!products.length) {
    return (
      <div className="cat-root">
        <style>{categoryStyles}</style>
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
          <section className="card">
            <div className="section-header">
              <div className="section-title-group">
                <h2 className="section-title">{categoryName}</h2>
                <span className="section-accent" />
              </div>
              <span className="section-count">0 products</span>
            </div>
            <div className="empty-state">
              <div className="empty-icon">📦</div>
              <div className="empty-title">No products in this category</div>
              <div className="empty-desc">This category doesn't have any products yet. Check back soon!</div>
              <Link to="/" className="back-link" style={{ marginTop: "20px", display: "inline-block" }}>← Back to Store</Link>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="cat-root">
      <style>{categoryStyles}</style>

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

        {(cartMessage || errorMsg) && (
          <div className={`toast ${cartMessageType || 'error'}`}>{cartMessage || errorMsg}</div>
        )}

        <section className="card">
          <div className="section-header">
            <div className="section-title-group">
              <h2 className="section-title">{categoryName}</h2>
              <span className="section-accent" />
            </div>
            <span className="section-count">
              {products.length} {products.length === 1 ? "product" : "products"}
            </span>
          </div>

          <div className="product-grid">
            {products.map((p, index) => (
              <article key={p.id} className="product-card" style={{ animationDelay: `${index * 60}ms` }}>
                <Link to={`/product/${p.id}`} className="product-link">
                  <div className="product-image-wrap">
                    <span className={`product-badge ${p.stock <= 0 ? 'badge-out-stock' : p.stock <= 5 ? 'badge-low-stock' : 'badge-in-stock'}`}>
                      {p.stock <= 0 ? "Out of stock" : p.stock <= 5 ? `Only ${p.stock} left` : "In stock"}
                    </span>
                    <img
                      src={p.image_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23f3f0eb'/%3E%3Ctext x='50%25' y='50%25' font-size='42' fill='%23a8a098' text-anchor='middle' dominant-baseline='middle'%3ENo Image%3C/text%3E%3C/svg%3E"}
                      alt={p.name}
                      className="product-image"
                      loading="lazy"
                    />
                  </div>
                  <div className="product-info">
                    <h3 className="product-name">{p.name}</h3>
                    <div className="product-meta">
                      <span className="product-price">${Number(p.price).toFixed(2)}</span>
                      <span className={`product-stock ${p.stock <= 5 && p.stock > 0 ? 'low' : ''} ${p.stock <= 0 ? 'out' : ''}`}>
                        {p.stock <= 0 ? "Out of stock" : `Stock: ${p.stock}`}
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="card-actions">
                  <button
                    className="add-to-cart"
                    disabled={p.stock <= 0}
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(p.id, p.stock); }}
                    title={p.stock <= 0 ? "Out of stock" : "Add to cart"}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                    Add
                  </button>
                  <button className="wishlist-btn" title="Add to wishlist" aria-label="Add to wishlist">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
                  </button>
                </div>
              </article>
            ))}
          </div>

          <Link to="/" className="back-link">← Back to Store</Link>
        </section>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="screen">
      <div className="screen-card">
        <div className="screen-icon">⏳</div>
        <h1>Loading…</h1>
      </div>
    </div>
  );
}

function EmptyState({ title, description, action }: { title: string; description: string; action: React.ReactNode }) {
  return (
    <div className="screen">
      <div className="screen-card">
        <div className="empty-state">
          <div className="empty-icon">📦</div>
          <div className="empty-title">{title}</div>
          <div className="empty-desc">{description}</div>
          {action}
        </div>
      </div>
    </div>
  );
}