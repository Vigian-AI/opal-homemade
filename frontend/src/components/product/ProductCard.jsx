import { Link } from "react-router-dom";
import { rupiah } from "../../services/api";

export default function ProductCard({ product }) {
  const minPrice = product.variants?.length
    ? Math.min(...product.variants.map((v) => Number(v.price)))
    : 0;

  return (
    <Link
      to={`/produk/${product.slug}`}
      className="card group overflow-hidden transition duration-200 hover:border-gold/80 hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-brand-light">
        <img
          src={product.image_url || "/assets/brand/product-placeholder.svg"}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {product.is_featured && (
          <span className="badge absolute left-2.5 top-2.5 border border-gold/50 bg-gold-light/95 text-brand-dark shadow-sm">
            Unggulan
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand/75">
          {product.category_name}
        </p>
        <h3 className="mt-0.5 line-clamp-1 font-serif text-base font-bold text-ink group-hover:text-brand-dark">
          {product.name}
        </h3>
        <p className="mt-2 font-semibold text-brand">mulai {rupiah(minPrice)}</p>
      </div>
    </Link>
  );
}
