import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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
    margin-bottom: 24px;
    animation: cardIn 0.5s var(--transition-spring);
  }

  .admin-card:last-of-type {
    margin-bottom: 0;
  }

  @keyframes cardIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border);
  }

  .section-title {
    font-size: 20px;
    font-weight: 700;
    color: var(--fg);
    margin: 0;
  }

  .section-accent {
    width: 48px;
    height: 3px;
    border-radius: var(--radius-full);
    background: linear-gradient(90deg, var(--brand) 0%, var(--accent) 100%);
    margin-top: 8px;
  }

  /* Form */
  .admin-form {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .form-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .input {
    width: 100%;
    padding: 14px 16px;
    border-radius: var(--radius-md);
    background: var(--bg-muted);
    border: 1px solid var(--border);
    color: var(--fg);
    font-size: 15px;
    font-family: inherit;
    transition: all var(--transition-fast);
    box-shadow: var(--shadow-sm);
  }

  .input:hover:not(:focus):not(:disabled) {
    border-color: var(--border-strong);
    background: var(--bg-elevated);
  }

  .input:focus {
    outline: none;
    border-color: var(--brand);
    background: var(--bg-elevated);
    box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
  }

  .input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .input::placeholder {
    color: var(--fg-subtle);
  }

  .input.invalid {
    border-color: var(--error);
    background: var(--error-pale);
  }

  .input.invalid:focus {
    box-shadow: 0 0 0 3px var(--error-pale), var(--shadow-md);
  }

  .select {
    width: 100%;
    padding: 14px 16px;
    border-radius: var(--radius-md);
    background: var(--bg-muted);
    border: 1px solid var(--border);
    color: var(--fg);
    font-size: 15px;
    font-family: inherit;
    transition: all var(--transition-fast);
    box-shadow: var(--shadow-sm);
    cursor: pointer;
  }

  .select:hover:not(:focus):not(:disabled) {
    border-color: var(--border-strong);
    background: var(--bg-elevated);
  }

  .select:focus {
    outline: none;
    border-color: var(--brand);
    background: var(--bg-elevated);
    box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
  }

  .select option {
    background: var(--bg-elevated);
    color: var(--fg);
  }

  /* Buttons */
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: 100%;
    padding: 14px 20px;
    border-radius: var(--radius-md);
    background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%);
    border: none;
    color: white;
    font-weight: 600;
    font-size: 15px;
    font-family: inherit;
    cursor: pointer;
    transition: all var(--transition-fast);
    box-shadow: 0 2px 8px rgba(196, 93, 61, 0.25), 0 0 0 1px rgba(196, 93, 61, 0.1);
    margin-top: 4px;
  }

  .btn:hover:not(:disabled) {
    background: linear-gradient(135deg, var(--brand-dark) 0%, var(--brand) 100%);
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(196, 93, 61, 0.35), 0 0 0 1px rgba(196, 93, 61, 0.15);
  }

  .btn:active:not(:disabled) {
    transform: translateY(0);
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }

  .btn-danger {
    background: linear-gradient(135deg, var(--error) 0%, #d96b6b 100%);
    box-shadow: 0 2px 8px rgba(192, 77, 77, 0.25), 0 0 0 1px rgba(192, 77, 77, 0.1);
  }

  .btn-danger:hover:not(:disabled) {
    background: linear-gradient(135deg, #a83a3a 0%, var(--error) 100%);
    box-shadow: 0 6px 20px rgba(192, 77, 77, 0.35), 0 0 0 1px rgba(192, 77, 77, 0.15);
  }

  /* Back Button */
  .back-btn {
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
    .input, .select { padding: 12px 14px; font-size: 14px; }
    .btn { padding: 12px 16px; font-size: 14px; }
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

function getErrorMessage(json: any, fallback: string) {
  if (typeof json?.detail === "string") return json.detail;
  if (typeof json?.message === "string") return json.message;
  if (typeof json?.error === "string") return json.error;
  return fallback;
}

export default function AdminProductPage() {
  const navigate = useNavigate();

  const { user, loading: authLoading } = useAuth();

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [invalidFields, setInvalidFields] = useState<string[]>([]);

  const [createData, setCreateData] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    category_id: "",
    image_url: "",
  });

  const [updateData, setUpdateData] = useState({
    product_id: "",
    name: "",
    description: "",
    price: "",
    stock: "",
    category_id: "",
    image_url: "",
    is_active: "",
  });

  const [deleteId, setDeleteId] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      navigate("/login", {
        replace: true,
        state: { from: "/admin/products" },
      });
      return;
    }

    if (!user.is_admin) {
      navigate("/", { replace: true });
    }
  }, [authLoading, user, navigate]);

  function markInvalid(fields: string[]) {
    setInvalidFields(fields);
  }

  function validateCreate() {
    const missing: string[] = [];

    if (!createData.name.trim()) {
      missing.push("name");
    }

    if (
      !createData.price.trim() ||
      isNaN(parseFloat(createData.price))
    ) {
      missing.push("price");
    }

    if (
      !createData.stock.trim() ||
      isNaN(parseInt(createData.stock))
    ) {
      missing.push("stock");
    }

    if (
      !createData.category_id.trim() ||
      isNaN(parseInt(createData.category_id))
    ) {
      missing.push("category_id");
    }

    if (missing.length > 0) {
      markInvalid(missing);
      return "Please fill all required fields.";
    }

    markInvalid([]);
    return null;
  }

  function validateUpdate() {
    const missing: string[] = [];

    if (
      !updateData.product_id.trim() ||
      isNaN(parseInt(updateData.product_id))
    ) {
      missing.push("product_id");
    }

    if (missing.length > 0) {
      markInvalid(missing);
      return "Product ID is required.";
    }

    markInvalid([]);
    return null;
  }

  function validateDelete() {
    const missing: string[] = [];

    if (
      !deleteId.trim() ||
      isNaN(parseInt(deleteId))
    ) {
      missing.push("deleteId");
    }

    if (missing.length > 0) {
      markInvalid(missing);
      return "Product ID is required.";
    }

    markInvalid([]);
    return null;
  }

  function handleAuthError(status: number, json: any) {
    if (status === 401) {
      navigate("/login", {
        replace: true,
        state: { from: "/admin/products" },
      });
      return true;
    }

    if (status === 403) {
      setErrorMsg(
        getErrorMessage(
          json,
          "You do not have permission to perform this action."
        )
      );
      return true;
    }

    if (status === 429) {
      setErrorMsg(
        getErrorMessage(
          json,
          "Too many requests. Please wait a moment and try again."
        )
      );
      return true;
    }

    return false;
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const validation = validateCreate();

    if (validation) {
      setErrorMsg(validation);
      setSuccessMsg("");
      setTimeout(() => { setErrorMsg(""); }, 3000);
      return;
    }

    try {
      const res = await fetch("/api/admin/product", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createData.name,
          description: createData.description || null,
          price: parseFloat(createData.price),
          stock: parseInt(createData.stock),
          category_id: parseInt(createData.category_id),
          image_url: createData.image_url || null,
        }),
      });

      let json: any = {};
      try { json = await res.json(); } catch { json = {}; }

      if (handleAuthError(res.status, json)) return;

      if (!res.ok) {
        setErrorMsg(getErrorMessage(json, "Failed to create product."));
        setSuccessMsg("");
        setTimeout(() => { setErrorMsg(""); }, 3000);
        return;
      }

      setSuccessMsg("Product created!");
      setErrorMsg("");
      setTimeout(() => { setSuccessMsg(""); }, 3000);

      setCreateData({
        name: "",
        description: "",
        price: "",
        stock: "",
        category_id: "",
        image_url: "",
      });
      setInvalidFields([]);
    } catch (err: any) {
      console.error("Create product error:", err);
      setErrorMsg(err?.message || "Unable to connect to the server.");
      setSuccessMsg("");
      setTimeout(() => { setErrorMsg(""); }, 3000);
    }
  }

  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const validation = validateUpdate();

    if (validation) {
      setErrorMsg(validation);
      setSuccessMsg("");
      setTimeout(() => { setErrorMsg(""); }, 3000);
      return;
    }

    try {
      const res = await fetch(
        `/api/admin/product/${updateData.product_id}`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: updateData.name || null,
            description: updateData.description || null,
            price: updateData.price ? parseFloat(updateData.price) : null,
            stock: updateData.stock ? parseInt(updateData.stock) : null,
            category_id: updateData.category_id ? parseInt(updateData.category_id) : null,
            image_url: updateData.image_url || null,
            is_active: updateData.is_active === "" ? null : updateData.is_active === "true",
          }),
        }
      );

      let json: any = {};
      try { json = await res.json(); } catch { json = {}; }

      if (handleAuthError(res.status, json)) return;

      if (!res.ok) {
        setErrorMsg(getErrorMessage(json, "Failed to update product."));
        setSuccessMsg("");
        setTimeout(() => { setErrorMsg(""); }, 3000);
        return;
      }

      setSuccessMsg("Product updated!");
      setErrorMsg("");
      setTimeout(() => { setSuccessMsg(""); }, 3000);
      setInvalidFields([]);
    } catch (err: any) {
      console.error("Update product error:", err);
      setErrorMsg(err?.message || "Unable to connect to the server.");
      setSuccessMsg("");
      setTimeout(() => { setErrorMsg(""); }, 3000);
    }
  }

  async function handleDelete(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const validation = validateDelete();

    if (validation) {
      setErrorMsg(validation);
      setSuccessMsg("");
      setTimeout(() => { setErrorMsg(""); }, 3000);
      return;
    }

    try {
      const res = await fetch(
        `/api/admin/product/${deleteId}`,
        { method: "DELETE", credentials: "include" }
      );

      let json: any = {};
      try { json = await res.json(); } catch { json = {}; }

      if (handleAuthError(res.status, json)) return;

      if (!res.ok) {
        setErrorMsg(getErrorMessage(json, "Failed to delete product."));
        setSuccessMsg("");
        setTimeout(() => { setErrorMsg(""); }, 3000);
        return;
      }

      setSuccessMsg("Product deleted!");
      setErrorMsg("");
      setDeleteId("");
      setInvalidFields([]);
      setTimeout(() => { setSuccessMsg(""); }, 3000);
    } catch (err: any) {
      console.error("Delete product error:", err);
      setErrorMsg(err?.message || "Unable to connect to the server.");
      setSuccessMsg("");
      setTimeout(() => { setErrorMsg(""); }, 3000);
    }
  }

  if (authLoading) {
    return (
      <div className="admin-root">
        <style>{adminStyles}</style>
        <div className="loading-screen">
          <div className="loading-spinner" />
          Checking admin...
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
          <h1 className="admin-title">Manage Products</h1>
        </header>

        {errorMsg && <div className="toast error">{errorMsg}</div>}
        {successMsg && <div className="toast success">{successMsg}</div>}

        {/* CREATE PRODUCT */}
        <section className="admin-card">
          <div className="card-header">
            <h2 className="section-title">Create Product</h2>
            <span className="section-accent" />
          </div>

          <form className="admin-form" onSubmit={handleCreate}>
            <div className="form-field">
              <label className="field-label">Name *</label>
              <input
                className={`input ${invalidFields.includes("name") ? "invalid" : ""}`}
                placeholder="Product name"
                value={createData.name}
                onChange={(e) => setCreateData({ ...createData, name: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label">Description</label>
              <input
                className="input"
                placeholder="Product description (optional)"
                value={createData.description}
                onChange={(e) => setCreateData({ ...createData, description: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Price *</label>
              <input
                className={`input ${invalidFields.includes("price") ? "invalid" : ""}`}
                placeholder="Price (e.g. 29.99)"
                value={createData.price}
                onChange={(e) => setCreateData({ ...createData, price: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label">Stock *</label>
              <input
                className={`input ${invalidFields.includes("stock") ? "invalid" : ""}`}
                placeholder="Stock quantity"
                value={createData.stock}
                onChange={(e) => setCreateData({ ...createData, stock: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label">Category ID *</label>
              <input
                className={`input ${invalidFields.includes("category_id") ? "invalid" : ""}`}
                placeholder="Category ID"
                value={createData.category_id}
                onChange={(e) => setCreateData({ ...createData, category_id: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label">Image URL</label>
              <input
                className="input"
                placeholder="Image URL (optional)"
                value={createData.image_url}
                onChange={(e) => setCreateData({ ...createData, image_url: e.target.value })}
              />
            </div>

            <button className="btn" type="submit">Create Product</button>
          </form>
        </section>

        {/* UPDATE PRODUCT */}
        <section className="admin-card">
          <div className="card-header">
            <h2 className="section-title">Update Product</h2>
            <span className="section-accent" />
          </div>

          <form className="admin-form" onSubmit={handleUpdate}>
            <div className="form-field">
              <label className="field-label">Product ID *</label>
              <input
                className={`input ${invalidFields.includes("product_id") ? "invalid" : ""}`}
                placeholder="Product ID to update"
                value={updateData.product_id}
                onChange={(e) => setUpdateData({ ...updateData, product_id: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="field-label">Name</label>
              <input
                className="input"
                placeholder="New name (optional)"
                value={updateData.name}
                onChange={(e) => setUpdateData({ ...updateData, name: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Description</label>
              <input
                className="input"
                placeholder="New description (optional)"
                value={updateData.description}
                onChange={(e) => setUpdateData({ ...updateData, description: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Price</label>
              <input
                className="input"
                placeholder="New price (optional)"
                value={updateData.price}
                onChange={(e) => setUpdateData({ ...updateData, price: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Stock</label>
              <input
                className="input"
                placeholder="New stock (optional)"
                value={updateData.stock}
                onChange={(e) => setUpdateData({ ...updateData, stock: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Category ID</label>
              <input
                className="input"
                placeholder="New category ID (optional)"
                value={updateData.category_id}
                onChange={(e) => setUpdateData({ ...updateData, category_id: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Image URL</label>
              <input
                className="input"
                placeholder="New image URL (optional)"
                value={updateData.image_url}
                onChange={(e) => setUpdateData({ ...updateData, image_url: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="field-label">Is Active</label>
              <select className="select" value={updateData.is_active} onChange={(e) => setUpdateData({ ...updateData, is_active: e.target.value })}>
                <option value="">Select (optional)</option>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            </div>

            <button className="btn" type="submit">Update Product</button>
          </form>
        </section>

        {/* DELETE PRODUCT */}
        <section className="admin-card">
          <div className="card-header">
            <h2 className="section-title">Delete Product</h2>
            <span className="section-accent" />
          </div>

          <form className="admin-form" onSubmit={handleDelete}>
            <div className="form-field">
              <label className="field-label">Product ID *</label>
              <input
                className={`input ${invalidFields.includes("deleteId") ? "invalid" : ""}`}
                placeholder="Product ID to delete"
                value={deleteId}
                onChange={(e) => setDeleteId(e.target.value)}
                required
              />
            </div>

            <button className="btn btn-danger" type="submit">Delete Product</button>
          </form>
        </section>

        <button className="back-btn" onClick={() => navigate("/admin")}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Back to Admin Dashboard</span>
        </button>
      </div>
    </div>
  );
}