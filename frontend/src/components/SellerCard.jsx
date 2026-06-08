import Badge from "./Badge";
import ProductCard from "./ProductCard";
import { trackClick } from "../api";

const SellerCard = ({ seller, position, query }) => {
  const handleClick = () => {
    trackClick(query, seller.seller_id, position, "click");
  };

  return (
    <div
      onClick={handleClick}
      className="bg-white rounded-xl shadow p-4 mb-4 cursor-pointer hover:shadow-lg transition border border-gray-100"
    >
      {/* Seller Header */}
      <div className="flex justify-between items-start mb-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-gray-800 text-lg">
              {seller.seller_name}
            </h2>
            {seller.is_new && (
              <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">
                NEW
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500">{seller.area}</p>
        </div>
        <Badge badge={seller.badge} badge_type={seller.badge_type} />
      </div>

      {/* Seller Info */}
      <div className="flex gap-4 text-xs text-gray-500 mb-3">
        <span>📍 {seller.distance_km} km</span>
        <span>🚚 {seller.delivery_days} day delivery</span>
        {seller.review_count > 0 ? (
          <span>⭐ {seller.avg_review} ({seller.review_count})</span>
        ) : (
          <span>⭐ New seller</span>
        )}
        {seller.discount_pct > 0 && (
          <span className="text-green-600 font-medium">
            {seller.discount_pct}% OFF
          </span>
        )}
      </div>

      {/* Strategy Note */}
      {seller.strategy_note && (
        <p className="text-xs text-green-700 bg-green-50 px-3 py-1 rounded-full mb-3 inline-block">
          🎯 {seller.strategy_note}
        </p>
      )}

      {/* Score (debug — remove in production) */}
      <p className="text-xs text-gray-300 mb-2">
        Score: {seller.final_score} (base: {seller.base_score})
      </p>

      {/* Products */}
      <div className="grid grid-cols-1 gap-2 mt-2">
        {seller.products?.slice(0, 3).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
        {seller.products?.length > 3 && (
          <p className="text-xs text-blue-500 text-center mt-1">
            +{seller.products.length - 3} more products
          </p>
        )}
      </div>
    </div>
  );
};

export default SellerCard;