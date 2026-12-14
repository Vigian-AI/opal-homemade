import { useState } from "react";
import { Link, Navigate, useNavigate, useLocation } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../components/common/Toast";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { customerLogin, customerRegister, isCustomerLoggedIn } = useAuth();
  const toast = useToast();

  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    name: "",
    whatsapp: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const from = location.state?.from?.pathname || "/";

  if (isCustomerLoggedIn) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        if (form.password !== form.confirmPassword) {
          toast.error("Password tidak cocok");
          setLoading(false);
          return;
        }
        if (form.password.length < 6) {
          toast.error("Password minimal 6 karakter");
          setLoading(false);
          return;
        }
        await customerRegister({
          name: form.name,
          whatsapp: form.whatsapp,
          email: form.email || undefined,
          password: form.password,
        });
        toast.success("Registrasi berhasil!");
        navigate(from, { replace: true });
      } else {
        const identifier = form.email || form.whatsapp;
        await customerLogin(identifier, form.password);
        toast.success("Login berhasil!");
        navigate(from, { replace: true });
      }
    } catch (err) {
      toast.error(err.message || "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="flex min-h-[75vh] items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <img
              className="mx-auto h-24 w-auto drop-shadow-sm"
              src="/assets/brand/logo-full.svg"
              alt="Homemade Opal"
            />
          </Link>
          <h2 className="mt-4 font-serif text-3xl font-bold text-brand-dark">
            {isRegister ? "Buat Akun" : "Masuk ke Akun"}
          </h2>
          <p className="mt-1.5 text-sm text-gray-600">
            {isRegister
              ? "Daftar untuk checkout cepat & menulis ulasan"
              : "Masuk untuk melanjutkan checkout atau menulis ulasan"}
          </p>
        </div>

        <form className="card border-t-4 border-t-gold p-6 space-y-4 sm:p-8" onSubmit={handleSubmit}>
          {isRegister && (
            <div>
              <label className="label">Nama Lengkap</label>
              <input
                className="input"
                value={form.name}
                onChange={setField("name")}
                required
                autoComplete="name"
              />
            </div>
          )}

          {!isRegister && (
            <div>
              <label className="label">Email atau Nomor WhatsApp</label>
              <input
                className="input"
                value={form.email || form.whatsapp}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.includes("@")) setForm((f) => ({ ...f, email: val, whatsapp: "" }));
                  else setForm((f) => ({ ...f, whatsapp: val, email: "" }));
                }}
                required
                placeholder="email@domain.com atau 08xxxxxxxxxx"
                autoComplete="username"
              />
            </div>
          )}

          {isRegister && (
            <div>
              <label className="label">Nomor WhatsApp</label>
              <input
                className="input"
                value={form.whatsapp}
                onChange={setField("whatsapp")}
                required
                placeholder="08xxxxxxxxxx"
                autoComplete="tel"
              />
            </div>
          )}

          {isRegister && (
            <div>
              <label className="label">Email (opsional)</label>
              <input
                className="input"
                value={form.email}
                onChange={setField("email")}
                type="email"
                placeholder="email@domain.com"
                autoComplete="email"
              />
            </div>
          )}

          <div>
            <label className="label">Password</label>
            <div className="relative">
              <input
                className="input pr-10"
                value={form.password}
                onChange={setField("password")}
                type={showPassword ? "text" : "password"}
                required
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={6}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand"
              >
                {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div>
              <label className="label">Konfirmasi Password</label>
              <div className="relative">
                <input
                  className="input pr-10"
                  value={form.confirmPassword}
                  onChange={setField("confirmPassword")}
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-brand"
                >
                  {showConfirmPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
                </button>
              </div>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? "Memproses..." : isRegister ? "Daftar" : "Masuk"}
            </button>
          </div>
        </form>

        <p className="text-center text-sm text-gray-600">
          {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
          <button
            type="button"
            onClick={() => setIsRegister((v) => !v)}
            className="text-brand hover:underline font-medium"
          >
            {isRegister ? "Masuk" : "Daftar"}
          </button>
        </p>

        <p className="text-center text-xs text-gray-500">
          Dengan melanjutkan, Anda menyetujui{" "}
          <Link to="/syarat-ketentuan" className="text-brand hover:underline">
            Syarat &amp; Ketentuan
          </Link>{" "}
          dan{" "}
          <Link to="/kebijakan-privasi" className="text-brand hover:underline">
            Kebijakan Privasi
          </Link>
        </p>
      </div>
    </div>
  );
}