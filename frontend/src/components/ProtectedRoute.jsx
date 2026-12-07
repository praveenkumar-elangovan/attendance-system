import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute() {
    const { token, logout } = useAuth();
    useLocation(); // re-check the token on every page change

    const storedToken = sessionStorage.getItem("token");

    // token was removed from the browser: clear the app state too
    useEffect(() => {
        if (token && !storedToken) logout();
    }, [token, storedToken, logout]);

    if (!storedToken) {
        // wait one step until logout() clears the state, then go to login
        return token ? null : <Navigate to="/login" replace />;
    }

    return <Outlet />;
}