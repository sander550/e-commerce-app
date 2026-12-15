import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const adminStyles = `
  /* =====================================================
     ADMIN PAGES - Warm Minimalist Design System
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

  .admin-root {
    min-height: 100vh;
    background: var(--bg);
    color: var(--fg);
    font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    padding: 40px 24px;
    animation: fadeIn 0.6s ease;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .page-wrapper {
    max-width: 720px;
    margin: 0 auto;
  }

  /* Header */
  .admin-header {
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

  .admin-title {
    font-size: 24px;
    font-weight: 700;
    color: var(--fg);
    letter-spacing: -0.01em;
    margin: 0;
  }

  /* Card */
  .admin-card {
    background: var(--bg-elevated);
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-md);
    padding: 32px;
    animation: cardIn 0.5s var(--transition-spring);
  }

  @keyframes cardIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .section-title {
    font-size: 20px;
    font-weight: 700;
    color: var(--fg);
    margin-bottom: 24px;
  }

  .section-accent {
    width: 48px;
    height: 3px;
    border-radius: var(--radius-full);
    background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%);
    margin-bottom: 24px;
  }

  /* Nav Buttons */
  .nav-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .nav-btn {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 18px;
    border-radius: var(--radius-md);
    background: var(--bg-muted);
    border: 1px solid var(--border);
    color: var(--fg);
    text-decoration: none;
    font-size: 15px;
    font-weight: 600;
    transition: all var(--transition-fast);
    box-shadow: var(--shadow-sm);
  }

  .nav-btn:hover {
    background: var(--brand-pale);
    border-color: var(--brand);
    color: var(--brand);
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }

  .nav-btn-icon {
    font-size: 20px;
    flex-shrink: 0;
  }

  /* Back Button */
  .back-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-top: 24px;
    padding: 14px 24px;
    border-radius: var(--radius-md);
    background: var(--bg-muted);
    border: 1px solid var(--border);
    color: var(--fg-muted);
    font-weight: 600;
    font-size: 14px;
    font-family: inherit;
    text-decoration: none;
    transition: all var(--transition-fast);
    box-shadow: var(--shadow-sm);
    cursor: pointer;
  }

  .back-btn:hover {
    background: var(--brand-pale);
    border-color: var(--brand);
    color: var(--brand);
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }

  .back-btn:active {
    transform: translateY(0);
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
    max-width: 90vw;
    text-align: center;
  }

  .toast.success { background: var(--success-pale); border: 1px solid var(--success); color: var(--success); }
  .toast.error { background: var(--error-pale); border: 1px solid var(--error); color: var(--error); }

  @keyframes toastIn {
    from { opacity: 0; transform: translate(-50%, -10px); }
    to { opacity: 1; transform: translate(-50%, 0); }
  }

  /* Loading */
  .loading-screen {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: var(--bg);
    color: var(--fg-muted);
    font-size: 18px;
  }

  .loading-spinner {
    width: 48px;
    height: 48px;
    border: 3px solid var(--border);
    border-top-color: var(--brand);
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-right: 16px;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  /* Responsive */
  @media (max-width: 480px) {
    .admin-root { padding: 24px 16px; }
    .admin-card { padding: 24px; }
    .nav-btn { padding: 12px 16px; font-size: 14px; }
  }

  /* Reduced Motion */
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

export default function AdminDashboard() {
  const navigate = useNavigate();

  const {
    user,
    loading: authLoading,
  } = useAuth();

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/login", {
        replace: true,
        state: { from: "/admin" },
      });
      return;
    }

    if (!user.is_admin) {
      navigate("/", { replace: true });
    }
  }, [authLoading, user, navigate]);

  if (authLoading) {
    return (
      <div className="admin-root">
        <style>{adminStyles}</style>
        <div className="loading-screen">
          <div className="loading-spinner" />
          Checking admin…
        </div>
      </div>
    );
  }

  if (!user || !user.is_admin) {
    return null;
  }

  return (
    <div className="admin-root">
      <style>{adminStyles}</style>

      <div className="page-wrapper">
        <header className="admin-header">
          <a href="/" className="brand" onClick={() => navigate("/")}>
            <span className="brand-mark">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </span>
            Ecommarce
          </a>
          <h1 className="admin-title">Admin Dashboard</h1>
        </header>

        <section className="admin-card">
          <h2 className="section-title">Management</h2>
          <span className="section-accent" />

          <nav className="nav-list" aria-label="Admin navigation">
            <Link className="nav-btn" to="/admin/products">
              <span className="nav-btn-icon">🛒</span>
              <span>Manage Products</span>
            </Link>

            <Link className="nav-btn" to="/admin/categories">
              <span className="nav-btn-icon">📂</span>
              <span>Manage Categories</span>
            </Link>

            <Link className="nav-btn" to="/admin/orders">
              <span className="nav-btn-icon">📦</span>
              <span>View All Orders</span>
            </Link>

            <Link className="nav-btn" to="/admin/users">
              <span className="nav-btn-icon">👤</span>
              <span>Manage Users</span>
            </Link>
          </nav>

          <Link to="/" className="back-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>Back to Store</span>
          </Link>
        </section>
      </div>
    </div>
  );
}