
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Cookies from "js-cookie";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export default function Login() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.email.trim() || !formData.password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: formData.email.trim(),
                    password: formData.password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed.");
            }

            // Save authentication details
            Cookies.set('token', data.token, { expires: 7 })
            Cookies.set('user', data.user.name, { expires: 7 })
            Cookies.set("role", data.user.role, { expires: 7 });

            // Redirect to Lexora workspace
            if (data.user.role === "admin") {
                navigate("/admin", { replace: true });
            } else {
                navigate("/", { replace: true });
            }

        } catch (err) {
            setError(
                err.message || "Unable to connect to the server."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">

            {/* Background decoration */}
            <div className="login-glow login-glow-one"></div>
            <div className="login-glow login-glow-two"></div>

            <div className="login-container">

                {/* Brand */}
                <div className="login-brand">
                    <h1>Lexora<span>.</span></h1>
                    <div className="brand-line"></div>
                </div>

                {/* Login Card */}
                <div className="login-card">

                    <div className="login-icon">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 3L20 6V11C20 16 16.5 19.5 12 21C7.5 19.5 4 16 4 11V6L12 3Z" />
                            <path d="M9 12L11 14L15 10" />
                        </svg>
                    </div>

                    <div className="login-heading">
                        <h2>Welcome back</h2>
                        <p>
                            Sign in to continue your legal research.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>

                        {/* Email */}
                        <div className="login-field">
                            <label htmlFor="email">Email address</label>

                            <div className="login-input-wrapper">
                                <svg viewBox="0 0 24 24">
                                    <rect x="3" y="5" width="18" height="14" rx="2" />
                                    <path d="M3 7L12 13L21 7" />
                                </svg>

                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    placeholder="Enter your email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    autoComplete="email"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="login-field">
                            <label htmlFor="password">Password</label>

                            <div className="login-input-wrapper">
                                <svg viewBox="0 0 24 24">
                                    <rect x="4" y="10" width="16" height="11" rx="2" />
                                    <path d="M8 10V7a4 4 0 018 0v3" />
                                </svg>

                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="login-error">
                                {error}
                            </div>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            className="login-submit"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="login-spinner"></span>
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign in
                                    <span>→</span>
                                </>
                            )}
                        </button>

                    </form>

                    <div className="login-divider">
                        <span></span>
                        <p>SECURE LEGAL WORKSPACE</p>
                        <span></span>
                    </div>

                    <p className="login-register">
                        Don't have an account?
                        {" "}
                        <Link to="/register">Create account</Link>
                    </p>

                </div>

                {/* Footer */}
                <div className="login-footer">
                    <p>
                        <span>♢</span> Your research. Your sources. Your confidence.
                    </p>
                    <p>
                        Lexora can make mistakes. Always verify important legal information.
                    </p>
                </div>

            </div>
        </div>
    );
}
