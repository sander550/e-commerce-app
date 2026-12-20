import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorScreen from "../components/ErrorScreen";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, logout } = useAuth();

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login", { replace: true, state: { from: "/profile" } });
    }
  }, [authLoading, user, navigate]);

  async function handleLogout() {
    setLoggingOut(true); setErrorMsg(null); setRateLimited(false);
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
      setErrorMsg("Unable to log out properly. Please try again.");
      setMessageType('error');
      setTimeout(() => { setErrorMsg(null); setMessageType(null); }, 3000);
      setLoggingOut(false);
    }
  }

  if (authLoading || !user) {
    return (
      <div className="profile-root">
        <div className="loading-card">Loading profile…</div>
      </div>
    );
  }

  if (rateLimited) {
    return (
      <ErrorScreen
        icon="⏱"
        title="Too Many Requests"
        message="You are sending requests too quickly. Please wait a moment and try again."
        variant="warning"
        autoRetry={true}
        retryDelay={5000}
      />
    );
  }

  return (
    <div className="profile-root">
      <style>{`
        /* =====================================================
           PROFILE PAGE - Warm Minimalist Theme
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

        .profile-root { min-height: 100vh; background: var(--bg); color: var(--fg); font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; }

        .page-wrapper { max-width: 520px; margin: 0 auto; padding: 48px 24px; display: flex; flex-direction: column; align-items: center; }

        .header-bar { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-bottom: 40px; flex-wrap: wrap; }
        .brand { font-size: 28px; font-weight: 800; color: var(--fg); letter-spacing: -0.02em; text-decoration: none; display: flex; align-items: center; gap: 10px; }
        .brand-mark { width: 40px; height: 40px; border-radius: 10px; background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%); display: flex; align-items: center; justify-content: center; color: white; font-size: 18px; box-shadow: var(--shadow-md); }

        .back-link { padding: 10px 20px; border-radius: var(--radius-full); background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); font-weight: 600; font-size: 14px; text-decoration: none; transition: all var(--transition-fast); box-shadow: var(--shadow-sm); }
        .back-link:hover { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); }

        .toast { position: fixed; top: 24px; left: 50%; transform: translateX(-50%); padding: 14px 24px; border-radius: var(--radius-lg); font-weight: 600; font-size: 14px; box-shadow: var(--shadow-xl); z-index: 1000; animation: toastIn 0.4s var(--transition-spring); max-width: 90vw; text-align: center; }
        .toast.success { background: var(--success-pale); border: 1px solid var(--success); color: var(--success); }
        .toast.error { background: var(--error-pale); border: 1px solid var(--error); color: var(--error); }
        @keyframes toastIn { from { opacity: 0; transform: translate(-50%, -10px); } to { opacity: 1; transform: translate(-50%, 0); } }

        .avatar-container { position: relative; width: 160px; height: 160px; margin-bottom: 32px; display: flex; align-items: center; justify-content: center; }
        .avatar-ring { position: absolute; inset: -4px; border-radius: 50%; background: linear-gradient(135deg, var(--brand) 0%, var(--accent) 100%); animation: spin 8s linear infinite; opacity: 0.3; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .avatar-ring::before { content: ""; position: absolute; inset: 4px; border-radius: 50%; background: var(--bg); }
        .avatar-icon { font-size: 72px; color: var(--brand); text-shadow: 0 0 20px rgba(196, 93, 61, 0.3); z-index: 2; animation: float 3s ease-in-out infinite; }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

        .card { width: 100%; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 32px; box-shadow: var(--shadow-md); text-align: center; }

        .title { font-size: 26px; font-weight: 700; color: var(--fg); margin-bottom: 24px; letter-spacing: -0.01em; }

        .info-list { display: flex; flex-direction: column; gap: 16px; text-align: left; margin-bottom: 28px; }
        .info-item { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; background: var(--bg-muted); border: 1px solid var(--border); border-radius: var(--radius-md); transition: all var(--transition-fast); }
        .info-item:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); }
        .info-label { font-size: 13.5px; font-weight: 600; color: var(--fg-subtle); text-transform: uppercase; letter-spacing: 0.06em; }
        .info-value { font-size: 15.5px; font-weight: 500; color: var(--fg); font-variant-numeric: tabular-nums; }

        .btn-group { display: flex; flex-direction: column; gap: 12px; }
        .btn { width: 100%; padding: 14px 24px; border-radius: var(--radius-md); font-weight: 600; font-size: 15px; cursor: pointer; transition: all var(--transition-fast); display: flex; align-items: center; justify-content: center; gap: 10px; border: none; }
        .btn-primary { background: var(--brand); color: white; box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25); }
        .btn-primary:hover:not(:disabled) { background: var(--brand-dark); transform: translateY(-1px); box-shadow: 0 4px 16px rgba(196, 93, 61, 0.35); }
        .btn-primary:active:not(:disabled) { transform: translateY(0); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-secondary { background: var(--bg-elevated); border: 1px solid var(--border); color: var(--fg-muted); box-shadow: var(--shadow-sm); }
        .btn-secondary:hover { background: var(--brand-pale); border-color: var(--brand); color: var(--brand); }

        .loading-card { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--bg); }
        .loading-inner { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 48px 32px; text-align: center; box-shadow: var(--shadow-lg); color: var(--brand); font-weight: 700; font-size: 18px; }

        @media (max-width: 600px) {
          .page-wrapper { padding: 32px 16px; }
          .brand { font-size: 24px; }
          .brand-mark { width: 36px; height: 36px; font-size: 16px; }
          .card { padding: 24px; }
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

        {errorMsg && (
          <div className={`toast ${messageType}`}>{errorMsg}</div>
        )}

        <div className="avatar-container">
          <div className="avatar-ring"></div>
          <div className="avatar-icon">👤</div>
        </div>

        <section className="card">
          <h1 className="title">Your Profile</h1>

          <div className="info-list">
            <div className="info-item">
              <span className="info-label">User ID</span>
              <span className="info-value">{user.id}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Email</span>
              <span className="info-value">{user.email}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Active</span>
              <span className="info-value" style={{ color: user.is_active ? "var(--success)" : "var(--error)" }}>
                {user.is_active ? "Yes" : "No"}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Member Since</span>
              <span className="info-value">{user.created_at ? new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : "—"}</span>
            </div>
          </div>

          <div className="btn-group">
            <button className="btn btn-primary" onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? "Logging out…" : "Logout"}
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/")}>
              ← Back to Store
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}