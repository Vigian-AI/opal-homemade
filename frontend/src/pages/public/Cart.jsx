import { Link } from "react-router-dom";
import { useCart } from "../../contexts/CartContext";
import { rupiah } from "../../services/apiService";
import { EmptyState } from "../../components/common/Badges";
import BrandIcon from "../../components/common/BrandIcon";

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, count } = useCart();

  if (count === 0) {
    return (
      <EmptyState
        illustration="empty-cart"
        title="Keranjang kosong"
        desc="Yuk pilih bolu atau bolen favorit Anda untuk jadwal Pre-Order berikutnya."
        action={
          <Link to="/katalog" className="btn-primary mt-2">
            <BrandIcon name="catalog" size={17} />
            <span>Lihat Katalog</span>
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <div className="flex items-center gap-2.5">
          <BrandIcon name="cart" size={26} />
          <h1 className="font-serif text-2xl font-bold text-brand-dark">Keranjang</h1>
        </div>
        {items.map((i) => (
          <div key={i.variant_id} className="card flex items-center gap-4 p-4">
            <img
              src={i.image_url || "/assets/brand/product-placeholder.svg"}
              alt={i.product_name}
              className="h-16 w-16 shrink-0 rounded-[4px] border border-stone-200 bg-brand-light object-cover"
            />
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{i.product_name}</p>
              <p className="text-sm text-gray-500">{i.variant_name}</p>
              <p className="text-sm font-medium text-brand">{rupiah(i.price)}</p>
            </div>
            <div className="flex items-center rounded-[4px] border border-stone-300">
              <button className="px-3 py-1" onClick={() => updateQuantity(i.variant_id, i.quantity - 1)}>
                -
              </button>
              <span className="w-8 text-center">{i.quantity}</span>
              <button className="px-3 py-1" onClick={() => updateQuantity(i.variant_id, i.quantity + 1)}>
                +
              </button>
            </div>
            <button
              onClick={() => removeItem(i.variant_id)}
              className="inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-sm text-red-600 transition hover:bg-red-50"
            >
              <BrandIcon name="trash" size={16} />
              <span>Hapus</span>
            </button>
          </div>
        ))}
      </div>

      <div className="h-fit card border-t-4 border-t-gold p-5">
        <p className="mb-3 font-serif text-base font-bold text-brand-dark">Ringkasan</p>
        <div className="flex justify-between text-sm">
          <span>Subtotal</span>
          <span className="font-medium">{rupiah(subtotal)}</span>
        </div>
        <div className="mt-4 flex justify-between border-t border-brand-muted pt-3 text-lg font-bold text-brand-dark">
          <span>Total</span>
          <span>{rupiah(subtotal)}</span>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Biaya pengiriman dihitung saat checkout. DP 50% dibayar lebih dulu.
        </p>
        <Link to="/checkout" className="btn-primary mt-4 w-full">
          Lanjut ke Checkout
        </Link>
      </div>
    </div>
  );
}
