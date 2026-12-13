import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorScreen from "../components/ErrorScreen";

function getErrorMessage(json: any, fallback: string) {
  if (typeof json?.detail === "string") return json.detail;
  if (typeof json?.message === "string") return json.message;
  if (typeof json?.error === "string") return json.error;
  return fallback;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, loading: authLoading, refreshUser } = useAuth();

  const from =
    typeof location.state?.from === "string"
      ? location.state.from
      : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [rateLimited, setRateLimited] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  /* Entrance animation states */
  const [showCard, setShowCard] = useState(false);
  const [showTitle, setShowTitle] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showLinks, setShowLinks] = useState(false);

  useEffect(() => {
    if (authLoading) return;

    if (user) {
      navigate(from, { replace: true });
    } else {
      /* Staggered entrance animation */
      const timer1 = setTimeout(() => setShowCard(true), 50);
      const timer2 = setTimeout(() => setShowTitle(true), 200);
      const timer3 = setTimeout(() => setShowForm(true), 350);
      const timer4 = setTimeout(() => setShowLinks(true), 500);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
        clearTimeout(timer3);
        clearTimeout(timer4);
      };
    }
  }, [authLoading, user, navigate, from]);

  function handleRateLimit() {
    setRateLimited(true);
    setPageError(null);
    setErrorMsg("");
    setSuccessMsg("");
  }

  function handleServerError(status: number) {
    setPageError(
      status >= 500
        ? "Something went wrong on the server. Please try again later."
        : `Something went wrong (${status}). Please try again.`
    );

    setRateLimited(false);
    setErrorMsg("");
    setSuccessMsg("");
  }

  function handleUnexpectedError() {
    setPageError(
      "Something went wrong. Please check your connection and try again."
    );

    setRateLimited(false);
    setErrorMsg("");
    setSuccessMsg("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    setPageError(null);
    setRateLimited(false);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      let json: any = {};

      try {
        json = await res.json();
      } catch {
        json = {};
      }

      if (res.status === 429) {
        handleRateLimit();
        return;
      }

      if (res.status >= 500) {
        handleServerError(res.status);
        return;
      }

      if (!res.ok) {
        setErrorMsg(
          getErrorMessage(
            json,
            `Login failed (${res.status})`
          )
        );
        return;
      }

      await refreshUser();

      setSuccessMsg(json?.message || "Logged in!");

      setTimeout(() => {
        navigate(from, { replace: true });
      }, 800);
    } catch (err) {
      console.error("Login fetch error:", err);
      handleUnexpectedError();
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) {
    return (
      <div className="auth-root">
        <style>{authStyles}</style>
        <div className="loading-screen">
          <div className="loading-spinner" />
          <p className="loading-text">Checking authentication...</p>
        </div>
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
    <div className="auth-root">
      <style>{authStyles}</style>

      {/* Animated background blobs */}
      <div className="bg-blobs" aria-hidden="true">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
      </div>

      {/* Floating particles */}
      <div className="particles" aria-hidden="true">
        {[...Array(12)].map((_, i) => (
          <span key={i} className="particle" style={{ 
            left: `${5 + Math.random() * 90}%`,
            animationDelay: `${Math.random() * 8}s`,
            animationDuration: `${15 + Math.random() * 10}s`,
          }} />
        ))}
      </div>

      <main className="auth-main" role="main">
        <div 
          className={`auth-card ${showCard ? 'visible' : ''}`}
          style={{ 
            animationDelay: '0ms',
            opacity: showCard ? 1 : 0,
            transform: showCard ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)'
          }}
        >
          {/* Card header with logo */}
          <div className="card-header">
            <div 
              className={`brand-mark ${showTitle ? 'visible' : ''}`}
              style={{ animationDelay: '150ms' }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </div>
          </div>

          {/* Title & Description */}
          <div 
            className={`card-title-group ${showTitle ? 'visible' : ''}`}
            style={{ animationDelay: '250ms' }}
          >
            <h1 className="card-title">Welcome Back</h1>
            <p className="card-subtitle">Sign in to continue shopping</p>
            <span className="title-accent" />
          </div>

          {/* Form */}
          <form 
            className={`auth-form ${showForm ? 'visible' : ''}`}
            onSubmit={handleSubmit}
            style={{ animationDelay: '400ms' }}
            noValidate
          >
            <div className="form-field">
              <label htmlFor="email" className="field-label">
                <span>Email Address</span>
              </label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="M22 6L12 13L2 6" />
                </svg>
                <input
                  id="email"
                  type="email"
                  className="input-field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  disabled={loading}
                  aria-describedby={errorMsg ? "email-error" : undefined}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="password" className="field-label">
                <span>Password</span>
              </label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="11" width="18" height="11" rx="2" rx="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="input-field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  disabled={loading}
                  aria-describedby={errorMsg ? "password-error" : undefined}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="form-error" id="email-error" role="alert" style={{ animation: 'shakeIn 0.3s var(--transition-spring)' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="form-success" role="status" style={{ animation: 'slideUp 0.4s var(--transition-spring)' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
              style={{ animationDelay: '500ms' }}
            >
              {loading ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                    <polyline points="10 17 15 12 10 7" />
                    <line x1="15" y1="12" x2="3" y2="12" />
                  </svg>
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          {/* Footer links */}
          <div 
            className={`card-footer ${showLinks ? 'visible' : ''}`}
            style={{ animationDelay: '550ms' }}
          >
            <div className="divider">
              <span>or continue with</span>
            </div>

            <div className="social-buttons">
              <button type="button" className="social-btn" aria-label="Sign in with Google">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>Google</span>
              </button>
              <button type="button" className="social-btn" aria-label="Sign in with GitHub">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
                </svg>
                <span>GitHub</span>
              </button>
            </div>

            <p className="switch-text">
              Don't have an account?{" "}
              <Link to="/register" className="switch-link">Create one</Link>
            </p>

            <Link to="/" className="back-shop">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Back to Shop</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

const authStyles = `
/* =====================================================
   AUTH PAGES - Warm Minimalist Design System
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
  --transition-spring: 400ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* Reset */
* { box-sizing: border-box; }

.auth-root {
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
}

/* Animated Background Blobs */
.bg-blobs {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}

.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.4;
  animation: blobFloat 20s ease-in-out infinite;
}

.blob-1 {
  width: 400px;
  height: 400px;
  background: var(--brand);
  top: -100px;
  right: -100px;
  animation-delay: 0s;
}

.blob-2 {
  width: 300px;
  height: 300px;
  background: var(--accent);
  bottom: 10%;
  left: -50px;
  animation-delay: -7s;
}

.blob-3 {
  width: 200px;
  height: 200px;
  background: var(--brand-light);
  top: 40%;
  left: 10%;
  animation-delay: -14s;
}

@keyframes blobFloat {
  0%, 100% { transform: translate(0, 0) scale(1); }
  25% { transform: translate(30px, -20px) scale(1.05); }
  50% { transform: translate(-20px, 30px) scale(0.95); }
  75% { transform: translate(20px, 20px) scale(1.02); }
}

/* Floating Particles */
.particles {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 1;
}

.particle {
  position: absolute;
  width: 4px;
  height: 4px;
  background: var(--brand);
  border-radius: 50%;
  opacity: 0.3;
  animation: particleFloat linear infinite;
  top: 100%;
}

@keyframes particleFloat {
  0% { transform: translateY(0) translateX(0); opacity: 0; }
  10% { opacity: 0.3; }
  90% { opacity: 0.3; }
  100% { transform: translateY(-120vh) translateX(100px); opacity: 0; }
}

/* Loading Screen */
.loading-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  z-index: 10;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 3px solid var(--border);
  border-top-color: var(--brand);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.loading-text {
  color: var(--fg-muted);
  font-size: 15px;
  font-weight: 500;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Main Layout */
.auth-main {
  width: 100%;
  max-width: 440px;
  z-index: 10;
  position: relative;
}

/* Auth Card */
.auth-card {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
  padding: 48px 40px;
  position: relative;
  overflow: hidden;
  transition: all var(--transition-base);
}

.auth-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%);
  transform: scaleX(0);
  transform-origin: left;
  animation: lineReveal 0.6s var(--transition-spring) forwards;
  animation-delay: 100ms;
}

@keyframes lineReveal {
  to { transform: scaleX(1); }
}

.auth-card.visible {
  animation: cardEntrance 0.6s var(--transition-spring) forwards;
}

@keyframes cardEntrance {
  from { 
    opacity: 0; 
    transform: translateY(30px) scale(0.95); 
  }
  to { 
    opacity: 1; 
    transform: translateY(0) scale(1); 
  }
}

/* Card Header */
.card-header {
  display: flex;
  justify-content: center;
  margin-bottom: 32px;
}

.brand-mark {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 
    var(--shadow-md),
    0 0 0 1px rgba(196, 93, 61, 0.1),
    inset 0 1px 0 rgba(255,255,255,0.2);
  transform: scale(0.8) rotate(-10deg);
  opacity: 0;
  transition: all 0.5s var(--transition-spring);
}

.brand-mark.visible {
  transform: scale(1) rotate(0deg);
  opacity: 1;
}

.brand-mark:hover {
  transform: scale(1.05) rotate(2deg);
  box-shadow: 
    var(--shadow-lg),
    0 0 0 1px rgba(196, 93, 61, 0.15),
    inset 0 1px 0 rgba(255,255,255,0.2);
}

/* Title Group */
.card-title-group {
  text-align: center;
  margin-bottom: 36px;
  position: relative;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.5s var(--transition-spring);
}

.card-title-group.visible {
  opacity: 1;
  transform: translateY(0);
}

.card-title {
  font-size: 28px;
  font-weight: 800;
  color: var(--fg);
  letter-spacing: -0.02em;
  margin-bottom: 8px;
  line-height: 1.2;
}

.card-subtitle {
  font-size: 15.5px;
  color: var(--fg-muted);
  font-weight: 400;
}

.title-accent {
  display: block;
  width: 56px;
  height: 3px;
  border-radius: var(--radius-full);
  background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%);
  margin: 16px auto 0;
  transform: scaleX(0);
  transform-origin: center;
  animation: accentReveal 0.5s var(--transition-spring) forwards;
  animation-delay: 400ms;
}

@keyframes accentReveal {
  to { transform: scaleX(1); }
}

/* Form */
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.5s var(--transition-spring);
}

.auth-form.visible {
  opacity: 1;
  transform: translateY(0);
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--fg);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.field-label span {
  color: var(--fg);
}

.input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 16px;
  color: var(--fg-subtle);
  pointer-events: none;
  transition: color var(--transition-fast);
  z-index: 2;
}

.input-field {
  width: 100%;
  padding: 16px 18px 16px 52px;
  border-radius: var(--radius-md);
  background: var(--bg-muted);
  border: 1px solid var(--border);
  color: var(--fg);
  font-size: 15.5px;
  font-family: inherit;
  transition: all var(--transition-fast);
  box-shadow: var(--shadow-sm);
}

.input-field:hover:not(:focus):not(:disabled) {
  border-color: var(--border-strong);
  background: var(--bg-elevated);
}

.input-field:focus {
  outline: none;
  border-color: var(--brand);
  background: var(--bg-elevated);
  box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
}

.input-field:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.input-field::placeholder {
  color: var(--fg-subtle);
}

.input-field:focus + .input-icon,
.input-wrapper:focus-within .input-icon {
  color: var(--brand);
}

/* Toggle Password */
.toggle-password {
  position: absolute;
  right: 14px;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  background: transparent;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--fg-subtle);
  cursor: pointer;
  transition: all var(--transition-fast);
  padding: 0;
}

.toggle-password:hover {
  background: var(--brand-pale);
  color: var(--brand);
}

.toggle-password:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--brand-pale);
}

/* Form Messages */
.form-error,
.form-success {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 500;
  animation: slideIn 0.3s var(--transition-spring);
}

.form-error {
  background: var(--error-pale);
  border: 1px solid var(--error);
  color: var(--error);
}

.form-success {
  background: var(--success-pale);
  border: 1px solid var(--success);
  color: var(--success);
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes shakeIn {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Submit Button */
.auth-form .submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 52px;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%);
  border: none;
  color: white;
  font-weight: 600;
  font-size: 15.5px;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
  box-shadow: 
    0 2px 8px rgba(196, 93, 61, 0.25),
    0 0 0 1px rgba(196, 93, 61, 0.1);
  margin-top: 4px;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.5s var(--transition-spring);
}

.auth-form.visible .submit-btn {
  opacity: 1;
  transform: translateY(0);
}

.submit-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, var(--brand-dark) 0%, var(--brand) 100%);
  transform: translateY(-2px);
  box-shadow: 
    0 6px 20px rgba(196, 93, 61, 0.35),
    0 0 0 1px rgba(196, 93, 61, 0.15);
}

.submit-btn:active:not(:disabled) {
  transform: translateY(0);
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
  box-shadow: 0 2px 8px rgba(196, 93, 61, 0.15);
}

.btn-spinner {
  width: 20px;
  height: 20px;
  border: 2.5px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

/* Card Footer */
.card-footer {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding-top: 24px;
  margin-top: 8px;
  border-top: 1px solid var(--border);
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.5s var(--transition-spring);
}

.card-footer.visible {
  opacity: 1;
  transform: translateY(0);
}

/* Divider */
.divider {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--fg-subtle);
  font-size: 13px;
  font-weight: 500;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--border);
}

/* Social Buttons */
.social-buttons {
  display: flex;
  gap: 12px;
}

.social-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 48px;
  border-radius: var(--radius-md);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  color: var(--fg);
  font-weight: 600;
  font-size: 14px;
  font-family: inherit;
  cursor: pointer;
  transition: all var(--transition-fast);
  box-shadow: var(--shadow-sm);
}

.social-btn:hover {
  background: var(--bg-muted);
  border-color: var(--border-strong);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  color: var(--fg);
}

.social-btn:active {
  transform: translateY(0);
}

.social-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
  border-color: var(--brand);
}

/* Switch Text */
.switch-text {
  text-align: center;
  font-size: 14.5px;
  color: var(--fg-muted);
  margin: 0;
}

.switch-link {
  color: var(--brand);
  font-weight: 600;
  text-decoration: none;
  transition: all var(--transition-fast);
  position: relative;
}

.switch-link::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--brand);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform var(--transition-fast);
}

.switch-link:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.switch-link:hover {
  color: var(--brand-dark);
}

/* Back to Shop */
.back-shop {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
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
}

.back-shop:hover {
  background: var(--brand-pale);
  border-color: var(--brand);
  color: var(--brand);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.back-shop:active {
  transform: translateY(0);
}

.back-shop:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
  border-color: var(--brand);
}

/* Responsive */
@media (max-width: 480px) {
  .auth-root {
    padding: 24px 16px;
  }
  
  .auth-card {
    padding: 36px 24px;
    border-radius: var(--radius-lg);
  }
  
  .card-title {
    font-size: 24px;
  }
  
  .input-field {
    padding: 14px 16px 14px 48px;
    font-size: 15px;
  }
  
  .submit-btn {
    height: 48px;
    font-size: 15px;
  }
  
  .social-btn {
    height: 44px;
    font-size: 13.5px;
  }
  
  .brand-mark {
    width: 48px;
    height: 48px;
    border-radius: 12px;
  }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
  
  .blob,
  .particle {
    animation: none;
  }
  
  .auth-card,
  .brand-mark,
  .card-title-group,
  .auth-form,
  .card-footer,
  .submit-btn {
    animation: none;
    opacity: 1;
    transform: none;
  }
  
  .title-accent {
    animation: none;
    transform: scaleX(1);
  }
}
`;

export { authStyles };