import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function Login() {
    const { login } = useAuth();
    const [isRegister, setIsRegister] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);


    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const endpoint = isRegister ? "/register" : "/login";

            const res = await api.post(endpoint, {
                email: email.trim().toLowerCase(),
                password: password
            });

            console.log("Login API Response:", res.data);

            if (!isRegister) {
                login(res.data.token, res.data.role, res.data.email);
            }

            toast.success(
                isRegister ? "Account created successfully" : "Login successful"
            );

        } catch (err) {
            console.log("Login Error:", err.response?.data);
            console.log("Status:", err.response?.status);

            toast.error(
                err.response?.data?.message || "Login failed"
            );
        } finally {
            setLoading(false);
        }
    };


    return (
        <div className="login-page">
            <form className="login-card" onSubmit={handleSubmit}>
                <h1>{isRegister ? "Create Staff Account" : "Attendance Login"}</h1>
                <p className="muted small" style={{ textAlign: "center", margin: 0 }}>
                    {isRegister
                        ? "Register your account to manage daily staff attendance"
                        : "Sign in to view calendar and manage staff attendance"}
                </p>

                <label>Email</label>
                <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <label>Password</label>
                <input
                    type="password"
                    placeholder={isRegister ? "Minimum 6 characters" : "Enter password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={isRegister ? 6 : undefined}
                    required
                />

                <button className="btn" type="submit" disabled={loading}>
                    {loading ? "Please wait..." : isRegister ? "Create Account" : "Login"}
                </button>

                <button
                    type="button"
                    className="link-btn"
                    onClick={() => setIsRegister((prev) => !prev)}
                >
                    {isRegister ? "Already have an account? Login" : "Need an account? Create one"}
                </button>
            </form>
        </div>
    );
}
