import { useState, useEffect } from "react";
import {
  sellerLogin, sellerRegister,
  getSellerStrategies, setStrategy,
  deleteStrategy, addProduct,
  getProduct
} from "../api";

const CATEGORIES = {
  "casual shirts" : ["half sleeve", "full sleeve"],
  "formal shirts" : ["half sleeve", "full sleeve"],
  "kurtas"        : ["full sleeve"],
};

const SellerPage = () => {
  const [token, setToken]         = useState(localStorage.getItem("seller_token") || "");
  const [seller, setSeller]       = useState(JSON.parse(localStorage.getItem("seller_info") || "null"));
  const [tab, setTab]             = useState("strategies");
  const [authMode, setAuthMode]   = useState("login");

  // Auth form
  const [email, setEmail]         = useState("");
  const [password, setPassword]   = useState("");
  const [name, setName]           = useState("");
  const [shopName, setShopName]   = useState("");
  const [area, setArea]           = useState("");
  const [phone, setPhone]         = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Strategies
  const [strategies, setStrategies]   = useState([]);
  const [stratInput, setStratInput]   = useState("");
  const [stratLoading, setStratLoading] = useState(false);
  const [stratMessage, setStratMessage] = useState(null);

  // Products
  const [products, setProducts]     = useState([]);
  const [showAddProduct, setShowAdd] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "", category: "casual shirts",
    subcategory: "half sleeve",
    price: "", stock: "", description: ""
  });
  const [productLoading, setProductLoading] = useState(false);
  const [productMessage, setProductMessage] = useState(null);

  useEffect(() => {
    if (token && seller) {
      loadStrategies();
      loadProducts();
    }
  }, [token]);

  const loadStrategies = async () => {
    const data = await getSellerStrategies(seller.id);
    setStrategies(data.strategies || []);
  };

  const loadProducts = async () => {
    const res = await fetch(`http://127.0.0.1:8000/products/seller/${seller.id}`);
    const data = await res.json();
    setProducts(data.products || []);
  };

  const handleLogin = async () => {
    setAuthLoading(true);
    setAuthError("");
    const data = await sellerLogin(email, password);
    if (data.success) {
      setToken(data.token);
      setSeller(data.seller);
      localStorage.setItem("seller_token", data.token);
      localStorage.setItem("seller_info", JSON.stringify(data.seller));
    } else {
      setAuthError(data.detail || "Login failed");
    }
    setAuthLoading(false);
  };

  const handleRegister = async () => {
    setAuthLoading(true);
    setAuthError("");
    const data = await sellerRegister({
      email, password, name,
      shop_name: shopName,
      area, phone
    });
    if (data.success) {
      setToken(data.token);
      setSeller(data.seller);
      localStorage.setItem("seller_token", data.token);
      localStorage.setItem("seller_info", JSON.stringify(data.seller));
    } else {
      setAuthError(data.detail || "Registration failed");
    }
    setAuthLoading(false);
  };

  const handleLogout = () => {
    setToken("");
    setSeller(null);
    localStorage.removeItem("seller_token");
    localStorage.removeItem("seller_info");
  };

  const handleSetStrategy = async () => {
    if (!stratInput.trim()) return;
    setStratLoading(true);
    setStratMessage(null);
    const data = await setStrategy(seller.id, stratInput, token);
    if (data.success) {
      setStratMessage({ type: "success", text: "Strategy saved!" });
      setStratInput("");
      loadStrategies();
    } else {
      setStratMessage({ type: data.saved ? "warning" : "error", text: data.message || data.reason });
    }
    setStratLoading(false);
  };

  const handleDeleteStrategy = async (strategy_id) => {
    await deleteStrategy(strategy_id, token);
    loadStrategies();
  };

  const handleAddProduct = async () => {
    if (!productForm.name || !productForm.price || !productForm.stock) return;
    setProductLoading(true);
    setProductMessage(null);
    const data = await addProduct(token, {
      ...productForm,
      price: parseFloat(productForm.price),
      stock: parseInt(productForm.stock),
    });
    if (data.success) {
      setProductMessage({ type: "success", text: "Product added!" });
      setProductForm({
        name: "", category: "casual shirts",
        subcategory: "half sleeve",
        price: "", stock: "", description: ""
      });
      setShowAdd(false);
      loadProducts();
    } else {
      setProductMessage({ type: "error", text: data.detail || "Failed to add product" });
    }
    setProductLoading(false);
  };

  // ─── NOT LOGGED IN ───
  if (!token || !seller) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-xl shadow p-6 w-full max-w-sm">
          <h2 className="text-xl font-bold text-indigo-600 mb-1">
            🏪 Seller Portal
          </h2>
          <p className="text-sm text-gray-400 mb-4">
            {authMode === "login" ? "Login to your store" : "Register your store"}
          </p>

          {authMode === "register" && (
            <>
              <input
                type="text" placeholder="Your name"
                value={name} onChange={e => setName(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
              />
              <input
                type="text" placeholder="Shop name"
                value={shopName} onChange={e => setShopName(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
              />
              <input
                type="text" placeholder="Area (e.g. Andheri West)"
                value={area} onChange={e => setArea(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
              />
              <input
                type="text" placeholder="Phone"
                value={phone} onChange={e => setPhone(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
              />
            </>
          )}

          <input
            type="email" placeholder="Email"
            value={email} onChange={e => setEmail(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
          />
          <input
            type="password" placeholder="Password"
            value={password} onChange={e => setPassword(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:border-indigo-400"
          />

          {authError && (
            <p className="text-xs text-red-500 mb-2">{authError}</p>
          )}

          <button
            onClick={authMode === "login" ? handleLogin : handleRegister}
            disabled={authLoading}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50"
          >
            {authLoading ? "Please wait..." : authMode === "login" ? "Login" : "Register"}
          </button>

          <p className="text-center text-xs text-gray-400 mt-3">
            {authMode === "login" ? "New seller? " : "Already registered? "}
            <button
              onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
              className="text-indigo-500 font-medium"
            >
              {authMode === "login" ? "Register here" : "Login here"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  // ─── LOGGED IN DASHBOARD ───
  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-lg font-bold text-indigo-600">🏪 {seller.name}</h1>
          <p className="text-xs text-gray-400">{seller.location?.area}</p>
        </div>
        <button
          onClick={handleLogout}
          className="text-xs text-red-400 hover:text-red-600"
        >
          Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-white border-b px-4">
        <button
          onClick={() => setTab("strategies")}
          className={`flex-1 py-3 text-xs font-medium transition ${
            tab === "strategies"
              ? "text-indigo-600 border-b-2 border-indigo-600"
              : "text-gray-400"
          }`}
        >
          🎯 Strategies
        </button>
        <button
          onClick={() => setTab("products")}
          className={`flex-1 py-3 text-xs font-medium transition ${
            tab === "products"
              ? "text-indigo-600 border-b-2 border-indigo-600"
              : "text-gray-400"
          }`}
        >
          📦 Products
        </button>
      </div>

      <div className="px-4 py-4 max-w-2xl mx-auto">

        {/* ── STRATEGIES TAB ── */}
        {tab === "strategies" && (
          <>
            <div className="bg-white rounded-xl shadow p-4 mb-4">
              <h2 className="font-semibold text-gray-700 mb-1">Set New Strategy</h2>
              <p className="text-xs text-gray-400 mb-3">
                Describe in plain English
              </p>
              <textarea
                value={stratInput}
                onChange={e => setStratInput(e.target.value)}
                placeholder='"Give 20% off to new users within 5km"'
                rows={3}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400 resize-none"
              />
              <button
                onClick={handleSetStrategy}
                disabled={stratLoading}
                className="mt-2 w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50"
              >
                {stratLoading ? "Parsing..." : "Save Strategy"}
              </button>
              {stratMessage && (
                <div className={`mt-2 text-xs px-3 py-2 rounded-lg ${
                  stratMessage.type === "success" ? "bg-green-50 text-green-700" :
                  stratMessage.type === "warning" ? "bg-yellow-50 text-yellow-700" :
                  "bg-red-50 text-red-700"
                }`}>
                  {stratMessage.text}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow p-4">
              <h2 className="font-semibold text-gray-700 mb-3">
                Active Strategies ({strategies.length})
              </h2>
              {strategies.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">
                  No active strategies yet
                </p>
              )}
              {strategies.map((strat) => (
                <div key={strat.strategy_id} className="border rounded-lg p-3 mb-2">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 mb-1">{strat.original_input}</p>
                      {strat.supported ? (
                        <div className="flex flex-wrap gap-1">
                          <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">
                            {strat.config.discount_pct}% OFF
                          </span>
                          {strat.config.max_distance_km && (
                            <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                              Within {strat.config.max_distance_km}km
                            </span>
                          )}
                          {strat.config.target_customers !== "all" && (
                            <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                              {strat.config.target_customers}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full">
                          Noted for future
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteStrategy(strat.strategy_id)}
                      className="text-red-400 hover:text-red-600 text-xs ml-2"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── PRODUCTS TAB ── */}
        {tab === "products" && (
          <>
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-semibold text-gray-700">
                Your Products ({products.length})
              </h2>
              <button
                onClick={() => setShowAdd(!showAddProduct)}
                className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-indigo-700"
              >
                + Add Product
              </button>
            </div>

            {/* Add Product Form */}
            {showAddProduct && (
              <div className="bg-white rounded-xl shadow p-4 mb-4">
                <h3 className="font-semibold text-gray-700 mb-3">New Product</h3>

                <input
                  type="text" placeholder="Product name"
                  value={productForm.name}
                  onChange={e => setProductForm({...productForm, name: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400"
                />

                <div className="flex gap-2 mb-2">
                  <select
                    value={productForm.category}
                    onChange={e => setProductForm({
                      ...productForm,
                      category: e.target.value,
                      subcategory: CATEGORIES[e.target.value][0]
                    })}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
                  >
                    {Object.keys(CATEGORIES).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>

                  <select
                    value={productForm.subcategory}
                    onChange={e => setProductForm({...productForm, subcategory: e.target.value})}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
                  >
                    {(CATEGORIES[productForm.category] || []).map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2 mb-2">
                  <input
                    type="number" placeholder="Price (₹)"
                    value={productForm.price}
                    onChange={e => setProductForm({...productForm, price: e.target.value})}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
                  />
                  <input
                    type="number" placeholder="Stock"
                    value={productForm.stock}
                    onChange={e => setProductForm({...productForm, stock: e.target.value})}
                    className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indign-400"
                  />
                </div>

                <textarea
                  placeholder="Product description"
                  value={productForm.description}
                  onChange={e => setProductForm({...productForm, description: e.target.value})}
                  rows={2}
                  className="w-full border rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-indigo-400 resize-none"
                />

                {productMessage && (
                  <div className={`text-xs px-3 py-2 rounded-lg mb-2 ${
                    productMessage.type === "success"
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-700"
                  }`}>
                    {productMessage.text}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={handleAddProduct}
                    disabled={productLoading}
                    className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {productLoading ? "Adding..." : "Add Product"}
                  </button>
                  <button
                    onClick={() => setShowAdd(false)}
                    className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-lg text-sm font-medium hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Products List */}
            {products.length === 0 && !showAddProduct && (
              <div className="text-center py-10 text-gray-400">
                No products yet. Add your first product!
              </div>
            )}

            {products.map((p) => (
              <div key={p.id} className="bg-white rounded-xl shadow p-3 mb-2">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-sm text-gray-800">{p.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {p.category} · {p.subcategory}
                    </p>
                  </div>
                  <p className="font-bold text-green-600">₹{p.price}</p>
                </div>
                <div className="flex gap-3 mt-2 text-xs text-gray-400">
                  <span>Stock: {p.stock}</span>
                  {p.rating > 0 && <span>⭐ {p.rating}</span>}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default SellerPage;