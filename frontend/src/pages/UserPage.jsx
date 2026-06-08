import { useState } from "react";
import { searchProducts } from "../api";
import SellerCard from "../components/SellerCard";

const UserPage = () => {
  const [query, setQuery]       = useState("");
  const [results, setResults]   = useState([]);
  const [intent, setIntent]     = useState(null);
  const [loading, setLoading]   = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchProducts(query, 2.0, 0);
      setResults(data.results || []);
      setIntent(data.intent || null);
    } catch (err) {
      console.error("Search failed:", err);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <h1 className="text-xl font-bold text-indigo-600">🛍️ Marketplace</h1>
      </div>

      {/* Search Bar */}
      <div className="px-4 py-4 bg-white border-b">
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
            onClick={handleSearch}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
          >
            Search
          </button>
        </div>
      </div>

      {/* Intent Badge */}
      {intent && (
        <div className="px-4 py-2 max-w-2xl mx-auto">
          <div className="flex flex-wrap gap-2 mt-2">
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
            No results found. Try a different search.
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