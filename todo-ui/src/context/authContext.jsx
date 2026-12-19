import { createContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { setAuthToken } from "../api/apiClient";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setToken] = useState(() => {
    const storedToken = localStorage.getItem("token");
    setAuthToken(storedToken);
    return storedToken;
  });
  const navigate = useNavigate();

  const login = (newToken) => {
    localStorage.setItem("token", newToken);
    setAuthToken(newToken);
    setToken(newToken);
    navigate("/dashboard");
  };

    const logout = () => {
        localStorage.removeItem("token");
        setAuthToken(null);
        setToken(null);
        navigate("/login", { replace: true });
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}