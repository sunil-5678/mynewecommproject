const BASE = "https://mynewecommproject-production.up.railway.app";


export const searchProducts = async (
  query,
  distance_km  = 2.0,
  total_orders = 0,
  category     = null
) => {
  const res = await fetch(`${BASE}/search`, {
    method : "POST",
    headers: {"Content-Type": "application/json"},
    body   : JSON.stringify({
      query,
      distance_km,
      total_orders,
      category,
    })
  });
  return res.json();
};

// export const searchProducts = async (query, distance_km = 2.0, total_orders = 0) => {
//   const res = await fetch(`${BASE}/search`, {
//     method: "POST",
//     headers: {"Content-Type": "application/json"},
//     body: JSON.stringify({query, distance_km, total_orders})
//   });
//   return res.json();
// };

export const getSellers = async () => {
  const res = await fetch(`${BASE}/sellers`);
  return res.json();
};

export const getSellerStrategies = async (seller_id) => {
  const res = await fetch(`${BASE}/strategy/${seller_id}`);
  return res.json();
};

export const setStrategy = async (seller_id, strategy, token) => {
  const res = await fetch(`${BASE}/strategy`, {
    method : "POST",
    headers: {
      "Content-Type" : "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({seller_id, strategy})
  });
  return res.json();
};

export const deleteStrategy = async (strategy_id, token) => {
  const res = await fetch(`${BASE}/strategy/${strategy_id}`, {
    method : "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`
    }
  });
  return res.json();
};

export const reactivateStrategy = async (strategy_id) => {
  const res = await fetch(`${BASE}/strategy/${strategy_id}/reactivate`, {
    method: "PATCH"
  });
  return res.json();
};

export const trackClick = async (query, seller_id, position, action) => {
  await fetch(`${BASE}/track`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({query, seller_id, position, action})
  });
};

export const getCategories = async () => {
  const res = await fetch(`${BASE}/products/categories`);
  return res.json();
};

export const getProduct = async (product_id) => {
  const res = await fetch(`${BASE}/products/${product_id}`);
  return res.json();
};

export const sellerLogin = async (email, password) => {
  const res = await fetch(`${BASE}/auth/seller/login`, {
    method : "POST",
    headers: {"Content-Type": "application/json"},
    body   : JSON.stringify({email, password})
  });
  return res.json();
};

export const sellerRegister = async (data) => {
  const res = await fetch(`${BASE}/auth/seller/register`, {
    method : "POST",
    headers: {"Content-Type": "application/json"},
    body   : JSON.stringify(data)
  });
  return res.json();
};

export const addProduct = async (token, product) => {
  const res = await fetch(`${BASE}/products/add`, {
    method : "POST",
    headers: {
      "Content-Type" : "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(product)
  });
  return res.json();
};

export const userLogin = async (email, password) => {
  const res = await fetch(`${BASE}/auth/user/login`, {
    method : "POST",
    headers: {"Content-Type": "application/json"},
    body   : JSON.stringify({email, password})
  });
  return res.json();
};

export const userRegister = async (name, email, password) => {
  const res = await fetch(`${BASE}/auth/user/register`, {
    method : "POST",
    headers: {"Content-Type": "application/json"},
    body   : JSON.stringify({name, email, password})
  });
  return res.json();
};

// ── USER AUTH ──
export const getMe = async (token) => {
  const res = await fetch(`${BASE}/auth/me`, {
    headers: {"Authorization": `Bearer ${token}`}
  });
  return res.json();
};

// ── CART ──
export const getCart = async (token) => {
  const res = await fetch(`${BASE}/cart`, {
    headers: {"Authorization": `Bearer ${token}`}
  });
  return res.json();
};

export const addToCart = async (token, product_id, quantity = 1) => {
  const res = await fetch(`${BASE}/cart`, {
    method : "POST",
    headers: {
      "Content-Type" : "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({product_id, quantity})
  });
  return res.json();
};

export const removeFromCart = async (token, product_id) => {
  const res = await fetch(`${BASE}/cart/${product_id}`, {
    method : "DELETE",
    headers: {"Authorization": `Bearer ${token}`}
  });
  return res.json();
};

export const clearCart = async (token) => {
  const res = await fetch(`${BASE}/cart`, {
    method : "DELETE",
    headers: {"Authorization": `Bearer ${token}`}
  });
  return res.json();
};