import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getCart, removeFromCart, clearCart } from "../api";

const CartPage = ({ token }) => {
  const navigate          = useNavigate();
  const [cart, setCart]   = useState({ items: [], total: 0, count: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    setLoading(true);
    const data = await getCart(token);
    setCart(data);
    setLoading(false);
  };

  const handleRemove = async (product_id) => {
    await removeFromCart(token, product_id);
    loadCart();
  };

  const handleClear = async () => {
    await clearCart(token);
    loadCart();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3 sticky top-0 z-10">
        <button
          onClick={() => navigate(-1)}
          className="text-indigo-600 font-medium text-sm"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-gray-800">🛒 Your Cart</h1>
        {cart.count > 0 && (
          <button
            onClick={handleClear}
            className="ml-auto text-xs text-red-400 hover:text-red-600"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="max-w-2xl mx-auto px-4 py-4">
        {loading && (
          <p className="text-center text-gray-400 py-10">Loading cart...</p>
        )}

        {!loading && cart.count === 0 && (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">🛒</p>
            <p className="text-gray-400 mb-4">Your cart is empty</p>
            <button
              onClick={() => navigate("/")}
              className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium"
            >
              Start Shopping
            </button>
          </div>
        )}

        {!loading && cart.items?.map((item) => (
          <div key={item.product_id} className="bg-white rounded-xl shadow p-4 mb-3">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <p className="font-medium text-gray-800">{item.product?.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {item.seller_name} · {item.product?.category}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  Qty: {item.quantity}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-green-600">
                  ₹{item.product?.price * item.quantity}
                </p>
                <button
                  onClick={() => handleRemove(item.product_id)}
                  className="text-xs text-red-400 hover:text-red-600 mt-1"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}

        {!loading && cart.count > 0 && (
          <div className="bg-white rounded-xl shadow p-4 mt-2">
            <div className="flex justify-between items-center mb-3">
              <p className="text-gray-600 font-medium">Total</p>
              <p className="text-xl font-bold text-green-600">₹{cart.total}</p>
            </div>
            <button className="w-full bg-indigo-600 text-white py-3 rounded-xl font-medium text-sm hover:bg-indigo-700 transition">
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;