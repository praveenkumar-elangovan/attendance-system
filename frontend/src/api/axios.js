import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// send the JWT token with every request
api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const isAuthCall = error.config?.url === "/login" || error.config?.url === "/register";
        if (error.response?.status === 401 && !isAuthCall) {
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("role");
            sessionStorage.removeItem("email");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

export default api;