import { useEffect, useState } from "react";
import { adminApi, rupiah } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

const PLACEHOLDER_IMG = "/assets/brand/product-placeholder.svg";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyProduct = {
  name: "",
  slug: "",
  category_id: "",
  description: "",
  image_url: "",
  is_featured: false,
  is_active: true,
  variants: [],
};

export default function Products() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([adminApi.products(), adminApi.categories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch((err) => toast.error(err.message || "Gagal memuat produk & kategori"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const resetImageState = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(false);
  };

  const closeModal = () => {
    resetImageState();
    setModalOpen(false);
    setEditing(null);
    setForm(emptyProduct);
  };

  const openCreate = () => {
    resetImageState();
    setEditing(null);
    setForm(emptyProduct);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    resetImageState();
    setEditing(p);
    setForm({
      name: p.name,
      slug: p.slug,
      category_id: p.category_id || "",
      description: p.description || "",
      image_url: p.image_url || "",
      is_featured: p.is_featured,
      is_active: p.is_active,
      variants: (p.variants || []).map((v) => ({
        id: v.id,
        variant_name: v.variant_name,
        price: v.price,
        is_active: v.is_active,
      })),
    });
    setModalOpen(true);
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSelectImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("File harus berupa JPG, PNG, atau WebP");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Ukuran gambar maksimal 5MB");
      e.target.value = "";
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  };

  const onRemoveImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
    setRemoveImage(true);
  };

  const addVariantRow = () =>
    setForm((f) => ({
      ...f,
      variants: [...f.variants, { variant_name: "", price: "", is_active: true }],
    }));

  const setVariant = (idx, k, v) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((row, i) => (i === idx ? { ...row, [k]: v } : row)),
    }));

  const removeVariantRow = (idx) =>
    setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }));

  const deleteSavedVariant = async (v) => {
    if (!confirm(`Hapus varian "${v.variant_name}"?`)) return;
    try {
      await adminApi.deleteVariant(v.id);
      setForm((f) => ({ ...f, variants: f.variants.filter((row) => row.id !== v.id) }));
      toast.success("Varian dihapus");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    setSavingCat(true);
    try {
      await adminApi.createCategory({ name });
      setNewCategory("");
      toast.success("Kategori ditambahkan");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingCat(false);
    }
  };

  const removeCategory = async (c) => {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;
    try {
      await adminApi.deleteCategory(c.id);
      toast.success("Kategori dihapus");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", form.name);
      formData.append("slug", form.slug);
      formData.append("category_id", form.category_id ? String(form.category_id) : "");
      formData.append("description", form.description || "");
      formData.append("is_featured", String(Boolean(form.is_featured)));
      formData.append("is_active", String(Boolean(form.is_active)));
      if (imageFile) {
        formData.append("image", imageFile);
      } else if (removeImage) {
        formData.append("remove_image", "true");
      }

      const validVariants = form.variants.filter(
        (v) => String(v.variant_name || "").trim() !== "" && String(v.price ?? "") !== ""
      );

      let product;
      if (editing) {
        product = await adminApi.updateProduct(editing.id, formData);
        await Promise.all(
          validVariants.map((v) => {
            const vp = {
              variant_name: v.variant_name.trim(),
              price: Number(v.price),
              is_active: v.is_active,
            };
            return v.id
              ? adminApi.updateVariant(v.id, vp)
              : adminApi.createVariant(editing.id, vp);
          })
        );
      } else {
        product = await adminApi.createProduct(formData);
        await Promise.all(
          validVariants.map((v) =>
            adminApi.createVariant(product.id, {
              variant_name: v.variant_name.trim(),
              price: Number(v.price),
            })
          )
        );
      }
      toast.success("Produk disimpan");
      closeModal();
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

  const activePreview = imagePreview || (!removeImage && form.image_url) || null;

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-brand-dark">Produk & Kategori</h1>
        <button onClick={openCreate} className="btn-primary text-sm">
          + Produk Baru
        </button>
      </div>

      <div className="card space-y-3 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-brand-dark">Kategori Produk</p>
          <form onSubmit={addCategory} className="flex gap-2">
            <input
              className="input py-1.5 text-xs sm:w-52"
              placeholder="Nama kategori baru..."
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            />
            <button className="btn-outline py-1.5 text-xs" disabled={savingCat}>
              {savingCat ? "..." : "+ Kategori"}
            </button>
          </form>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.length === 0 ? (
            <span className="text-xs text-gray-500">Belum ada kategori.</span>
          ) : (
            categories.map((c) => (
              <span key={c.id} className="badge gap-1.5 bg-brand-light py-1 text-brand">
                <span>{c.name}</span>
                <button
                  type="button"
                  onClick={() => removeCategory(c)}
                  className="ml-0.5 text-brand-dark/60 hover:text-red-600"
                  title="Hapus kategori"
                >
                  &times;
                </button>
              </span>
            ))
          )}
        </div>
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
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image_url || PLACEHOLDER_IMG}
                        alt={p.name}
                        className="h-11 w-11 shrink-0 rounded-lg border border-gray-200 object-cover"
                      />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        {p.is_featured && (
                          <span className="badge bg-gold/20 text-brand-dark">Unggulan</span>
                        )}
                      </div>
                    </div>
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
                    <span
                      className={`badge ${
                        p.is_active
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => openEdit(p)}
                      className="mr-3 text-brand hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => onDelete(p)}
                      className="text-red-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={save}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto card p-5"
          >
            <h2 className="mb-3 font-semibold text-brand-dark">
              {editing ? "Edit Produk" : "Produk Baru"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Gambar Produk</label>
                <div className="flex items-center gap-4">
                  <img
                    src={activePreview || PLACEHOLDER_IMG}
                    alt="Preview produk"
                    className="h-20 w-20 shrink-0 rounded-lg border border-gray-200 object-cover"
                  />
                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={onSelectImage}
                      className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-light file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brand hover:file:bg-brand/20"
                    />
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>JPG, PNG, WebP maks. 5MB (Supabase Storage)</span>
                      {activePreview ? (
                        <button
                          type="button"
                          onClick={onRemoveImage}
                          className="text-red-600 hover:underline"
                        >
                          Hapus gambar
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="label">Nama</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={set("name")}
                  required
                />
              </div>
              <div>
                <label className="label">Slug</label>
                <input
                  className="input"
                  value={form.slug}
                  onChange={set("slug")}
                  required
                />
              </div>
              <div>
                <label className="label">Kategori</label>
                <select
                  className="input"
                  value={form.category_id}
                  onChange={set("category_id")}
                >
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
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, is_featured: e.target.checked }))
                    }
                  />
                  Unggulan
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, is_active: e.target.checked }))
                    }
                  />
                  Aktif
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Deskripsi</label>
                <textarea
                  className="input"
                  rows={2}
                  value={form.description}
                  onChange={set("description")}
                />
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="label mb-0">Varian</p>
                <button
                  type="button"
                  onClick={addVariantRow}
                  className="text-sm text-brand hover:underline"
                >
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
                      <button
                        type="button"
                        onClick={() => deleteSavedVariant(v)}
                        className="px-2 text-xs text-red-600 hover:underline"
                        title="Hapus varian"
                      >
                        Hapus
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => removeVariantRow(idx)}
                        className="px-2 text-red-600"
                      >
                        &times;
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={closeModal} className="btn-ghost">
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
