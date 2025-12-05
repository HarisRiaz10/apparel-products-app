import { useState } from "react";
import "./App.css";

// Replace with your actual ALB DNS endpoint
const ALB_ENDPOINT = "http://YOUR-ALB-DNS";

function ProductCard({ p, onSelect }) {
  const placeholder = "https://via.placeholder.com/300x300.png?text=No+Image";
  return (
    <div className="card product-card" onClick={() => onSelect?.(p)}>
      <img
        className="product-image"
        src={p.imageUrl || placeholder}
        alt={p.itemName || "product"}
      />
      <div className="product-body">
        <h4 className="product-title">{p.itemName || "Untitled"}</h4>
        <p className="product-category">{p.category}</p>
        <p className="product-details">{p.details}</p>
        <div className="product-footer">
          <div className="price">
            {p.price !== undefined ? `$${p.price}` : "-"}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState("user"); // user | admin
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [singleProduct, setSingleProduct] = useState(null);
  const [form, setForm] = useState({
    productId: "",
    category: "",
    itemName: "",
    details: "",
    price: "",
    imageUrl: ""
  });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info"); // info | success | error
  const [loading, setLoading] = useState(false);

  const setStatus = (type, text) => {
    setMessageType(type);
    setMessage(text);
  };

  const clearStatus = () => {
    setMessage("");
  };

  // Helpers
  const parsePrice = (priceStr) => {
    const n = Number(priceStr);
    return Number.isNaN(n) ? priceStr : n;
  };

  // Fetch all products (user)
  const fetchAllProducts = async () => {
    clearStatus();
    setLoading(true);
    try {
      const res = await fetch(ALB_ENDPOINT, {
        headers: { "X-Role": "user" }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to fetch products");
      }
      setProducts(data.products || []);
      setStatus("success", `Fetched ${data.count ?? (data.products || []).length} products`);
    } catch (err) {
      console.error(err);
      setStatus("error", `Error fetching products: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch single product (user/admin, depending on mode)
  const fetchProduct = async () => {
    if (!productId) {
      setStatus("error", "Please provide a productId");
      return;
    }
    clearStatus();
    setLoading(true);
    try {
      const res = await fetch(`${ALB_ENDPOINT}?productId=${encodeURIComponent(productId)}`, {
        headers: { "X-Role": mode }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to fetch product");
      }
      setSingleProduct(data.product || null);
      setStatus("success", "Product fetched successfully");
    } catch (err) {
      console.error(err);
      setStatus("error", `Error fetching product: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Admin: Create product
  const createProduct = async () => {
    if (!form.productId) {
      setStatus("error", "productId is required to create a product");
      return;
    }
    clearStatus();
    setLoading(true);
    try {
      const payload = {
        ...form,
        price: parsePrice(form.price)
      };

      const res = await fetch(ALB_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Role": "admin"
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to create product");
      }
      setStatus("success", "Product created successfully");
      // Refresh list so user can see new item
      fetchAllProducts();
    } catch (err) {
      console.error(err);
      setStatus("error", `Error creating product: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Admin: Update product
  const updateProduct = async () => {
    if (!form.productId) {
      setStatus("error", "productId is required to update a product");
      return;
    }
    clearStatus();
    setLoading(true);
    try {
      const payload = {
        ...form,
        price: parsePrice(form.price)
      };

      const res = await fetch(
        `${ALB_ENDPOINT}?productId=${encodeURIComponent(form.productId)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Role": "admin"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to update product");
      }
      setStatus("success", "Product updated successfully");
      fetchAllProducts();
    } catch (err) {
      console.error(err);
      setStatus("error", `Error updating product: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Admin: Delete product
  const deleteProduct = async () => {
    if (!form.productId) {
      setStatus("error", "productId is required to delete a product");
      return;
    }
    clearStatus();
    setLoading(true);
    try {
      const res = await fetch(
        `${ALB_ENDPOINT}?productId=${encodeURIComponent(form.productId)}`,
        {
          method: "DELETE",
          headers: { "X-Role": "admin" }
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to delete product");
      }
      setStatus("success", "Product deleted successfully");
      setForm({
        productId: "",
        category: "",
        itemName: "",
        details: "",
        price: "",
        imageUrl: ""
      });
      fetchAllProducts();
    } catch (err) {
      console.error(err);
      setStatus("error", `Error deleting product: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Admin: Load an existing product into the form
  const loadProductIntoForm = async () => {
    if (!form.productId) {
      setStatus("error", "Enter a productId in the form first, then click 'Load for Edit'");
      return;
    }
    clearStatus();
    setLoading(true);
    try {
      const res = await fetch(
        `${ALB_ENDPOINT}?productId=${encodeURIComponent(form.productId)}`,
        {
          headers: { "X-Role": "admin" }
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to load product");
      }
      if (!data.product) {
        throw new Error("Product not found");
      }
      const p = data.product;
      setForm({
        productId: p.productId || form.productId,
        category: p.category || "",
        itemName: p.itemName || "",
        details: p.details || "",
        price: p.price ?? "",
        imageUrl: p.imageUrl || ""
      });
      setStatus("success", "Product loaded into form");
    } catch (err) {
      console.error(err);
      setStatus("error", `Error loading product: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // When clicking a card in any mode, prefill productId (and form in admin mode)
  const handleCardSelect = (p) => {
    setProductId(p.productId || "");
    if (mode === "admin") {
      setForm({
        productId: p.productId || "",
        category: p.category || "",
        itemName: p.itemName || "",
        details: p.details || "",
        price: p.price ?? "",
        imageUrl: p.imageUrl || ""
      });
    }
  };

  return (
    <div className="app">
      <header className="site-header">
        <div>
          <h1>Apparel Store</h1>
          <p className="tagline">
            Header-based routing demo — User vs Admin through ALB
          </p>
        </div>

        <div className="mode-select">
          <label className="mode-label">Mode</label>
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              clearStatus();
            }}
          >
            <option value="user">User (Read Only)</option>
            <option value="admin">Admin (CRUD)</option>
          </select>
        </div>
      </header>

      {message && (
        <div className={`status-banner status-${messageType}`}>
          {loading ? "⏳ " : ""}
          {message}
        </div>
      )}

      <main className="main">
        {mode === "user" && (
          <section className="panel">
            <div className="panel-actions">
              <button className="primary" onClick={fetchAllProducts} disabled={loading}>
                {loading ? "Loading..." : "Fetch All Products"}
              </button>
              <div className="inline-input">
                <input
                  placeholder="productId"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                />
                <button onClick={fetchProduct} disabled={loading}>
                  Fetch
                </button>
              </div>
            </div>

            <h3>Products</h3>
            <div className="products-grid">
              {products.length === 0 && (
                <div className="empty">
                  No products — click "Fetch All Products"
                </div>
              )}
              {products.map((p) => (
                <ProductCard
                  key={p.productId || p.id || p.itemName}
                  p={p}
                  onSelect={handleCardSelect}
                />
              ))}
            </div>

            {singleProduct && (
              <div className="single-product">
                <h3>Single Product</h3>
                <ProductCard p={singleProduct} />
              </div>
            )}
          </section>
        )}

        {mode === "admin" && (
          <section className="panel admin-panel">
            <div className="admin-top-row">
              <h3>Admin Panel</h3>
              <button onClick={fetchAllProducts} disabled={loading}>
                Refresh Product List
              </button>
            </div>

            <form
              onSubmit={(e) => e.preventDefault()}
              className="admin-form"
              autoComplete="off"
            >
              <div className="form-row">
                <label>Product ID</label>
                <input
                  value={form.productId}
                  onChange={(e) =>
                    setForm({ ...form, productId: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>Category</label>
                <input
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>Item Name</label>
                <input
                  value={form.itemName}
                  onChange={(e) =>
                    setForm({ ...form, itemName: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>Details</label>
                <input
                  value={form.details}
                  onChange={(e) =>
                    setForm({ ...form, details: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>Price</label>
                <input
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: e.target.value })
                  }
                />
              </div>
              <div className="form-row">
                <label>Image URL</label>
                <input
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={loadProductIntoForm}
                  disabled={loading}
                >
                  Load for Edit
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={createProduct}
                  disabled={loading}
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={updateProduct}
                  disabled={loading}
                >
                  Update
                </button>
                <button
                  type="button"
                  onClick={deleteProduct}
                  disabled={loading}
                >
                  Delete
                </button>
              </div>
            </form>

            <div className="response">
              <h4>Products (click to load into form)</h4>
              <div className="products-grid">
                {products.length === 0 && (
                  <div className="empty">
                    No products loaded — click "Refresh Product List"
                  </div>
                )}
                {products.map((p) => (
                  <ProductCard
                    key={p.productId || p.id || p.itemName}
                    p={p}
                    onSelect={handleCardSelect}
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
