import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { customerAuthApi } from "../../services/apiService";
import { useToast } from "../../components/common/Toast";
import BrandIcon from "../../components/common/BrandIcon";

export default function AccountSettings() {
  const { customer, updateCustomerProfile, customerLogout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: customer?.name || "",
    email: customer?.email || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (customer) {
      setProfile({
        name: customer.name || "",
        email: customer.email || "",
      });
    }
  }, [customer]);

  const onSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      toast.error("Nama lengkap wajib diisi");
      return;
    }
    setSavingProfile(true);
    try {
      await updateCustomerProfile({
        name: profile.name.trim(),
        email: profile.email.trim() || undefined,
      });
      toast.success("Profil akun diperbarui");
    } catch (err) {
      toast.error(err.message || "Gagal memperbarui profil");
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) {
      toast.error("Password baru minimal 6 karakter");
      return;
    }
    if (pw.newPassword !== pw.confirmPassword) {
      toast.error("Konfirmasi password baru tidak cocok");
      return;
    }
    setSavingPw(true);
    try {
      await customerAuthApi.changePassword(pw.currentPassword, pw.newPassword);
      toast.success("Password berhasil diubah");
      setPw({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err.message || "Gagal mengubah password");
    } finally {
      setSavingPw(false);
    }
  };

  const onLogout = () => {
    customerLogout();
    toast.success("Anda telah keluar");
    navigate("/", { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2.5">
          <BrandIcon name="settings" size={26} />
          <h1 className="font-serif text-2xl font-bold text-brand-dark md:text-3xl">
            Pengaturan Akun
          </h1>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Kelola informasi profil dan keamanan akun Homemade Opal Anda.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={onSaveProfile}
          className="card space-y-4 border-t-4 border-t-gold p-6"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] border border-stone-200 bg-surface">
              <BrandIcon name="customers" size={22} />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-brand-dark">
                Profil Pelanggan
              </h2>
              <p className="text-xs text-gray-500">
                Data ini digunakan otomatis saat checkout Pre-Order.
              </p>
            </div>
          </div>

          <div>
            <label className="label">Nama Lengkap</label>
            <input
              className="input"
              value={profile.name}
              onChange={(e) =>
                setProfile((p) => ({ ...p, name: e.target.value }))
              }
              required
            />
          </div>

          <div>
            <label className="label inline-flex items-center gap-1.5">
              <BrandIcon name="whatsapp" size={16} />
              <span>Nomor WhatsApp</span>
            </label>
            <input
              className="input bg-surface text-gray-500"
              value={customer?.whatsapp || ""}
              readOnly
            />
            <p className="mt-1 text-xs text-gray-500">
              Nomor WhatsApp terdaftar sebagai identitas utama akun.
            </p>
          </div>

          <div>
            <label className="label">Email (opsional)</label>
            <input
              className="input"
              type="email"
              value={profile.email}
              onChange={(e) =>
                setProfile((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="email@domain.com"
            />
          </div>

          <button className="btn-primary w-full sm:w-auto" disabled={savingProfile}>
            {savingProfile ? "Menyimpan..." : "Simpan Profil"}
          </button>
        </form>

        <form onSubmit={onChangePassword} className="card space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[3px] border border-stone-200 bg-surface">
              <BrandIcon name="payment-shield" size={22} />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold text-brand-dark">
                Ubah Password
              </h2>
              <p className="text-xs text-gray-500">
                Gunakan minimal 6 karakter untuk menjaga keamanan akun.
              </p>
            </div>
          </div>

          <div>
            <label className="label">Password Saat Ini</label>
            <div className="relative">
              <input
                className="input pr-10"
                type={showCurrent ? "text" : "password"}
                value={pw.currentPassword}
                onChange={(e) =>
                  setPw((p) => ({ ...p, currentPassword: e.target.value }))
                }
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand"
              >
                {showCurrent ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="label">Password Baru</label>
            <div className="relative">
              <input
                className="input pr-10"
                type={showNew ? "text" : "password"}
                value={pw.newPassword}
                onChange={(e) =>
                  setPw((p) => ({ ...p, newPassword: e.target.value }))
                }
                required
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand"
              >
                {showNew ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="label">Konfirmasi Password Baru</label>
            <input
              className="input"
              type={showNew ? "text" : "password"}
              value={pw.confirmPassword}
              onChange={(e) =>
                setPw((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              required
              minLength={6}
            />
          </div>

          <button className="btn-outline w-full sm:w-auto" disabled={savingPw}>
            {savingPw ? "Memproses..." : "Perbarui Password"}
          </button>
        </form>
      </div>

      <div className="card flex flex-col items-start justify-between gap-3 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="font-semibold text-brand-dark">Sesi Login</p>
          <p className="text-sm text-gray-600">
            Masuk sebagai <strong>{customer?.name}</strong> ({customer?.whatsapp})
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="btn border border-red-300 text-red-600 hover:bg-red-50"
        >
          Keluar dari Akun
        </button>
      </div>
    </div>
  );
}
