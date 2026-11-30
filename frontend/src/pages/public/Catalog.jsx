import { useEffect, useState } from "react";
import { catalogApi } from "../../services/apiService";
import ProductCard from "../../components/product/ProductCard";
import { Spinner, EmptyState } from "../../components/common/Badges";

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
      <h1 className="mb-4 font-serif text-2xl font-bold text-brand-dark">Katalog</h1>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <input
          className="input md:max-w-xs"
          placeholder="Cari kue..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActive("")}
            className={`btn text-sm ${active === "" ? "btn-primary" : "btn-outline"}`}
          >
            Semua
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActive(c.name)}
              className={`btn text-sm ${active === c.name ? "btn-primary" : "btn-outline"}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : products.length === 0 ? (
        <EmptyState title="Produk tidak ditemukan" desc="Coba kata kunci atau kategori lain." />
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