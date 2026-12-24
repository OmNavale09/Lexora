
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Cookies from "js-cookie";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export default function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

        const { name, email, password, confirmPassword } = formData;

        if (!name.trim() || !email.trim() || !password || !confirmPassword) {
            setError("Please fill in all fields.");
            return;
        }

        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim(),
                    password
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed.");
            }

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
        <div className="register-page">

            {/* Background decoration */}
            <div className="register-glow register-glow-one"></div>
            <div className="register-glow register-glow-two"></div>

            <div className="register-container">

                {/* Brand */}
                <div className="register-brand">
                    <h1>Lexora<span>.</span></h1>
                    <div className="register-brand-line"></div>
                </div>

                {/* Register Card */}
                <div className="register-card">

                    <div className="register-icon">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M16 21V19C16 16.79 14.21 15 12 15H6C3.79 15 2 16.79 2 19V21" />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M19 8V14M16 11H22" />
                        </svg>
                    </div>

                    <div className="register-heading">
                        <h2>Create your account</h2>
                        <p>
                            Join Lexora and simplify your legal research.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>

                        {/* Name */}
                        <div className="register-field">
                            <label htmlFor="name">Full name</label>

                            <div className="register-input-wrapper">
                                <svg viewBox="0 0 24 24">
                                    <circle cx="12" cy="8" r="4" />
                                    <path d="M5 21V19C5 15.13 8.13 13 12 13C15.87 13 19 15.13 19 19V21" />
                                </svg>

                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div className="register-field">
                            <label htmlFor="email">Email address</label>

                            <div className="register-input-wrapper">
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
                        <div className="register-field">
                            <label htmlFor="password">Password</label>

                            <div className="register-input-wrapper">
                                <svg viewBox="0 0 24 24">
                                    <rect x="4" y="10" width="16" height="11" rx="2" />
                                    <path d="M8 10V7a4 4 0 018 0v3" />
                                </svg>

                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    name="password"
                                    placeholder="Create a password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="register-password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>

                            <p className="register-hint">
                                Minimum 6 characters
                            </p>
                        </div>

                        {/* Confirm Password */}
                        <div className="register-field">
                            <label htmlFor="confirmPassword">
                                Confirm password
                            </label>

                            <div className="register-input-wrapper">
                                <svg viewBox="0 0 24 24">
                                    <rect x="4" y="10" width="16" height="11" rx="2" />
                                    <path d="M8 10V7a4 4 0 018 0v3" />
                                </svg>

                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    placeholder="Confirm your password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    className="register-password-toggle"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                >
                                    {showConfirmPassword ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="register-error">
                                {error}
                            </div>
                        )}

                        {/* Submit */}
                        <button
                            type="submit"
                            className="register-submit"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="register-spinner"></span>
                                    Creating account...
                                </>
                            ) : (
                                <>
                                    Create account
                                    <span>→</span>
                                </>
                            )}
                        </button>

                    </form>

                    <div className="register-divider">
                        <span></span>
                        <p>SECURE LEGAL WORKSPACE</p>
                        <span></span>
                    </div>

                    <p className="register-login">
                        Already have an account?
                        {" "}
                        <Link to="/login">Sign in</Link>
                    </p>

                </div>

                {/* Footer */}
                <div className="register-footer">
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
