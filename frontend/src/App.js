import React, { useState } from "react";
import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import UserPage from "./pages/UserPage";
import SellerPage from "./pages/SellerPage";
import ProductPage from "./pages/ProductPage";

function Layout({ page, setPage, searchState, setSearchState }) {
  return (
    <div>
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

      <Routes>
        <Route path="/" element={
          page === "user"
            ? <UserPage searchState={searchState} setSearchState={setSearchState} />
            : <SellerPage />
        } />
        <Route path="/product/:id" element={<ProductPage />} />
      </Routes>
    </div>
  );
}

function App() {
  const [page, setPage] = useState("user");

  // Lifted search state — survives navigation
  const [searchState, setSearchState] = useState({
    query          : "",
    results        : [],
    intent         : null,
    searched       : false,
    activeCategory : null,
    activeSub      : null,
  });

  return (
    <BrowserRouter>
      <Layout
        page={page}
        setPage={setPage}
        searchState={searchState}
        setSearchState={setSearchState}
      />
    </BrowserRouter>
  );
}

export default App;