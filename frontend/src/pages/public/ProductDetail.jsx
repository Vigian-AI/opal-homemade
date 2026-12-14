import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { catalogApi, rupiah } from "../../services/apiService";
import { useCart } from "../../contexts/CartContext";
import { useToast } from "../../components/common/Toast";
import { Spinner } from "../../components/common/Badges";
import Reviews from "../../components/product/Reviews";
import BrandIcon from "../../components/common/BrandIcon";

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const toast = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [variantId, setVariantId] = useState(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setLoading(true);
    catalogApi
      .product(slug)
      .then((p) => {
        setProduct(p);
        const firstActive = p.variants?.find((v) => v.is_active);
        setVariantId(firstActive?.id ?? null);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Spinner />;
  if (!product) return <p className="text-gray-600">Produk tidak ditemukan.</p>;

  const variant = product.variants?.find((v) => v.id === variantId);

  const onAdd = () => {
    if (!variant) return;
    addItem(product, variant, qty);
    toast.success("Ditambahkan ke keranjang");
  };

  const onBuyNow = () => {
    if (!variant) return;
    addItem(product, variant, qty);
    navigate("/checkout");
  };

  return (
    <div className="space-y-8">
      <div className="grid gap-8 md:grid-cols-2">
      <div className="card flex aspect-square items-center justify-center overflow-hidden bg-brand-light">
        <img
          src={product.image_url || "/assets/brand/product-placeholder.svg"}
          alt={product.name}
          className="h-full w-full object-cover"
        />
      </div>

      <div>
        <Link to="/katalog" className="text-sm text-brand hover:underline">
          &larr; Kembali ke katalog
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-bold text-brand-dark">{product.name}</h1>
        <p className="text-sm text-gray-500">{product.category_name}</p>
        <p className="mt-4 text-gray-700">{product.description}</p>

        <div className="mt-6">
          <p className="label">Pilih ukuran / varian</p>
          <div className="flex flex-wrap gap-2">
            {product.variants
              ?.filter((v) => v.is_active)
              .map((v) => (
                <button
                  key={v.id}
                  onClick={() => setVariantId(v.id)}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    variantId === v.id
                      ? "border-brand bg-brand-light text-brand"
                      : "border-gray-300 text-gray-700"
                  }`}
                >
                  {v.variant_name}
                  <span className="ml-2 font-semibold">{rupiah(v.price)}</span>
                </button>
              ))}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <p className="label mb-0">Jumlah</p>
          <div className="flex items-center rounded-lg border border-gray-300">
            <button className="px-3 py-1" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              -
            </button>
            <span className="w-10 text-center">{qty}</span>
            <button className="px-3 py-1" onClick={() => setQty((q) => q + 1)}>
              +
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-lg bg-brand-light p-4">
          <p className="text-sm text-gray-600">Subtotal</p>
          <p className="text-xl font-bold text-brand-dark">
            {rupiah((variant?.price || 0) * qty)}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button onClick={onAdd} className="btn-outline flex-1" disabled={!variant}>
            <BrandIcon name="cart" size={18} />
            <span>Tambah ke Keranjang</span>
          </button>
          <button onClick={onBuyNow} className="btn-primary flex-1" disabled={!variant}>
            Beli Sekarang
          </button>
        </div>
      </div>
      </div>

      <Reviews productSlug={slug} />
    </div>
  );
}