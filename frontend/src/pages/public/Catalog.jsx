import { useEffect, useState } from "react";
import { catalogApi } from "../../services/apiService";
import ProductCard from "../../components/product/ProductCard";
import { Spinner, EmptyState } from "../../components/common/Badges";
import BrandIcon from "../../components/common/BrandIcon";

export default function Catalog() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [active, setActive] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    catalogApi.categories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      catalogApi
        .products({ category: active || undefined, search: search || undefined })
        .then(setProducts)
        .catch(() => setProducts([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [active, search]);

  return (
    <div>
      <div className="mb-6 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2.5">
          <BrandIcon name="catalog" size={26} />
          <h1 className="font-serif text-2xl font-bold text-brand-dark md:text-3xl">
            Katalog Bolu &amp; Bolen
          </h1>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Pilih varian kue homemade favorit Anda untuk jadwal Pre-Order berikutnya.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:max-w-xs md:flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
            <BrandIcon name="search" size={18} />
          </span>
          <input
            className="input pl-10"
            placeholder="Cari kue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActive("")}
            className={`btn py-2 text-sm ${active === "" ? "btn-primary" : "btn-outline"}`}
          >
            Semua
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActive(c.name)}
              className={`btn py-2 text-sm ${active === c.name ? "btn-primary" : "btn-outline"}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : products.length === 0 ? (
        <EmptyState
          illustration="empty-catalog"
          title="Produk tidak ditemukan"
          desc="Coba kata kunci atau kategori lain."
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
