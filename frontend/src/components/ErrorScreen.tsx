import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

interface ErrorScreenProps {
  icon: string;
  title: string;
  message: string;
  onRetry?: () => void;
  variant?: "error" | "warning" | "info";
  showBackLink?: boolean;
  backLinkHref?: string;
  backLinkText?: string;
  autoRetry?: boolean;
  retryDelay?: number;
}

export default function ErrorScreen({
  icon,
  title,
  message,
  onRetry,
  variant = "error",
  showBackLink = true,
  backLinkHref = "/",
  backLinkText = "← Back to Store",
  autoRetry = false,
  retryDelay = 5000,
}: ErrorScreenProps) {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(retryDelay / 1000);
  const [canRetry, setCanRetry] = useState(!autoRetry);

  useEffect(() => {
    if (autoRetry && variant === "warning") {
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setCanRetry(true);
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [autoRetry, variant]);

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
    } else if (variant === "warning" && autoRetry) {
      // For rate limiting, just reload to re-fetch data
      window.location.reload();
    } else {
      navigate(backLinkHref);
    }
  };

  const handleBack = () => {
    navigate(backLinkHref);
  };

  const variantStyles = {
    error: {
      iconBg: "var(--error-pale)",
      iconColor: "var(--error)",
      borderColor: "var(--error)",
      btnBg: "var(--error)",
      btnHoverBg: "#a83d3d",
      btnShadow: "rgba(192, 77, 77, 0.25)",
      btnHoverShadow: "rgba(192, 77, 77, 0.35)",
    },
    warning: {
      iconBg: "var(--warning-pale)",
      iconColor: "var(--warning)",
      borderColor: "var(--warning)",
      btnBg: "var(--warning)",
      btnHoverBg: "#b07234",
      btnShadow: "rgba(201, 130, 60, 0.25)",
      btnHoverShadow: "rgba(201, 130, 60, 0.35)",
    },
    info: {
      iconBg: "var(--brand-pale)",
      iconColor: "var(--brand)",
      borderColor: "var(--brand)",
      btnBg: "var(--brand)",
      btnHoverBg: "var(--brand-dark)",
      btnShadow: "rgba(196, 93, 61, 0.25)",
      btnHoverShadow: "rgba(196, 93, 61, 0.35)",
    },
  };

  const style = variantStyles[variant];

  return (
    <div className="error-screen-root">
      <style>{`
        .error-screen-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 32px 24px;
          background: #faf8f5;
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        /* Define CSS variables locally so they work standalone */
        .error-screen-root {
          --bg: #faf8f5;
          --bg-elevated: #ffffff;
          --bg-muted: #f3f0eb;
          --fg: #1c1a18;
          --fg-muted: #6b6660;
          --fg-subtle: #a8a098;
          --brand: #c45d3d;
          --brand-light: #d97a5a;
          --brand-pale: #fceee8;
          --brand-dark: #9d4a2f;
          --accent: #7d9b76;
          --accent-light: #9abd93;
          --accent-pale: #eef5ed;
          --success: #6b8e5c;
          --success-pale: #eef5ec;
          --error: #c04d4d;
          --error-pale: #fceeee;
          --warning: #c9823c;
          --warning-pale: #fdf3e7;
          --border: #e8e4df;
          --border-strong: #ddd8d3;
          --shadow-sm: 0 1px 2px rgba(28,26,24,0.04), 0 1px 4px rgba(28,26,24,0.03);
          --shadow-md: 0 4px 12px rgba(28,26,24,0.06), 0 2px 4px rgba(28,26,24,0.04);
          --shadow-lg: 0 12px 32px rgba(28,26,24,0.08), 0 4px 12px rgba(28,26,24,0.05);
          --shadow-xl: 0 20px 48px rgba(28,26,24,0.1), 0 8px 16px rgba(28,26,24,0.06);
          --radius-sm: 8px;
          --radius-md: 12px;
          --radius-lg: 16px;
          --radius-xl: 24px;
          --radius-full: 9999px;
          --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-spring: 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .error-card {
          width: 100%;
          max-width: 480px;
          background: var(--bg-elevated);
          border: 2px solid ${style.borderColor};
          border-radius: var(--radius-xl);
          padding: 56px 40px;
          text-align: center;
          box-shadow: var(--shadow-xl);
          position: relative;
          overflow: hidden;
          animation: cardIn 0.5s var(--transition-spring);
        }

        @keyframes cardIn {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .error-card::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, ${style.iconColor}, ${style.btnBg});
          border-radius: var(--radius-xl) var(--radius-xl) 0 0;
        }

        .error-icon-wrapper {
          width: 96px;
          height: 96px;
          margin: 0 auto 28px;
          border-radius: 50%;
          background: ${style.iconBg};
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 0 4px ${style.iconBg}, 0 8px 24px ${style.btnShadow};
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 0 4px ${style.iconBg}, 0 8px 24px ${style.btnShadow}; }
          50% { box-shadow: 0 0 0 8px ${style.iconBg}, 0 12px 32px ${style.btnShadow}; }
        }

        .error-icon {
          font-size: 42px;
          line-height: 1;
        }

        .error-title {
          font-size: 24px;
          font-weight: 700;
          color: var(--fg);
          margin-bottom: 12px;
          letter-spacing: -0.01em;
        }

        .error-message {
          color: var(--fg-muted);
          font-size: 15px;
          line-height: 1.7;
          margin-bottom: 32px;
          max-width: 360px;
          margin-left: auto;
          margin-right: auto;
        }

        .error-actions {
          display: flex;
          flex-direction: column;
          gap: 14px;
          align-items: center;
        }

        .retry-btn {
          width: 100%;
          max-width: 280px;
          padding: 16px 32px;
          border-radius: var(--radius-full);
          background: ${style.btnBg};
          border: none;
          color: white;
          font-weight: 600;
          font-size: 15px;
          cursor: ${canRetry ? "pointer" : "not-allowed"};
          transition: all var(--transition-fast);
          box-shadow: 0 4px 16px ${style.btnShadow};
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          opacity: ${canRetry ? 1 : 0.6};
        }

        .retry-btn:hover:not(:disabled) {
          background: ${style.btnHoverBg};
          transform: translateY(-2px);
          box-shadow: 0 8px 24px ${style.btnHoverShadow};
        }

        .retry-btn:active:not(:disabled) {
          transform: translateY(0);
        }

        .retry-btn:disabled {
          cursor: not-allowed;
        }

        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          border-radius: var(--radius-full);
          background: var(--bg-muted);
          border: 1px solid var(--border);
          color: var(--fg-muted);
          font-weight: 600;
          font-size: 14px;
          text-decoration: none;
          transition: all var(--transition-fast);
          box-shadow: var(--shadow-sm);
        }

        .back-link:hover {
          background: var(--brand-pale);
          border-color: var(--brand);
          color: var(--brand);
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }

        .countdown-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: var(--radius-full);
          background: ${style.iconBg};
          color: ${style.iconColor};
          font-weight: 600;
          font-size: 13px;
          margin-bottom: 8px;
          animation: countdownPulse 1s ease-in-out infinite;
        }

        @keyframes countdownPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }

        .spinning {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* Progress bar for rate limiting */
        .progress-container {
          width: 100%;
          max-width: 280px;
          height: 6px;
          background: var(--bg-muted);
          border-radius: var(--radius-full);
          overflow: hidden;
          margin-top: 16px;
          margin-bottom: 8px;
        }

        .progress-bar {
          height: 100%;
          background: linear-gradient(90deg, ${style.iconColor}, ${style.btnBg});
          border-radius: var(--radius-full);
          transition: width 1s linear, opacity 0.3s;
          width: ${((retryDelay - countdown * 1000) / retryDelay) * 100}%;
        }

        .decorative-elements {
          position: absolute;
          inset: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .decorative-circle {
          position: absolute;
          border-radius: 50%;
          opacity: 0.08;
          animation: float 8s ease-in-out infinite;
        }

        .decorative-circle-1 {
          width: 120px;
          height: 120px;
          top: -40px;
          right: -40px;
          background: ${style.iconColor};
          animation-delay: 0s;
        }

        .decorative-circle-2 {
          width: 80px;
          height: 80px;
          bottom: -20px;
          left: -20px;
          background: ${style.iconColor};
          animation-delay: -3s;
        }

        .decorative-circle-3 {
          width: 40px;
          height: 40px;
          top: 40%;
          right: 10%;
          background: ${style.iconColor};
          animation-delay: -5s;
        }

        @keyframes float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(15px, -15px) scale(1.1); }
          66% { transform: translate(-10px, 10px) scale(0.95); }
        }

        @media (max-width: 480px) {
          .error-card {
            padding: 40px 24px;
            max-width: 100%;
          }
          .error-icon-wrapper {
            width: 80px;
            height: 80px;
          }
          .error-icon {
            font-size: 36px;
          }
          .error-title {
            font-size: 20px;
          }
        }
      `}</style>

      <div className="decorative-elements">
        <div className="decorative-circle decorative-circle-1" />
        <div className="decorative-circle decorative-circle-2" />
        <div className="decorative-circle decorative-circle-3" />
      </div>

      <div className="error-icon-wrapper">
        <span className="error-icon">{icon}</span>
      </div>

      <h1 className="error-title">{title}</h1>

      {variant === "warning" && autoRetry && !canRetry && (
        <div className="countdown-badge">
          ⏳ Retrying in {countdown}s...
        </div>
      )}

      {/* Progress bar for rate limiting */}
      {variant === "warning" && autoRetry && !canRetry && (
        <div className="progress-container" role="progressbar" aria-valuenow={Math.round(((retryDelay - countdown * 1000) / retryDelay) * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-bar" style={{ width: `${((retryDelay - countdown * 1000) / retryDelay) * 100}%` }} />
        </div>
      )}

      <p className="error-message">{message}</p>

      <div className="error-actions">
        {/* Rate limiting: single button with countdown, no back link */}
        {variant === "warning" && autoRetry ? (
          <button
            className="retry-btn"
            onClick={handleRetry}
            disabled={!canRetry}
          >
            {canRetry ? (
              "Try Again"
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="spinning">
                  <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                  <path d="M12 6v6l4 2" strokeOpacity="1" />
                </svg>
                Reloading in {countdown}s...
              </>
            )}
          </button>
        ) : (
          <>
            <button
              className="retry-btn"
              onClick={handleRetry}
              disabled={!canRetry}
            >
              Try Again
            </button>

            {showBackLink && (
              <Link to={backLinkHref} className="back-link" onClick={handleBack}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                {backLinkText}
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}