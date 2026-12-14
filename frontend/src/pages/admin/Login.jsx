import { useState } from "react";
import { Navigate, useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../components/common/Toast";

export default function Login() {
  const { adminLogin, isAdminLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAdminLoggedIn) {
    const to = location.state?.from?.pathname || "/admin";
    return <Navigate to={to} replace />;
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await adminLogin(email, password);
      toast.success("Login berhasil");
      const to = location.state?.from?.pathname || "/admin";
      navigate(to, { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-dark p-4">
      <div className="bg-brand-pattern pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center text-white">
          <img
            src="/assets/brand/logo-full.svg"
            alt="Homemade Opal Bolu dan Bolen"
            className="mb-3 h-28 w-auto"
          />
          <h1 className="font-serif text-2xl font-bold">Homemade Opal</h1>
          <p className="text-sm text-gold-light/85">Admin Management System</p>
        </div>
        <form onSubmit={onSubmit} className="card space-y-4 border-t-4 border-t-gold p-6">
          <div>
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button className="btn-primary w-full" disabled={loading}>
            {loading ? "Memproses..." : "Masuk"}
          </button>
          <Link to="/" className="block text-center text-sm text-brand hover:underline">
            &larr; Kembali ke website
          </Link>
        </form>
      </div>
    </div>
  );
}