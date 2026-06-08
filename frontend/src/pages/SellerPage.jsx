import { useState, useEffect } from "react";
import { getSellers, getSellerStrategies, setStrategy, deleteStrategy } from "../api";

const SellerPage = () => {
  const [sellers, setSellers]         = useState([]);
  const [selectedSeller, setSelected] = useState("");
  const [strategies, setStrategies]   = useState([]);
  const [input, setInput]             = useState("");
  const [loading, setLoading]         = useState(false);
  const [message, setMessage]         = useState(null);

  useEffect(() => {
    getSellers().then((data) => setSellers(data.sellers || []));
  }, []);

  const loadStrategies = async (seller_id) => {
    setSelected(seller_id);
    const data = await getSellerStrategies(seller_id);
    setStrategies(data.strategies || []);
  };

  const handleSetStrategy = async () => {
    if (!selectedSeller || !input.trim()) return;
    setLoading(true);
    setMessage(null);
    const data = await setStrategy(selectedSeller, input);
    if (data.success) {
      setMessage({ type: "success", text: "Strategy saved successfully!" });
      setInput("");
      loadStrategies(selectedSeller);
    } else {
      setMessage({ type: data.saved ? "warning" : "error", text: data.message || data.reason });
    }
    setLoading(false);
  };

  const handleDelete = async (strategy_id) => {
    await deleteStrategy(strategy_id);
    loadStrategies(selectedSeller);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4">
        <h1 className="text-xl font-bold text-indigo-600">🏪 Seller Dashboard</h1>
      </div>

      <div className="px-4 py-4 max-w-2xl mx-auto">

        {/* Select Seller */}
        <div className="bg-white rounded-xl shadow p-4 mb-4">
          <h2 className="font-semibold text-gray-700 mb-3">Select Your Store</h2>
          <select
            value={selectedSeller}
            onChange={(e) => loadStrategies(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400"
          >
            <option value="">-- Select Seller --</option>
            {sellers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.location.area}
              </option>
            ))}
          </select>
        </div>

        {/* Set Strategy */}
        {selectedSeller && (
          <div className="bg-white rounded-xl shadow p-4 mb-4">
            <h2 className="font-semibold text-gray-700 mb-1">Set New Strategy</h2>
            <p className="text-xs text-gray-400 mb-3">
              Describe your strategy in plain English
            </p>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='e.g. "Give 20% off to new users within 5km"'
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-400 resize-none"
            />
            <button
              onClick={handleSetStrategy}
              disabled={loading}
              className="mt-2 w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-50"
            >
              {loading ? "Parsing strategy..." : "Save Strategy"}
            </button>

            {/* Message */}
            {message && (
              <div className={`mt-3 text-sm px-3 py-2 rounded-lg ${
                message.type === "success" ? "bg-green-50 text-green-700" :
                message.type === "warning" ? "bg-yellow-50 text-yellow-700" :
                "bg-red-50 text-red-700"
              }`}>
                {message.text}
              </div>
            )}
          </div>
        )}

        {/* Active Strategies */}
        {selectedSeller && (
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
              <div
                key={strat.strategy_id}
                className="border border-gray-100 rounded-lg p-3 mb-2"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 mb-1">
                      {strat.original_input}
                    </p>
                    {strat.supported ? (
                      <div className="flex flex-wrap gap-1 mt-1">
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
                        Unsupported — noted for future
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(strat.strategy_id)}
                    className="text-red-400 hover:text-red-600 text-xs ml-2"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SellerPage;