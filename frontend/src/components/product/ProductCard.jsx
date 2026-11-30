import { Link } from "react-router-dom";
import { rupiah } from "../../services/api";

export default function ProductCard({ product }) {
  const minPrice = product.variants?.length
    ? Math.min(...product.variants.map((v) => Number(v.price)))
    : 0;

  return (
    <Link
      to={`/produk/${product.slug}`}
      className="card group overflow-hidden transition hover:shadow-md"
    >
      <div className="flex aspect-square items-center justify-center bg-brand-light">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-serif text-4xl text-brand">Opal</span>
        )}
      </div>
      <div className="p-4">
        <div className="mb-1 flex items-center gap-2">
          <h3 className="font-semibold text-gray-900">{product.name}</h3>
          {product.is_featured && (
            <span className="badge bg-gold/20 text-brand-dark">Unggulan</span>
          )}
        </div>
        <p className="text-xs text-gray-500">{product.category_name}</p>
        <p className="mt-2 font-semibold text-brand">mulai {rupiah(minPrice)}</p>
      </div>
    </Link>
  );
}