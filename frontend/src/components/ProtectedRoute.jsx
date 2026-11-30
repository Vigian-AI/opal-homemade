import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function ProtectedRoute({ children }) {
  const { admin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-gray-500">
        Memuat...
      </div>
    );
  }
  if (!admin) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  return children;
}