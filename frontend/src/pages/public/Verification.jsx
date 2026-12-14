import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useToast } from "../../components/common/Toast";
import { customerAuthApi } from "../../services/apiService";

export default function Verification() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    const urlToken = searchParams.get("token");
    const urlType = searchParams.get("type");
    if (urlToken) {
      setToken(urlToken);
      if (urlType === "email") {
        verifyEmail(urlToken);
      } else if (urlType === "phone") {
        verifyPhone(urlToken);
      }
    }
    // Get email/whatsapp from location state
    if (location.state?.email) setEmail(location.state.email);
    if (location.state?.whatsapp) setWhatsapp(location.state.whatsapp);
  }, [searchParams, location.state]);

  const verifyEmail = async (token) => {
    setLoading(true);
    try {
      await customerAuthApi.verifyEmail(token);
      toast.success("Email berhasil diverifikasi!");
      navigate("/login");
    } catch (err) {
      toast.error(err.message || "Verifikasi gagal");
    } finally {
      setLoading(false);
    }
  };

  const verifyPhone = async (token) => {
    setLoading(true);
    try {
      await customerAuthApi.verifyPhone(token);
      toast.success("Nomor telepon berhasil diverifikasi!");
      navigate("/login");
    } catch (err) {
      toast.error(err.message || "Verifikasi gagal");
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async (type) => {
    setLoading(true);
    try {
      const identifier = type === "email" ? email : whatsapp;
      if (!identifier) {
        toast.error(`${type === "email" ? "Email" : "Nomor WhatsApp"} tidak tersedia`);
        return;
      }
      await customerAuthApi.resendVerification(identifier);
      toast.success("Kode verifikasi baru telah dikirim");
    } catch (err) {
      toast.error(err.message || "Gagal mengirim ulang");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6 text-center">
        <div>
          <Link to="/" className="inline-block">
            <img
              className="mx-auto h-24 w-auto drop-shadow-sm"
              src="/assets/brand/logo-full.svg"
              alt="Homemade Opal"
            />
          </Link>
          <h2 className="mt-4 font-serif text-3xl font-bold text-brand-dark">Verifikasi Akun</h2>
          <p className="mt-1.5 text-sm text-gray-600">
            Silakan verifikasi {email ? "email" : "nomor WhatsApp"} Anda untuk melengkapi registrasi
          </p>
        </div>

        <div className="card border-t-4 border-t-gold p-6 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand border-t-transparent" />
              <p className="text-gray-600">Memverifikasi...</p>
            </div>
          ) : token ? (
            <div>
              <p className="text-gray-600">
                Klik tautan verifikasi yang dikirim ke{" "}
                <strong>{email || whatsapp}</strong>
              </p>
              <p className="mt-4 text-sm text-gray-500">
                Jika tidak menerima email/SMS, kirim ulang kode verifikasi:
              </p>
              <div className="mt-4 flex gap-2 justify-center">
                {email && (
                  <button
                    onClick={() => resendVerification("email")}
                    disabled={loading}
                    className="btn-outline text-sm"
                  >
                    Kirim Ulang Email
                  </button>
                )}
                {whatsapp && (
                  <button
                    onClick={() => resendVerification("phone")}
                    disabled={loading}
                    className="btn-outline text-sm"
                  >
                    Kirim Ulang SMS
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p className="text-gray-600">
                Kode verifikasi telah dikirim ke{" "}
                <strong>{email || whatsapp}</strong>
              </p>
              <p className="mt-4 text-sm text-gray-500">
                Silakan cek email/SMS Anda dan klik tautan verifikasi.
              </p>
              <div className="mt-4 flex gap-2 justify-center">
                {email && (
                  <button
                    onClick={() => resendVerification("email")}
                    disabled={loading}
                    className="btn-outline text-sm"
                  >
                    Kirim Ulang Email
                  </button>
                )}
                {whatsapp && (
                  <button
                    onClick={() => resendVerification("phone")}
                    disabled={loading}
                    className="btn-outline text-sm"
                  >
                    Kirim Ulang SMS
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-gray-200">
            <Link to="/login" className="text-brand hover:underline text-sm">
              Kembali ke Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}