import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(sessionStorage.getItem("token"));
    const [role, setRole] = useState(sessionStorage.getItem("role"));
    const [email, setEmail] = useState(sessionStorage.getItem("email"));

    const login = (newToken, newRole, newEmail = "") => {
        sessionStorage.setItem("token", newToken);
        sessionStorage.setItem("role", newRole);
        if (newEmail) {
            sessionStorage.setItem("email", newEmail);
        } else {
            sessionStorage.removeItem("email");
        }
        setToken(newToken);
        setRole(newRole);
        setEmail(newEmail || null);
    };

    const logout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("role");
        sessionStorage.removeItem("email");
        setToken(null);
        setRole(null);
        setEmail(null);
    };

    return (
        <AuthContext.Provider value={{ token, role, email, isStaff: role === "staff", login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);