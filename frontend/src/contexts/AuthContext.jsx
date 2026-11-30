import { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../services/apiService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("opal_token");
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then(setAdmin)
      .catch(() => localStorage.removeItem("opal_token"))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { token, admin: data } = await authApi.login(email, password);
    localStorage.setItem("opal_token", token);
    setAdmin(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("opal_token");
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);