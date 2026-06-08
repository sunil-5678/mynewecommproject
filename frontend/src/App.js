import { useState } from "react";
import UserPage from "./pages/UserPage";
import SellerPage from "./pages/SellerPage";

function App() {
  const [page, setPage] = useState("user");

  return (
    <div>
      {/* Tab Switch */}
      <div className="flex bg-white border-b sticky top-0 z-10">
        <button
          onClick={() => setPage("user")}
          className={`flex-1 py-3 text-sm font-medium transition ${
            page === "user"
              ? "text-indigo-600 border-b-2 border-indigo-600"
              : "text-gray-400"
          }`}
        >
          🛍️ Shop
        </button>
        <button
          onClick={() => setPage("seller")}
          className={`flex-1 py-3 text-sm font-medium transition ${
            page === "seller"
              ? "text-indigo-600 border-b-2 border-indigo-600"
              : "text-gray-400"
          }`}
        >
          🏪 Seller
        </button>
      </div>

      {page === "user"   && <UserPage />}
      {page === "seller" && <SellerPage />}
    </div>
  );
}

export default App;