import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getProduct, addToCart } from "../api";

const ProductPage = ({ userToken }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [added, setAdded] = useState(false);
    const [cartLoading, setCartLoading] = useState(false);

    useEffect(() => {
        getProduct(id).then((res) => {
            setData(res);
            setLoading(false);
        });
    }, [id]);

    const handleAddToCart = async () => {
        if (!userToken || userToken === "guest") {
            alert("Please login to add to cart");
            return;
        }
        setCartLoading(true);
        await addToCart(userToken, id);
        setAdded(true);
        setCartLoading(false);
    };

    if (loading) return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <p className="text-gray-400">Loading product...</p>
        </div>
    );

    if (!data?.product) return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <p className="text-gray-400">Product not found</p>
        </div>
    );

    const { product, seller, strategies } = data;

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
                <h1 className="text-lg font-bold text-gray-800 truncate">
                    {product.name}
                </h1>
            </div>

            <div className="max-w-2xl mx-auto px-4 py-4">

                {/* Product Image Placeholder */}
                <div className="bg-gray-200 rounded-xl h-56 flex items-center justify-center mb-4">
                    <span className="text-5xl">👕</span>
                </div>

                {/* Product Info */}
                <div className="bg-white rounded-xl shadow p-4 mb-4">
                    <div className="flex justify-between items-start mb-2">
                        <div>
                            <h2 className="font-bold text-gray-800 text-xl">
                                {product.name}
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">
                                {product.category} · {product.subcategory}
                            </p>
                        </div>
                        <p className="text-2xl font-bold text-green-600">
                            ₹{product.price}
                        </p>
                    </div>

                    <p className="text-sm text-gray-600 mt-3">
                        {product.description}
                    </p>

                    <div className="flex gap-4 mt-3 text-sm text-gray-500">
                        {product.rating > 0 ? (
                            <span>⭐ {product.rating} ({product.rating_count} ratings)</span>
                        ) : (
                            <span>⭐ No ratings yet</span>
                        )}
                        <span>📦 {product.stock} in stock</span>
                    </div>
                </div>

                {/* Seller Info */}
                {seller && (
                    <div className="bg-white rounded-xl shadow p-4 mb-4">
                        <h3 className="font-semibold text-gray-700 mb-3">
                            🏪 Sold by
                        </h3>
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-medium text-gray-800">{seller.name}</p>
                                <p className="text-sm text-gray-500">{seller.location.area}</p>
                                <div className="flex gap-3 mt-2 text-xs text-gray-500">
                                    <span>📍 {seller.distance_km} km away</span>
                                    <span>🚚 {seller.delivery_days} day delivery</span>
                                    {seller.review_count > 0 ? (
                                        <span>⭐ {seller.avg_review} ({seller.review_count})</span>
                                    ) : (
                                        <span>⭐ New seller</span>
                                    )}
                                </div>
                            </div>
                            {seller.is_new && (
                                <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                                    NEW
                                </span>
                            )}
                        </div>
                    </div>
                )}

                {/* Active Strategies */}
                {strategies?.length > 0 && (
                    <div className="bg-white rounded-xl shadow p-4 mb-4">
                        <h3 className="font-semibold text-gray-700 mb-3">
                            🎯 Active Offers
                        </h3>
                        {strategies.map((strat) => (
                            <div
                                key={strat.strategy_id}
                                className="bg-green-50 border border-green-100 rounded-lg p-3 mb-2"
                            >
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-bold text-green-700">
                                        {strat.config.discount_pct}% OFF
                                    </span>
                                    {strat.config.max_distance_km && (
                                        <span className="text-xs bg-white border border-green-200 text-green-600 px-2 py-0.5 rounded-full">
                                            Within {strat.config.max_distance_km}km
                                        </span>
                                    )}
                                    {strat.config.target_customers !== "all" && (
                                        <span className="text-xs bg-white border border-green-200 text-green-600 px-2 py-0.5 rounded-full">
                                            {strat.config.target_customers}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-green-600 mt-1">
                                    {strat.config.reason}
                                </p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Add to Cart */}
                <button
                    onClick={handleAddToCart}
                    disabled={cartLoading || added}
                    className={`w-full py-3 rounded-xl font-medium text-sm transition ${added
                            ? "bg-green-500 text-white"
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        } disabled:opacity-50`}
                >
                    {added ? "✅ Added to Cart!" : cartLoading ? "Adding..." : "Add to Cart"}
                </button>

                {added && (
                    <button
                        onClick={() => navigate("/cart")}
                        className="w-full mt-2 border border-indigo-600 text-indigo-600 py-3 rounded-xl font-medium text-sm hover:bg-indigo-50 transition"
                    >
                        View Cart →
                    </button>
                )}
            </div>
        </div>
    );
};

export default ProductPage;