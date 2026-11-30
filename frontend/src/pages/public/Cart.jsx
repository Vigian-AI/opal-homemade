import { Link } from "react-router-dom";
import { useCart } from "../../contexts/CartContext";
import { rupiah } from "../../services/apiService";
import { EmptyState } from "../../components/common/Badges";

export default function Cart() {
  const { items, updateQuantity, removeItem, subtotal, count } = useCart();

  if (count === 0) {
    return (
      <EmptyState
        title="Keranjang kosong"
        desc="Yuk pilih kue favorit Anda."
        action={
          <Link to="/katalog" className="btn-primary mt-2">
            Lihat Katalog
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <h1 className="font-serif text-2xl font-bold text-brand-dark">Keranjang</h1>
        {items.map((i) => (
          <div key={i.variant_id} className="card flex items-center gap-4 p-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-brand-light font-serif text-brand">
              Opal
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{i.product_name}</p>
              <p className="text-sm text-gray-500">{i.variant_name}</p>
              <p className="text-sm text-brand">{rupiah(i.price)}</p>
            </div>
            <div className="flex items-center rounded-lg border border-gray-300">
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
              className="text-sm text-red-600 hover:underline"
            >
              Hapus
            </button>
          </div>
        ))}
      </div>

      <div className="h-fit card p-5">
        <p className="mb-3 text-gray-600">Ringkasan</p>
        <div className="flex justify-between text-sm">
          <span>Subtotal</span>
          <span className="font-medium">{rupiah(subtotal)}</span>
        </div>
        <div className="mt-4 flex justify-between border-t border-gray-200 pt-3 text-lg font-bold text-brand-dark">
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