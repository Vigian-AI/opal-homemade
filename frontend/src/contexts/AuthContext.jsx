import { createContext, useContext, useEffect, useState } from "react";
import { authApi, customerAuthApi } from "../services/apiService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const adminToken = localStorage.getItem("opal_admin_token");
    const customerToken = localStorage.getItem("opal_customer_token");

    const loadAuth = async () => {
      if (adminToken) {
        try {
          const data = await authApi.me();
          setAdmin(data);
        } catch {
          localStorage.removeItem("opal_admin_token");
        }
      }

      if (customerToken) {
        try {
          const data = await customerAuthApi.me();
          setCustomer(data);
        } catch {
          localStorage.removeItem("opal_customer_token");
        }
      }

      setLoading(false);
    };

    loadAuth();
  }, []);

  const adminLogin = async (email, password) => {
    const { token, admin: data } = await authApi.login(email, password);
    localStorage.setItem("opal_admin_token", token);
    setAdmin(data);
    return data;
  };

  const adminLogout = () => {
    localStorage.removeItem("opal_admin_token");
    setAdmin(null);
  };

  const customerLogin = async (identifier, password) => {
    const { token, customer: data } = await customerAuthApi.login(identifier, password);
    localStorage.setItem("opal_customer_token", token);
    setCustomer(data);
    return data;
  };

  const customerRegister = async (data) => {
    const result = await customerAuthApi.register(data);
    if (result.token) {
      localStorage.setItem("opal_customer_token", result.token);
      setCustomer(result.customer);
    }
    return result;
  };

  const customerLogout = () => {
    localStorage.removeItem("opal_customer_token");
    setCustomer(null);
  };

  const updateCustomerProfile = async (data) => {
    const updated = await customerAuthApi.updateProfile(data);
    setCustomer(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        customer,
        loading,
        adminLogin,
        adminLogout,
        customerLogin,
        customerRegister,
        customerLogout,
        updateCustomerProfile,
        isAdminLoggedIn: !!admin,
        isCustomerLoggedIn: !!customer,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);