import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { searchProducts, getCategories } from "../api";
import SellerCard from "../components/SellerCard";

const CATEGORY_ICONS = {
  "casual shirts" : "👕",
  "formal shirts" : "👔",
  "kurtas"        : "🩱",
};

const UserPage = ({ searchState, setSearchState, userToken, userInfo, onLogout }) => {
  const navigate = useNavigate();
  const {
    query, results, intent,
    searched, activeCategory, activeSub
  } = searchState;

  const setQuery          = (v) => setSearchState(s => ({...s, query: v}));
  const setResults        = (v) => setSearchState(s => ({...s, results: v}));
  const setIntent         = (v) => setSearchState(s => ({...s, intent: v}));
  const setSearched       = (v) => setSearchState(s => ({...s, searched: v}));
  const setActive         = (v) => setSearchState(s => ({...s, activeCategory: v}));
  const setActiveSub      = (v) => setSearchState(s => ({...s, activeSub: v}));

  const [loading, setLoading]     = useState(false);
  const [categories, setCategories] = useState({});


  useEffect(() => {
    getCategories().then((data) => setCategories(data.categories || {}));
  }, []);

  const handleSearch = async (cat = activeCategory, sub = activeSub) => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const category = sub || cat || null;
      const data     = await searchProducts(query, 2.0, 0, category);
      setResults(data.results || []);
      setIntent(data.intent  || null);
    } catch (err) {
      console.error("Search failed:", err);
    }
    setLoading(false);
  };

  const handleCategoryClick = (cat) => {
    const newCat = activeCategory === cat ? null : cat;
    setActive(newCat);
    setActiveSub(null);
    if (searched) handleSearch(newCat, null);
  };

  const handleSubClick = (sub) => {
    const newSub = activeSub === sub ? null : sub;
    setActiveSub(newSub);
    if (searched) handleSearch(activeCategory, newSub);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  const subcategories = activeCategory
    ? categories[activeCategory] || []
    : [];

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
     {/* Header */}
<div className="bg-white shadow-sm px-4 py-4 flex justify-between items-center">
  <h1 className="text-xl font-bold text-indigo-600">🛍️ Marketplace</h1>
  <div className="flex items-center gap-3">
    {userInfo && (
      <span className="text-xs text-gray-500">
        Hi, {userInfo.name?.split(" ")[0]}!
      </span>
    )}
    <button
      onClick={() => navigate("/cart")}
      className="text-sm bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-full font-medium hover:bg-indigo-100"
    >
      🛒 Cart
    </button>
    <button
      onClick={onLogout}
      className="text-xs text-gray-400 hover:text-gray-600"
    >
      Logout
    </button>
  </div>
</div>

      {/* Search Bar */}
      <div className="px-4 py-3 bg-white border-b">
        <div className="flex gap-2 max-w-2xl mx-auto">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search for shirts, kurtas..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-indigo-400"
          />
          <button
            onClick={() => handleSearch()}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
          >
            Search
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="bg-white border-b px-4 py-2 overflow-x-auto">
        <div className="flex gap-2 max-w-2xl mx-auto">
          <button
            onClick={() => handleCategoryClick(null)}
            className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition ${
              !activeCategory
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All
          </button>
          {Object.keys(categories).map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryClick(cat)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition ${
                activeCategory === cat
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {CATEGORY_ICONS[cat] || "🏷️"} {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Subcategory Tabs */}
      {subcategories.length > 0 && (
        <div className="bg-white border-b px-4 py-2 overflow-x-auto">
          <div className="flex gap-2 max-w-2xl mx-auto">
            {subcategories.map((sub) => (
              <button
                key={sub}
                onClick={() => handleSubClick(sub)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition ${
                  activeSub === sub
                    ? "bg-indigo-400 text-white"
                    : "bg-gray-50 text-gray-500 hover:bg-gray-100"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Intent Badges */}
      {intent && (
        <div className="px-4 pt-3 max-w-2xl mx-auto">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
              Budget: {intent.budget}
            </span>
            <span className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
              Urgency: {intent.urgency}
            </span>
            <span className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
              Occasion: {intent.occasion}
            </span>
            {intent.brand_conscious && (
              <span className="text-xs bg-purple-50 text-purple-600 px-3 py-1 rounded-full">
                Brand Conscious
              </span>
            )}
            {intent.price_sensitive && (
              <span className="text-xs bg-green-50 text-green-600 px-3 py-1 rounded-full">
                Price Sensitive
              </span>
            )}
          </div>
        </div>
      )}

      {/* Results */}
      <div className="px-4 py-4 max-w-2xl mx-auto">
        {loading && (
          <div className="text-center py-10 text-gray-400">
            🔍 Finding best sellers for you...
          </div>
        )}

        {!loading && searched && results.length === 0 && (
          <div className="text-center py-10 text-gray-400">
            No results found. Try a different search or category.
          </div>
        )}

        {!loading && results.map((seller, index) => (
          <SellerCard
            key={seller.seller_id}
            seller={seller}
            position={index + 1}
            query={query}
          />
        ))}
      </div>
    </div>
  );
};

export default UserPage;