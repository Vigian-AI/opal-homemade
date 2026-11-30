import { useEffect, useState } from "react";
import { adminApi, rupiah } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

const emptyProduct = {
  name: "",
  slug: "",
  category_id: "",
  description: "",
  is_featured: false,
  is_active: true,
  variants: [],
};

export default function Products() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([adminApi.products(), adminApi.categories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyProduct);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      slug: p.slug,
      category_id: p.category_id || "",
      description: p.description || "",
      is_featured: p.is_featured,
      is_active: p.is_active,
      variants: (p.variants || []).map((v) => ({
        id: v.id,
        variant_name: v.variant_name,
        price: v.price,
        is_active: v.is_active,
      })),
    });
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const addVariantRow = () =>
    setForm((f) => ({ ...f, variants: [...f.variants, { variant_name: "", price: "", is_active: true }] }));

  const setVariant = (idx, k, v) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((row, i) => (i === idx ? { ...row, [k]: v } : row)),
    }));

  const removeVariantRow = (idx) =>
    setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        category_id: form.category_id ? Number(form.category_id) : null,
        description: form.description || null,
        is_featured: form.is_featured,
        is_active: form.is_active,
      };
      let product;
      if (editing) {
        product = await adminApi.updateProduct(editing.id, payload);
        // sinkronkan varian secara paralel
        await Promise.all(
          form.variants.map((v) => {
            const vp = { variant_name: v.variant_name, price: Number(v.price), is_active: v.is_active };
            return v.id ? adminApi.updateVariant(v.id, vp) : adminApi.createVariant(editing.id, vp);
          })
        );
      } else {
        product = await adminApi.createProduct(payload);
        await Promise.all(
          form.variants.map((v) =>
            adminApi.createVariant(product.id, {
              variant_name: v.variant_name,
              price: Number(v.price),
            })
          )
        );
      }
      toast.success("Produk disimpan");
      setEditing(null);
      setForm(emptyProduct);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (p) => {
    if (!confirm(`Hapus produk "${p.name}"?`)) return;
    try {
      await adminApi.deleteProduct(p.id);
      toast.success("Produk dihapus");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-brand-dark">Produk & Kategori</h1>
        <button onClick={openCreate} className="btn-primary text-sm">
          + Produk Baru
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <span key={c.id} className="badge bg-brand-light text-brand">
            {c.name}
          </span>
        ))}
      </div>

      {products.length === 0 ? (
        <EmptyState title="Belum ada produk" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Varian</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-gray-100">
                  <td className="px-4 py-3">
                    <p className="font-medium">{p.name}</p>
                    {p.is_featured && <span className="badge bg-gold/20 text-brand-dark">Unggulan</span>}
                  </td>
                  <td className="px-4 py-3">{p.category_name || "-"}</td>
                  <td className="px-4 py-3">
                    {(p.variants || []).map((v) => (
                      <span key={v.id} className="mr-2 text-xs">
                        {v.variant_name} ({rupiah(v.price)})
                      </span>
                    ))}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${p.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}>
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => openEdit(p)} className="mr-3 text-brand hover:underline">
                      Edit
                    </button>
                    <button onClick={() => onDelete(p)} className="text-red-600 hover:underline">
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing !== null || form !== emptyProduct ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={save} className="max-h-[90vh] w-full max-w-lg overflow-y-auto card p-5">
            <h2 className="mb-3 font-semibold text-brand-dark">
              {editing ? "Edit Produk" : "Produk Baru"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Nama</label>
                <input className="input" value={form.name} onChange={set("name")} required />
              </div>
              <div>
                <label className="label">Slug</label>
                <input className="input" value={form.slug} onChange={set("slug")} required />
              </div>
              <div>
                <label className="label">Kategori</label>
                <select className="input" value={form.category_id} onChange={set("category_id")}>
                  <option value="">- Pilih -</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))} />
                  Unggulan
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
                  Aktif
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Deskripsi</label>
                <textarea className="input" rows={2} value={form.description} onChange={set("description")} />
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="label mb-0">Varian</p>
                <button type="button" onClick={addVariantRow} className="text-sm text-brand hover:underline">
                  + Tambah Varian
                </button>
              </div>
              <div className="space-y-2">
                {form.variants.map((v, idx) => (
                  <div key={v.id || idx} className="flex gap-2">
                    <input
                      className="input"
                      placeholder="Nama varian"
                      value={v.variant_name}
                      onChange={(e) => setVariant(idx, "variant_name", e.target.value)}
                    />
                    <input
                      className="input w-32"
                      type="number"
                      placeholder="Harga"
                      value={v.price}
                      onChange={(e) => setVariant(idx, "price", e.target.value)}
                    />
                    {v.id ? (
                      <span className="flex items-center text-xs text-gray-400">tersimpan</span>
                    ) : (
                      <button type="button" onClick={() => removeVariantRow(idx)} className="text-red-600">
                        x
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm(emptyProduct);
                }}
                className="btn-ghost"
              >
                Batal
              </button>
              <button className="btn-primary" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}