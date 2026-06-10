import { useNavigate } from "react-router-dom";

const ProductCard = ({ product }) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/product/${product.id}`)}
      className="border rounded-lg p-3 bg-white hover:shadow-md transition cursor-pointer"
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="font-medium text-sm text-gray-800">{product.name}</p>
          <p className="text-xs text-gray-500 mt-1">{product.subcategory}</p>
        </div>
        <p className="font-bold text-green-600 text-sm">₹{product.price}</p>
      </div>
      <div className="flex items-center mt-2 gap-2">
        {product.rating > 0 ? (
          <span className="text-xs text-yellow-600">
            ⭐ {product.rating} ({product.rating_count})
          </span>
        ) : (
          <span className="text-xs text-gray-400">No ratings yet</span>
        )}
        <span className="text-xs text-gray-400">
          Stock: {product.stock}
        </span>
      </div>
    </div>
  );
};

export default ProductCard;