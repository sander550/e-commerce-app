import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AIChatPanel from "../components/AIChatPanel";
import ErrorScreen from "../components/ErrorScreen";

function getErrorMessage(json: any, fallback: string) {
  if (typeof json?.detail === "string") return json.detail;
  if (typeof json?.message === "string") return json.message;
  if (typeof json?.error === "string") return json.error;
  return fallback;
}

export default function Index() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const loggedIn = !!user;

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchActive, setSearchActive] = useState(false);

  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  const redirectToLogin = () => {
    navigate("/login", { replace: true, state: { from: "/" } });
  };

  const handleRateLimit = () => {
    setRateLimited(true);
    setError(null);
    setCartMessage(null);
  };

  const handleServerError = (status: number) => {
    setError(status >= 500 ? "Something went wrong on the server. Please try again later." : `Something went wrong (${status}). Please try again.`);
    setCartMessage(null);
  };

  const handleUnexpectedError = (message: string) => {
    setError(message);
    setCartMessage(null);
  };

  useEffect(() => {
    async function load() {
      try {
        const prodRes = await fetch("/api/products/");
        let prodJson: any = {};
        try { prodJson = await prodRes.json(); } catch { prodJson = {}; }

        if (prodRes.status === 401) { redirectToLogin(); return; }
        if (prodRes.status === 429) { handleRateLimit(); return; }
        if (prodRes.status >= 500) { handleServerError(prodRes.status); return; }
        if (!prodRes.ok) { handleUnexpectedError(getErrorMessage(prodJson, `Failed to load products (${prodRes.status})`)); return; }

        setProducts(Array.isArray(prodJson) ? prodJson : []);

        const catRes = await fetch("/api/categories/");
        let catJson: any = {};
        try { catJson = await catRes.json(); } catch { catJson = {}; }

        if (catRes.status === 401) { redirectToLogin(); return; }
        if (catRes.status === 429) { handleRateLimit(); return; }
        if (catRes.status >= 500) { handleServerError(catRes.status); return; }
        if (!catRes.ok) { handleUnexpectedError(getErrorMessage(catJson, `Failed to load categories (${catRes.status})`)); return; }

        setCategories(Array.isArray(catJson.categories) ? catJson.categories : []);
      } catch (err) {
        console.error("Load failed:", err);
        handleUnexpectedError("Unable to connect to the server. Please check your connection and try again.");
      }
    }
    load();
  }, []);

  async function handleSearch(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    const q = e.currentTarget.value.trim();
    if (!q) return;

    try {
      const res = await fetch(`/api/search/?q=${encodeURIComponent(q)}`);
      let json: any = {};
      try { json = await res.json(); } catch { json = {}; }

      if (res.status === 401) { redirectToLogin(); return; }
      if (res.status === 429) { handleRateLimit(); return; }
      if (res.status >= 500) { handleServerError(res.status); return; }
      if (!res.ok) { handleUnexpectedError(getErrorMessage(json, `Search failed (${res.status})`)); setSearchResults([]); setSearchActive(false); return; }

      const safe = Array.isArray(json) ? json : [];
      setSearchResults(safe);
      setSearchActive(true);
      setError(null);
    } catch (err) {
      console.error("Search failed:", err);
      setSearchResults([]); setSearchActive(false);
      handleUnexpectedError("Unable to connect to the server. Please check your connection and try again.");
    }
  }

  function clearSearch() { setSearchActive(false); setSearchResults([]); setError(null); }

  function showAIProducts(found: any[]) {
    if (!Array.isArray(found) || found.length === 0) return;
    setSearchResults(found);
    setSearchActive(true);
    setError(null);
  }

  async function addToCart(productId: number) {
    if (!loggedIn) {
      setCartMessage("Please log in to add items to cart."); setMessageType('error');
      setTimeout(() => { setCartMessage(null); setMessageType(null); }, 2000);
      setTimeout(() => { navigate("/login", { replace: true, state: { from: "/" } }); }, 1000);
      return;
    }
    try {
      const res = await fetch("/api/cart/add", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: productId, quantity: 1 }) });
      let json: any = {}; try { json = await res.json(); } catch { json = {}; }

      if (res.status === 401) { redirectToLogin(); return; }
      if (res.status === 429) { handleRateLimit(); return; }
      if (res.status >= 500) { handleServerError(res.status); return; }
      if (!res.ok) { setCartMessage(getErrorMessage(json, `Failed to add to cart (${res.status})`)); setMessageType('error'); setTimeout(() => { setCartMessage(null); setMessageType(null); }, 3000); return; }

      setCartMessage("Added to cart!"); setMessageType('success'); setError(null);
      setTimeout(() => { setCartMessage(null); setMessageType(null); }, 2000);
    } catch (err) { console.error("Add to cart failed:", err); handleUnexpectedError("Unable to connect to the server. Please check your connection and try again."); }
  }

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

  if (error) {
    return (
      <ErrorScreen
        icon="⚠"
        title="Something went wrong"
        message={error}
        variant="error"
      />
    );
  }

  return (
    <div className="app-root">
      <style>{`
        /* =====================================================
           NEW DESIGN SYSTEM - Warm Minimalist
           ===================================================== */
        
        :root {
          /* Color Palette - Warm Sand & Clay */
          --bg: #faf8f5;
          --bg-elevated: #ffffff;
          --bg-muted: #f3f0eb;
          --fg: #1c1a18;
          --fg-muted: #6b6660;
          --fg-subtle: #a8a098;
          
          /* Brand - Terracotta */
          --brand: #c45d3d;
          --brand-light: #d97a5a;
          --brand-pale: #fceee8;
          --brand-dark: #9d4a2f;
          
          /* Accent - Sage */
          --accent: #7d9b76;
          --accent-light: #9abd93;
          --accent-pale: #eef5ed;
          
          /* Semantic */
          --success: #6b8e5c;
          --success-pale: #eef5ec;
          --error: #c04d4d;
          --error-pale: #fceeee;
          --warning: #c9823c;
          --warning-pale: #fdf3e7;
          
          /* Borders & Shadows */
          --border: #e8e4df;
          --border-strong: #ddd8d3;
          --shadow-sm: 0 1px 2px rgba(28,26,24,0.04), 0 1px 4px rgba(28,26,24,0.03);
          --shadow-md: 0 4px 12px rgba(28,26,24,0.06), 0 2px 4px rgba(28,26,24,0.04);
          --shadow-lg: 0 12px 32px rgba(28,26,24,0.08), 0 4px 12px rgba(28,26,24,0.05);
          --shadow-xl: 0 20px 48px rgba(28,26,24,0.1), 0 8px 16px rgba(28,26,24,0.06);
          
          /* Radii */
          --radius-sm: 8px;
          --radius-md: 12px;
          --radius-lg: 16px;
          --radius-xl: 24px;
          --radius-full: 9999px;
          
          /* Transitions */
          --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-spring: 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        * { box-sizing: border-box; }

        .app-root {
          min-height: 100vh;
          background: var(--bg);
          color: var(--fg);
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        /* Layout */
        .page-wrapper {
          max-width: 1400px;
          margin: 0 auto;
          padding: 32px 24px;
          transition: padding-right 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        /* Shift the storefront left while the support panel is open. */
        .page-wrapper.support-open {
          padding-right: calc(24px + 440px);
        }

        .page-wrapper.support-open .product-grid {
          grid-template-columns: repeat(3, 1fr);
        }

        .header-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 40px;
          flex-wrap: wrap;
        }

        .brand {
          font-size: 28px;
          font-weight: 800;
          color: var(--fg);
          letter-spacing: -0.02em;
          text-decoration: none;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .brand-mark {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 18px;
          box-shadow: var(--shadow-md);
        }

        .search-field {
          flex: 1;
          min-width: 280px;
          max-width: 520px;
          position: relative;
        }

        .search-field input {
          width: 100%;
          padding: 14px 18px 14px 48px;
          border-radius: var(--radius-full);
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          color: var(--fg);
          font-size: 15px;
          font-family: inherit;
          transition: all var(--transition-fast);
          box-shadow: var(--shadow-sm);
        }

        .search-field input:focus {
          outline: none;
          border-color: var(--brand);
          box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
        }

        .search-field input::placeholder { color: var(--fg-subtle); }

        .search-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--fg-subtle);
          font-size: 16px;
          pointer-events: none;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .icon-btn {
          width: 44px;
          height: 44px;
          border-radius: var(--radius-full);
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          cursor: pointer;
          transition: all var(--transition-fast);
          text-decoration: none;
          color: var(--fg-muted);
          box-shadow: var(--shadow-sm);
        }

        .icon-btn:hover {
          background: var(--bg-muted);
          border-color: var(--border-strong);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
          color: var(--fg);
        }

        .icon-btn.active {
          background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%);
          border-color: transparent;
          color: white;
          box-shadow: 0 4px 16px rgba(196, 93, 61, 0.3);
        }

        .icon-btn.active:hover {
          transform: translateY(-1px) scale(1.02);
          box-shadow: 0 6px 20px rgba(196, 93, 61, 0.4);
        }

        .nav-link {
          padding: 10px 20px;
          border-radius: var(--radius-full);
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          font-weight: 600;
          font-size: 14px;
          text-decoration: none;
          transition: all var(--transition-fast);
          box-shadow: var(--shadow-sm);
        }

        .nav-link:hover {
          background: var(--brand-pale);
          border-color: var(--brand);
          color: var(--brand);
        }

        /* Toast */
        .toast {
          position: fixed;
          top: 24px;
          left: 50%;
          transform: translateX(-50%);
          padding: 14px 24px;
          border-radius: var(--radius-lg);
          font-weight: 600;
          font-size: 14px;
          box-shadow: var(--shadow-xl);
          z-index: 1000;
          animation: toastIn 0.4s var(--transition-spring);
        }

        .toast.success { background: var(--success-pale); border: 1px solid var(--success); color: var(--success); }
        .toast.error { background: var(--error-pale); border: 1px solid var(--error); color: var(--error); }

        @keyframes toastIn {
          from { opacity: 0; transform: translate(-50%, -10px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }

        /* Section */
        .section {
          margin-bottom: 48px;
        }

        .section-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .section-title-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .section-title {
          font-size: 24px;
          font-weight: 700;
          color: var(--fg);
          letter-spacing: -0.01em;
        }

        .section-accent {
          width: 48px;
          height: 3px;
          border-radius: var(--radius-full);
          background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%);
        }

        .section-count {
          padding: 8px 16px;
          border-radius: var(--radius-full);
          background: var(--bg-muted);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
        }

        /* Category Chips */
        .category-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        .category-chip {
          padding: 10px 20px;
          border-radius: var(--radius-full);
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          font-weight: 600;
          font-size: 13.5px;
          text-decoration: none;
          transition: all var(--transition-fast);
          box-shadow: var(--shadow-sm);
        }

        .category-chip:hover {
          background: var(--brand-pale);
          border-color: var(--brand);
          color: var(--brand);
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }

        /* Product Grid */
        .product-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .product-card {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-xl);
          overflow: hidden;
          transition: all var(--transition-base);
          box-shadow: var(--shadow-sm);
          display: flex;
          flex-direction: column;
          animation: cardIn 0.5s var(--transition-spring) both;
        }

        @keyframes cardIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .product-card:hover {
          transform: translateY(-6px);
          border-color: var(--border-strong);
          box-shadow: var(--shadow-xl);
        }

        .product-link {
          text-decoration: none;
          color: inherit;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        .product-image-wrap {
          position: relative;
          aspect-ratio: 1;
          background: var(--bg-muted);
          overflow: hidden;
        }

        .product-image {
          width: 100%;
          height: 100%;
          object-fit: contain;
          padding: 24px;
          transition: transform var(--transition-base);
        }

        .product-card:hover .product-image { transform: scale(1.05); }

        .product-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          z-index: 2;
          padding: 6px 12px;
          border-radius: var(--radius-full);
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          backdrop-filter: blur(8px);
        }

        .badge-in-stock { background: rgba(107, 142, 92, 0.9); color: white; }
        .badge-low-stock { background: rgba(201, 130, 60, 0.9); color: white; }
        .badge-out-stock { background: rgba(192, 77, 77, 0.9); color: white; }

        .product-info {
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }

        .product-name {
          font-size: 15.5px;
          font-weight: 600;
          color: var(--fg);
          line-height: 1.35;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .product-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: auto;
          padding-top: 8px;
        }

        .product-price {
          font-size: 18px;
          font-weight: 800;
          color: var(--brand);
        }

        .product-stock {
          font-size: 12.5px;
          font-weight: 500;
          color: var(--fg-subtle);
        }

        .product-stock.low { color: var(--warning); }
        .product-stock.out { color: var(--error); }

        .card-actions {
          display: flex;
          gap: 8px;
          padding: 0 18px 18px;
        }

        .add-to-cart {
          flex: 1;
          height: 44px;
          border-radius: var(--radius-md);
          background: var(--brand);
          border: none;
          color: white;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25);
        }

        .add-to-cart:hover:not(:disabled) {
          background: var(--brand-dark);
          transform: translateY(-1px);
          box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35);
        }

        .add-to-cart:active:not(:disabled) { transform: translateY(0); }

        .add-to-cart:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          background: var(--fg-subtle);
          box-shadow: none;
        }

        .wishlist-btn {
          width: 44px;
          height: 44px;
          border-radius: var(--radius-md);
          background: var(--bg-muted);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          cursor: pointer;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .wishlist-btn:hover {
          background: var(--error-pale);
          border-color: var(--error);
          color: var(--error);
        }

        /* Clear Search */
        .clear-search-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-top: 16px;
          padding: 10px 20px;
          border-radius: var(--radius-full);
          background: var(--bg-muted);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          transition: all var(--transition-fast);
        }

        .clear-search-btn:hover {
          background: var(--brand-pale);
          border-color: var(--brand);
          color: var(--brand);
        }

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

        .empty-desc { font-size: 14px; line-height: 1.6; }

        /* Support Drawer */
        .support-drawer {
          position: fixed;
          top: 0;
          right: 0;
          height: 100vh;
          width: 440px;
          max-width: 100vw;
          background: var(--bg-elevated);
          border-left: 1px solid var(--border);
          box-shadow: var(--shadow-xl);
          z-index: 1600;
          display: flex;
          flex-direction: column;
          transform: translateX(100%);
          transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          overflow: hidden;
        }

        .support-drawer.open { transform: translateX(0); }

        .support-drawer-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border);
          background: var(--bg-muted);
          flex-shrink: 0;
        }

        .support-drawer-title {
          font-size: 18px;
          font-weight: 700;
          color: var(--fg);
        }

        .support-drawer-close {
          width: 36px;
          height: 36px;
          border-radius: var(--radius-full);
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          cursor: pointer;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          line-height: 1;
        }

        .support-drawer-close:hover {
          background: var(--error-pale);
          border-color: var(--error);
          color: var(--error);
        }

        .support-drawer-content {
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }

        .support-drawer-content .ai-panel {
          height: 100%;
          min-height: 100%;
          border-radius: 0;
          border: none;
          box-shadow: none;
        }

        @media (max-width: 768px) {
          .support-drawer { width: 100vw; max-width: 100vw; }
          .page-wrapper { padding: 20px 16px; }
          .page-wrapper.support-open { padding-right: 16px; }
          .page-wrapper.support-open .product-grid { grid-template-columns: repeat(2, 1fr); }
          .header-bar { gap: 16px; margin-bottom: 32px; }
          .brand { font-size: 24px; }
          .brand-mark { width: 36px; height: 36px; font-size: 16px; }
          .search-field { max-width: none; }
          .nav-link { display: none; }
          .section-title { font-size: 20px; }
          .product-grid { grid-template-columns: repeat(2, 1fr); gap: 16px; }
          .product-info { padding: 14px; }
          .product-name { font-size: 14px; }
          .product-price { font-size: 16px; }
          .card-actions { padding: 0 14px 14px; gap: 6px; }
          .add-to-cart { height: 40px; font-size: 13px; }
          .wishlist-btn { width: 40px; height: 40px; }
        }

        @media (max-width: 480px) {
          .product-grid { grid-template-columns: 1fr; max-width: 320px; margin: 0 auto; }
          .page-wrapper.support-open .product-grid { grid-template-columns: 1fr; max-width: 320px; margin: 0 auto; }
          .header-bar { flex-direction: column; align-items: stretch; }
          .search-field { order: 3; }
          .header-actions { justify-content: flex-end; }
        }

        @media (min-width: 769px) and (max-width: 1100px) {
          .product-grid { grid-template-columns: repeat(3, 1fr); }
          .page-wrapper.support-open .product-grid { grid-template-columns: repeat(2, 1fr); }
        }

        @media (min-width: 769px) and (max-width: 900px) {
          .page-wrapper.support-open .product-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className={`page-wrapper ${showSupport ? 'support-open' : ''}`}>
        {/* HEADER */}
        <header className="header-bar">
          <a href="/" className="brand" onClick={() => navigate("/")}>
            <span className="brand-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </span>
            Ecommarce
          </a>

          <div className="search-field">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search products..."
              onKeyDown={handleSearch}
              autoComplete="off"
            />
          </div>

          <div className="header-actions">
            {loggedIn ? (
              <>
                <Link to="/cart" className="icon-btn" title="Cart" aria-label="Cart">🛒</Link>
                <Link to="/orders" className="icon-btn" title="Orders" aria-label="Orders">📦</Link>
              </>
            ) : null}

            {/* Chat button - always visible */}
            <button
              className={`icon-btn ${showSupport ? 'active' : ''}`}
              onClick={() => setShowSupport(!showSupport)}
              aria-label={showSupport ? "Close Support" : "Open Support"}
              aria-pressed={showSupport}
              title={showSupport ? "Close Support" : "Support"}
            >
              💬
            </button>

            {loggedIn ? (
              <Link to="/profile" className="icon-btn" title="Profile" aria-label="Profile">👤</Link>
            ) : (
              <>
                <Link className="nav-link" to="/login">Sign In</Link>
                <Link className="nav-link" to="/register" style={{ background: "var(--brand)", borderColor: "var(--brand)", color: "white" }}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </header>

        {/* TOAST */}
        {cartMessage && (
          <div className={`toast ${messageType}`}>{cartMessage}</div>
        )}

        {/* SEARCH RESULTS */}
        {searchActive && (
          <section className="section" style={{ animation: "fadeIn 0.3s ease" }}>
            <div className="section-header">
              <div className="section-title-group">
                <h2 className="section-title">Search Results</h2>
                <span className="section-accent" />
              </div>
              <span className="section-count">
                {searchResults.length} {searchResults.length === 1 ? "product" : "products"}
              </span>
            </div>

            {searchResults.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🔍</div>
                <div className="empty-title">No products found</div>
                <div className="empty-desc">Try adjusting your search terms</div>
              </div>
            ) : (
              <>
                <div className="product-grid">
                  {searchResults.map((p: any, index: number) => (
                    <ProductCard key={p.id} product={p} index={index} addToCart={addToCart} />
                  ))}
                </div>
                <button className="clear-search-btn" onClick={clearSearch}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                  Clear Search
                </button>
              </>
            )}
          </section>
        )}

        {/* MAIN CONTENT */}
        {!searchActive && (
          <>
            {/* CATEGORIES */}
            <section className="section">
              <div className="section-header">
                <div className="section-title-group">
                  <h2 className="section-title">Categories</h2>
                  <span className="section-accent" />
                </div>
              </div>
              <div className="category-row">
                {categories.map((c: any) => (
                  <Link key={c.id} to={`/category/${c.id}`} className="category-chip">
                    {c.name}
                  </Link>
                ))}
              </div>
            </section>

            {/* PRODUCTS */}
            <section className="section">
              <div className="section-header">
                <div className="section-title-group">
                  <h2 className="section-title">Products</h2>
                  <span className="section-accent" />
                </div>
                <span className="section-count">
                  {products.length} {products.length === 1 ? "product" : "products"}
                </span>
              </div>

              {products.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📦</div>
                  <div className="empty-title">No products yet</div>
                  <div className="empty-desc">Check back soon for new arrivals</div>
                </div>
              ) : (
                <div className="product-grid">
                  {products.map((p: any, index: number) => (
                    <ProductCard key={p.id} product={p} index={index} addToCart={addToCart} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* SUPPORT DRAWER */}
        <aside
          className={`support-drawer ${showSupport ? 'open' : ''}`}
          role="dialog"
          aria-modal="false"
          aria-label="Support Assistant"
        >
          <div className="support-drawer-header">
            <h2 className="support-drawer-title">Support</h2>
            <button
              className="support-drawer-close"
              onClick={() => setShowSupport(false)}
              aria-label="Close support"
            >
              ×
            </button>
          </div>
          <div className="support-drawer-content">
            <AIChatPanel onProductsFound={showAIProducts} isLoggedIn={loggedIn} />
          </div>
        </aside>
      </div>
    </div>
  );
}

/* Product Card Component */
function ProductCard({ product, index, addToCart }: { product: any; index: number; addToCart: (id: number) => void }) {
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isOutOfStock = product.stock <= 0;

  return (
    <article className="product-card" style={{ animationDelay: `${index * 60}ms` }}>
      <Link to={`/product/${product.id}`} className="product-link">
        <div className="product-image-wrap">
          <span className={`product-badge ${isOutOfStock ? 'badge-out-stock' : isLowStock ? 'badge-low-stock' : 'badge-in-stock'}`}>
            {isOutOfStock ? "Out of stock" : isLowStock ? `Only ${product.stock} left` : "In stock"}
          </span>
          <img
            src={product.image_url || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Crect width='600' height='600' fill='%23f3f0eb'/%3E%3Ctext x='50%25' y='50%25' font-size='42' fill='%23a8a098' text-anchor='middle' dominant-baseline='middle'%3ENo Image%3C/text%3E%3C/svg%3E"}
            alt={product.name}
            className="product-image"
            loading="lazy"
          />
        </div>
        <div className="product-info">
          <h3 className="product-name">{product.name}</h3>
          <div className="product-meta">
            <span className="product-price">${Number(product.price).toFixed(2)}</span>
            <span className={`product-stock ${isLowStock ? 'low' : ''} ${isOutOfStock ? 'out' : ''}`}>
              {isOutOfStock ? "Out of stock" : `Stock: ${product.stock}`}
            </span>
          </div>
        </div>
      </Link>
      <div className="card-actions">
        <button
          type="button"
          className="add-to-cart"
          disabled={isOutOfStock}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); addToCart(product.id); }}
          title={isOutOfStock ? "Out of stock" : "Add to cart"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
          Add
        </button>
        <button
          type="button"
          className="wishlist-btn"
          title="Add to wishlist"
          aria-label="Add to wishlist"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" /></svg>
        </button>
      </div>
    </article>
  );
}