import React, { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import UserPage from "./pages/UserPage";
import SellerPage from "./pages/SellerPage";
import ProductPage from "./pages/ProductPage";
import UserAuthPage from "./pages/UserAuthPage";
import CartPage from "./pages/CartPage";

function Layout({ page, setPage, searchState, setSearchState, userToken, userInfo, onLogin, onLogout }) {

  const cartCount = 0; // will update later with real count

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

      <Routes>
        <Route path="/" element={
          page === "user"
            ? (userToken
                ? <UserPage
                    searchState={searchState}
                    setSearchState={setSearchState}
                    userToken={userToken}
                    userInfo={userInfo}
                    onLogout={onLogout}
                  />
                : <UserAuthPage onLogin={onLogin} />
              )
            : <SellerPage />
        } />
        <Route path="/product/:id" element={
          <ProductPage userToken={userToken} />
        } />
        <Route path="/cart" element={
          <CartPage token={userToken} />
        } />
      </Routes>
    </div>
  );
}

function App() {
  const [page, setPage] = useState("user");

  const [userToken, setUserToken] = useState(
    localStorage.getItem("user_token") || ""
  );
  const [userInfo, setUserInfo] = useState(
    JSON.parse(localStorage.getItem("user_info") || "null")
  );

  const [searchState, setSearchState] = useState({
    query         : "",
    results       : [],
    intent        : null,
    searched      : false,
    activeCategory: null,
    activeSub     : null,
  });

  const handleLogin = (token, user) => {
    if (token) {
      setUserToken(token);
      setUserInfo(user);
      localStorage.setItem("user_token", token);
      localStorage.setItem("user_info", JSON.stringify(user));
    } else {
      // guest mode
      setUserToken("guest");
      setUserInfo({ name: "Guest", role: "guest" });
    }
  };

  const handleLogout = () => {
    setUserToken("");
    setUserInfo(null);
    localStorage.removeItem("user_token");
    localStorage.removeItem("user_info");
  };

  return (
    <BrowserRouter>
      <Layout
        page={page}
        setPage={setPage}
        searchState={searchState}
        setSearchState={setSearchState}
        userToken={userToken}
        userInfo={userInfo}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />
    </BrowserRouter>
  );
}

export default App;