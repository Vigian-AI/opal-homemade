import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function CustomerProtectedRoute({ children }) {
  const { customer, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-gray-500">
        Memuat...
      </div>
    );
  }
  if (!customer) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}