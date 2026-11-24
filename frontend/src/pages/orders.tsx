import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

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
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);

  // ---------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------

  const getErrorMessage = (json: any, fallback: string) => {
    if (typeof json?.detail === "string") {
      return json.detail;
    }

    if (typeof json?.message === "string") {
      return json.message;
    }

    if (typeof json?.error === "string") {
      return json.error;
    }

    return fallback;
  };

  const redirectToLogin = () => {
    navigate("/login", {
      replace: true,
      state: {
        from: "/orders",
      },
    });
  };

  const handleRateLimit = () => {
    setRateLimited(true);
    setError(null);
    setDetailsError(null);
    setPageError(null);
    setPaypalError(null);
    setMessageType(null);
  };

  const handleServerError = () => {
    setPageError(
      "Something went wrong on the server. Please try again later."
    );

    setError(null);
    setDetailsError(null);
    setPaypalError(null);
    setMessageType(null);
  };

  const handleUnexpectedError = () => {
    setPageError(
      "Unable to connect to the server. Please check your connection and try again."
    );

    setError(null);
    setDetailsError(null);
    setPaypalError(null);
    setMessageType(null);
  };

  // ---------------------------------------------------------
  // API CALLS
  // ---------------------------------------------------------

  const listOrders = async () => {
    try {
      const res = await fetch("/api/orders/list", {
        credentials: "include",
      });

      let json: any = {};

      try {
        json = await res.json();
      } catch {
        json = {};
      }

      if (!res.ok) {
        // ---------------------------------------------------
        // NOT AUTHENTICATED
        // ---------------------------------------------------

        if (res.status === 401) {
          redirectToLogin();
          return false;
        }

        // ---------------------------------------------------
        // RATE LIMITED
        // ---------------------------------------------------

        if (res.status === 429) {
          handleRateLimit();
          return false;
        }

        // ---------------------------------------------------
        // SERVER ERROR
        // ---------------------------------------------------

        if (res.status >= 500) {
          handleServerError();
          return false;
        }

        // ---------------------------------------------------
        // OTHER EXPECTED API ERROR
        // ---------------------------------------------------

        setError(
          getErrorMessage(
            json,
            `Unable to load your orders (${res.status}).`
          )
        );

        return false;
      }

      setOrders(Array.isArray(json) ? json : []);

      return true;
    } catch (err) {
      console.error("Orders fetch error:", err);

      handleUnexpectedError();

      return false;
    }
  };

  const getOrderDetails = async (orderId: number) => {
    setDetailsError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        credentials: "include",
      });

      let json: any = {};

      try {
        json = await res.json();
      } catch {
        json = {};
      }

      if (!res.ok) {
        // ---------------------------------------------------
        // NOT AUTHENTICATED
        // ---------------------------------------------------

        if (res.status === 401) {
          redirectToLogin();
          return;
        }

        // ---------------------------------------------------
        // RATE LIMITED
        // ---------------------------------------------------

        if (res.status === 429) {
          handleRateLimit();
          return;
        }

        // ---------------------------------------------------
        // ORDER NOT FOUND
        // ---------------------------------------------------

        if (res.status === 404) {
          setDetailsError("This order could not be found.");
          return;
        }

        // ---------------------------------------------------
        // SERVER ERROR
        // ---------------------------------------------------

        if (res.status >= 500) {
          handleServerError();
          return;
        }

        // ---------------------------------------------------
        // OTHER EXPECTED API ERROR
        // ---------------------------------------------------

        setDetailsError(
          getErrorMessage(
            json,
            `Unable to load order details (${res.status}).`
          )
        );

        return;
      }

      setOpenOrders((prev) =>
        prev.includes(orderId)
          ? prev
          : [...prev, orderId]
      );

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                details: json,
              }
            : order
        )
      );
    } catch (err) {
      console.error("Order details fetch error:", err);

      handleUnexpectedError();
    }
  };

  const payWithPayPalForOrder = async (orderId: number, shippingAddress: string, deliveryMethod: string) => {
    setPaypalLoading(orderId);
    setPaypalError(null);
    setError(null);
    setDetailsError(null);
    setMessageType(null);

    try {
      const payRes = await fetch(
        "/api/payment/create",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            order_id: orderId,
          }),
        }
      );

      let payJson: any = {};

      try {
        payJson = await payRes.json();
      } catch {
        payJson = {};
      }

      if (!payRes.ok) {
        if (payRes.status === 401) {
          redirectToLogin();
          return;
        }

        if (payRes.status === 429) {
          handleRateLimit();
          return;
        }

        if (payRes.status >= 500) {
          handleServerError(
            "Something went wrong while starting the payment. Please try again later."
          );
          return;
        }

        setPaypalError(
          getErrorMessage(
            payJson,
            `Failed to start PayPal payment (${payRes.status}).`
          )
        );
        setMessageType('error');
        return;
      }

      if (!payJson.approval_url) {
        setPaypalError(
          "PayPal did not return a payment link. Please try again."
        );
        return;
      }

      window.location.href = payJson.approval_url;
    } catch (err) {
      console.error("PayPal payment failed:", err);
      handleUnexpectedError();
    } finally {
      setPaypalLoading(null);
    }
  };

  const unviewOrder = (orderId: number) => {
    setOpenOrders((prev) =>
      prev.filter((id) => id !== orderId)
    );

    setDetailsError(null);
  };

  // ---------------------------------------------------------
  // AUTH + INITIAL LOAD
  // ---------------------------------------------------------

  useEffect(() => {
    /*
     * Wait until AuthContext has finished checking
     * /api/auth/profile.
     */
    if (authLoading) {
      return;
    }

    /*
     * AuthContext is now the source of truth.
     * If there is no authenticated user, go to login.
     */
    if (!user) {
      setLoading(false);
      redirectToLogin();
      return;
    }

    const load = async () => {
      setLoading(true);

      await listOrders();

      setLoading(false);
    };

    load();
  }, [authLoading, user]);

  // ---------------------------------------------------------
  // AUTH LOADING SCREEN
  // ---------------------------------------------------------

  if (authLoading) {
    return (
      <div className="orders-page">
        <style>{`
          .orders-page {
            min-height: 100vh;
            width: 100%;
            box-sizing: border-box;
            background:
              radial-gradient(
                circle at top,
                rgba(0, 200, 255, 0.08),
                transparent 35%
              ),
              linear-gradient(135deg, #050505, #0a0f1a);
            color: #e8e8ff;
            font-family: Inter, sans-serif;
            padding: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .orders-loading {
            width: min(500px, 90%);
            box-sizing: border-box;
            padding: 35px;
            text-align: center;
            border-radius: 20px;

            background: rgba(15, 15, 30, 0.78);
            border: 1px solid rgba(0, 200, 255, 0.3);

            backdrop-filter: blur(25px);

            box-shadow:
              0 0 40px rgba(0, 200, 255, 0.15),
              inset 0 0 30px rgba(0, 200, 255, 0.03);

            animation: ordersPulse 1.8s infinite ease-in-out;
          }

          .loading-title {
            color: #00c8ff;
            font-size: 25px;
            font-weight: 700;
            text-shadow: 0 0 12px rgba(0, 200, 255, 0.5);
          }

          .loading-text {
            margin-top: 10px;
            color: rgba(232, 232, 255, 0.65);
          }

          @keyframes ordersPulse {
            0% {
              box-shadow: 0 0 20px rgba(0, 200, 255, 0.12);
            }

            50% {
              box-shadow: 0 0 45px rgba(0, 200, 255, 0.32);
            }

            100% {
              box-shadow: 0 0 20px rgba(0, 200, 255, 0.12);
            }
          }
        `}</style>

        <div className="orders-loading">
          <div className="loading-title">
            Checking authentication...
          </div>

          <div className="loading-text">
            Please wait a moment.
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------
  // PAGE LOADING SCREEN
  // ---------------------------------------------------------

  if (loading) {
    return (
      <div className="orders-page">
        <style>{`
          .orders-page {
            min-height: 100vh;
            width: 100%;
            box-sizing: border-box;
            background:
              radial-gradient(
                circle at top,
                rgba(0, 200, 255, 0.08),
                transparent 35%
              ),
              linear-gradient(135deg, #050505, #0a0f1a);
            color: #e8e8ff;
            font-family: Inter, sans-serif;
            padding: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .orders-loading {
            width: min(500px, 90%);
            box-sizing: border-box;
            padding: 35px;
            text-align: center;
            border-radius: 20px;

            background: rgba(15, 15, 30, 0.78);
            border: 1px solid rgba(0, 200, 255, 0.3);

            backdrop-filter: blur(25px);

            box-shadow:
              0 0 40px rgba(0, 200, 255, 0.15),
              inset 0 0 30px rgba(0, 200, 255, 0.03);

            animation: ordersPulse 1.8s infinite ease-in-out;
          }

          .loading-title {
            color: #00c8ff;
            font-size: 25px;
            font-weight: 700;
            text-shadow: 0 0 12px rgba(0, 200, 255, 0.5);
          }

          .loading-text {
            margin-top: 10px;
            color: rgba(232, 232, 255, 0.65);
          }

          @keyframes ordersPulse {
            0% {
              box-shadow: 0 0 20px rgba(0, 200, 255, 0.12);
            }

            50% {
              box-shadow: 0 0 45px rgba(0, 200, 255, 0.32);
            }

            100% {
              box-shadow: 0 0 20px rgba(0, 200, 255, 0.12);
            }
          }
        `}</style>

        <div className="orders-loading">
          <div className="loading-title">
            Loading your orders...
          </div>

          <div className="loading-text">
            Please wait a moment.
          </div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------
  // RATE LIMIT ERROR
  // ---------------------------------------------------------

  if (rateLimited) {
    return (
      <div className="auth-wrapper">
        <style>{`
          .auth-wrapper {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #050505, #0a0f1a);
            font-family: Inter, sans-serif;
            padding: 20px;
          }

          .error-screen {
            width: 100%;
            max-width: 550px;
            padding: 45px;
            border-radius: 20px;
            background: rgba(15,15,30,0.75);
            backdrop-filter: blur(25px);
            border: 1px solid rgba(255,180,0,0.35);
            box-shadow: 0 0 40px rgba(255,180,0,0.12);
            color: white;
            text-align: center;
          }

          .error-icon {
            font-size: 55px;
            margin-bottom: 15px;
          }

          .error-screen h2 {
            color: #ffd166;
            font-size: 30px;
            margin-bottom: 15px;
          }

          .error-screen p {
            color: #d0d0df;
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 25px;
          }

          .retry-btn {
            padding: 12px 24px;
            border-radius: 12px;
            background: rgba(255,180,0,0.15);
            border: 1px solid rgba(255,180,0,0.35);
            color: white;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: 0.25s;
          }

          .retry-btn:hover {
            background: rgba(255,180,0,0.25);
            transform: scale(1.05);
          }
        `}</style>

        <div className="error-screen">
          <div className="error-icon">⏳</div>

          <h2>Too Many Requests</h2>

          <p>
            You are sending requests too quickly. Please wait a moment and
            try again.
          </p>

          <button
            className="retry-btn"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------
  // FULL PAGE ERROR
  // ---------------------------------------------------------

  if (pageError) {
    return (
      <div className="auth-wrapper">
        <style>{`
          .auth-wrapper {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: linear-gradient(135deg, #050505, #0a0f1a);
            font-family: Inter, sans-serif;
            padding: 20px;
          }

          .error-screen {
            width: 100%;
            max-width: 550px;
            padding: 45px;
            border-radius: 20px;
            background: rgba(15,15,30,0.75);
            backdrop-filter: blur(25px);
            border: 1px solid rgba(255,80,80,0.35);
            box-shadow: 0 0 40px rgba(255,80,80,0.12);
            color: white;
            text-align: center;
          }

          .error-icon {
            font-size: 55px;
            margin-bottom: 15px;
          }

          .error-screen h2 {
            color: #ff7070;
            font-size: 30px;
            margin-bottom: 15px;
          }

          .error-screen p {
            color: #d0d0df;
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 25px;
          }

          .retry-btn {
            padding: 12px 24px;
            border-radius: 12px;
            background: rgba(255,80,80,0.15);
            border: 1px solid rgba(255,80,80,0.35);
            color: white;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: 0.25s;
          }

          .retry-btn:hover {
            background: rgba(255,80,80,0.25);
            transform: scale(1.05);
          }
        `}</style>

        <div className="error-screen">
          <div className="error-icon">⚠️</div>

          <h2>Something went wrong</h2>

          <p>{pageError}</p>

          <button
            className="retry-btn"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------
  // NORMAL PAGE
  // ---------------------------------------------------------

  return (
    <div className="page-wrapper">
      <style>{`
        .page-wrapper {
          min-height: 100vh;
          background:
            radial-gradient(
              circle at top,
              rgba(0, 200, 255, 0.06),
              transparent 35%
            ),
            linear-gradient(135deg, #050505, #0a0f1a);

          color: #e8e8ff;
          font-family: Inter, sans-serif;
          padding: 24px;
        }

        .glass {
          background: rgba(15, 15, 30, 0.75);
          border: 1px solid rgba(0, 200, 255, 0.25);
          backdrop-filter: blur(25px);
          border-radius: 18px;
          padding: 22px;
          margin-bottom: 24px;

          box-shadow:
            0 0 40px rgba(0, 200, 255, 0.15);

          animation: fadeIn 0.4s ease;
        }

        .section-title {
          font-size: 22px;
          font-weight: 700;
          margin-bottom: 14px;

          color: #00c8ff;

          text-shadow:
            0 0 8px rgba(0,200,255,0.4);
        }

        .order-card {
          padding: 12px 0;

          border-bottom:
            1px solid rgba(255,255,255,0.1);

          display: flex;
          justify-content: space-between;
          align-items: center;

          transition: 0.25s;
        }

        .order-card:hover {
          transform: translateX(4px);

          border-bottom-color:
            rgba(0,200,255,0.4);
        }

        .btn {
          padding: 8px 12px;

          background:
            rgba(0,200,255,0.15);

          border:
            1px solid rgba(0,200,255,0.3);

          border-radius: 10px;

          cursor: pointer;

          color: white;

          margin-left: 10px;

          transition: 0.2s;
        }

        .btn:hover {
          background:
            rgba(0,200,255,0.25);

          transform: scale(1.05);

          box-shadow:
            0 0 12px rgba(0,200,255,0.12);
        }

        .details-box {
          margin-top: 10px;
          animation: slideDown 0.35s ease;
        }

        .item {
          padding: 10px 0;

          border-bottom:
            1px solid rgba(255,255,255,0.1);
        }

        .nav-btn {
          display: inline-block;

          padding: 10px 14px;

          border-radius: 12px;

          background:
            rgba(0,200,255,0.15);

          border:
            1px solid rgba(0,200,255,0.3);

          color: white;

          text-decoration: none;

          transition: 0.2s;
        }

        .nav-btn:hover {
          background:
            rgba(0,200,255,0.25);

          transform: scale(1.05);
        }

        .details-error {
          margin-bottom: 18px;

          padding: 14px 16px;

          border-radius: 12px;

          background:
            rgba(0,200,255,0.08);

          border:
            1px solid rgba(0,200,255,0.3);

          color: #7feaff;

          font-weight: 600;

          box-shadow:
            0 0 18px rgba(0,200,255,0.08);

          animation: fadeIn 0.3s ease;
        }

        .api-error {
          margin-bottom: 18px;
          padding: 14px 16px;
          border-radius: 12px;
          background: rgba(255,80,80,0.1);
          border: 1px solid rgba(255,80,80,0.3);
          color: #ff9b9b;
          font-weight: 600;
        }

        .toast {
          position: fixed;
          z-index: 9999;
          top: 24px;
          left: 50%;
          transform: translateX(-50%);
          padding: 14px 24px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 15px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.4);
          animation: toastIn 0.3s ease;
          max-width: 90vw;
          text-align: center;
        }

        .toast.success {
          background: rgba(0, 50, 0, 0.95);
          border: 1px solid #00aa00;
          color: #88ff88;
        }

        .toast.error {
          background: rgba(50, 0, 0, 0.95);
          border: 1px solid #ff4444;
          color: #ff8888;
        }

        @keyframes toastIn {
          from {
            opacity: 0;
            transform: translate(-50%, -10px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

      <div style={{ marginBottom: "20px" }}>
        <Link
          className="nav-btn"
          to="/"
        >
          ← Back
        </Link>
      </div>

      <div className="glass">
        <div className="section-title">
          Your Orders
        </div>

        {(error || detailsError) && (
          <div className={`toast ${error ? 'error' : 'error'}`}>
            {error || detailsError}
          </div>
        )}

        {orders.length === 0 && !error && (
          <div style={{ opacity: 0.7 }}>
            You have no orders yet.
          </div>
        )}

        {orders.map((order) => (
          <div key={order.id}>
            <div className="order-card">
              <div>
                <strong>
                  Order #{order.id}
                </strong>

                <div style={{ opacity: 0.7 }}>
                  {order.status} — $
                  {Number(order.total).toFixed(2)}
                </div>
              </div>

              <div>
                {!openOrders.includes(order.id) ? (
                  <button
                    className="btn"
                    onClick={() =>
                      getOrderDetails(order.id)
                    }
                  >
                    View
                  </button>
                ) : (
                  <button
                    className="btn"
                    onClick={() =>
                      unviewOrder(order.id)
                    }
                  >
                    Unview
                  </button>
                )}
              </div>
            </div>

            {openOrders.includes(order.id) &&
              order.details && (
                <div className="glass details-box">
                  <div className="section-title">
                    Order #{order.id} Details
                  </div>

                  <div className="item">
                    <strong>Status:</strong>{" "}
                    <span style={{
                      color: order.details.status === 'pending' ? '#ffd166' :
                             order.details.status === 'paid' ? '#aaffaa' :
                             order.details.status === 'shipped' ? '#7feaff' :
                             '#ff9b9b'
                    }}>
                      {order.details.status}
                    </span>
                  </div>

                  <div className="item">
                    <strong>
                      Shipping Address:
                    </strong>{" "}
                    {order.details.shipping_address}
                  </div>

                  <div className="item">
                    <strong>
                      Delivery Method:
                    </strong>{" "}
                    {order.details.delivery_method}
                  </div>

                  <div className="item">
                    <strong>Subtotal:</strong> $
                    {Number(
                      order.details.subtotal
                    ).toFixed(2)}
                  </div>

                  <div className="item">
                    <strong>Tax:</strong> $
                    {Number(
                      order.details.tax
                    ).toFixed(2)}
                  </div>

                  <div className="item">
                    <strong>Total:</strong> $
                    {Number(
                      order.details.total
                    ).toFixed(2)}
                  </div>

                  <div className="item">
                    <strong>Created:</strong>{" "}
                    {order.details.created_at}
                  </div>

                  {order.details.status === 'pending' && (
                    <div style={{ marginTop: "20px" }}>
                      <button
                        className="btn"
                        onClick={() => payWithPayPalForOrder(
                          order.id,
                          order.details.shipping_address,
                          order.details.delivery_method
                        )}
                        disabled={paypalLoading === order.id}
                        style={{
                          background: paypalLoading === order.id
                            ? 'rgba(255,180,0,0.3)'
                            : 'rgba(0,200,255,0.25)',
                          border: '1px solid rgba(0,200,255,0.4)',
                          width: '100%',
                          padding: '14px',
                          fontSize: '16px',
                          fontWeight: 600
                        }}
                      >
                        {paypalLoading === order.id ? (
                          'Redirecting to PayPal...'
                        ) : (
                          'Pay with PayPal'
                        )}
                      </button>
                      {paypalError && (
                        <div className="api-error" style={{ marginTop: "12px" }}>
                          {paypalError}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className="section-title"
                    style={{ marginTop: "20px" }}
                  >
                    Items
                  </div>

                  {Array.isArray(
                    order.details.items
                  ) &&
                    order.details.items.map(
                      (item: any) => (
                        <div
                          key={item.product_id}
                          className="item"
                        >
                          <strong>
                            {item.name}
                          </strong>

                          <div
                            style={{
                              opacity: 0.7,
                            }}
                          >
                            ${item.price} ×{" "}
                            {item.quantity}
                          </div>
                        </div>
                      )
                    )}
                </div>
              )}
          </div>
        ))}
      </div>
    </div>
  );
}