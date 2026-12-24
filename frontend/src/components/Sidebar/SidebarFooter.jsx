
import { useState } from "react";
import {
    Activity,
    UserRound,
    LogOut,
    X,
    RefreshCw
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import "./SidebarFooter.css";

const TOKEN_LIMIT = 100000;

const SidebarFooter = () => {
    const navigate = useNavigate();

    const user = Cookies.get("user");

    const [showUsage, setShowUsage] = useState(false);
    const [usage, setUsage] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // FETCH AI USAGE
    const fetchUsage = async () => {
        setLoading(true);
        setError("");

        try {
            const token = Cookies.get("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL || "http://localhost:5001"}/api/usage`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Failed to fetch AI usage."
                );
            }

            setUsage(data.usage);

        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    // OPEN USAGE POPUP
    const handleUsageClick = () => {
        setShowUsage(true);
        fetchUsage();
    };

    // LOGOUT
    const handleLogout = () => {
        Cookies.remove("token");
        Cookies.remove("user");
        Cookies.remove("role");

        navigate("/login");
    };

    // FORMAT NUMBERS
    const formatNumber = (value) => {
        return Number(value || 0).toLocaleString("en-IN");
    };

    // OUTPUT TOKEN CALCULATIONS
    const outputTokens = Number(usage?.completion_tokens || 0);

    const usagePercentage = Math.min(
        (outputTokens / TOKEN_LIMIT) * 100,
        100
    );

    const remainingTokens = Math.max(
        TOKEN_LIMIT - outputTokens,
        0
    );

    return (
        <div className="sidebar-footer">

            {/* AI USAGE */}
            <button
                className="footer-item"
                onClick={handleUsageClick}
            >
                <Activity size={18} />
                <span>AI Usage</span>
            </button>

            {/* LOGOUT */}
            <button
                className="footer-item logout-item"
                onClick={handleLogout}
            >
                <LogOut size={18} />
                <span>Logout</span>
            </button>

            {/* USER PROFILE */}
            <div className="user-profile">
                <div className="user-avatar">
                    <UserRound size={18} />
                </div>

                <div className="user-details">
                    <p>{user || "Guest User"}</p>
                    <span>Free Plan</span>
                </div>
            </div>

            {/* AI USAGE POPUP */}
            {showUsage && (
                <div
                    className="usage-modal-overlay"
                    onClick={() => setShowUsage(false)}
                >
                    <div
                        className="usage-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* MODAL HEADER */}
                        <div className="usage-modal-header">
                            <div>
                                <h3>AI Usage</h3>
                                <p>Your usage for the current month</p>
                            </div>

                            <button
                                className="usage-close-btn"
                                onClick={() => setShowUsage(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* LOADING */}
                        {loading ? (
                            <div className="usage-state">
                                <RefreshCw
                                    className="usage-spinner"
                                    size={24}
                                />
                                <p>Loading usage...</p>
                            </div>

                        ) : error ? (

                            /* ERROR */
                            <div className="usage-state usage-error">
                                <p>{error}</p>

                                <button onClick={fetchUsage}>
                                    Try Again
                                </button>
                            </div>

                        ) : usage ? (

                            /* USAGE DATA */
                            <>
                                {/* SEMI CIRCLE GRAPH */}
                                <div className="usage-total-card">

                                    <span className="usage-card-label">
                                        Monthly Output Token Usage
                                    </span>

                                    <div className="usage-gauge">

                                        <svg viewBox="0 0 240 140">

                                            {/* BACKGROUND ARC */}
                                            <path
                                                d="M 30 120 A 90 90 0 0 1 210 120"
                                                fill="none"
                                                stroke="#383838"
                                                strokeWidth="16"
                                                strokeLinecap="round"
                                            />

                                            {/* PROGRESS ARC */}
                                            <path
                                                d="M 30 120 A 90 90 0 0 1 210 120"
                                                fill="none"
                                                stroke="#8069ed"
                                                strokeWidth="16"
                                                strokeLinecap="round"
                                                pathLength="100"
                                                strokeDasharray={`${usagePercentage} 100`}
                                            />

                                        </svg>

                                        <div className="usage-gauge-value">
                                            <h2>
                                                {usagePercentage.toFixed(1)}%
                                            </h2>
                                            <span>Used</span>
                                        </div>

                                    </div>

                                    {/* TOKEN VALUES */}
                                    <div className="usage-limit-info">

                                        <div>
                                            <span>Used</span>
                                            <strong>
                                                {formatNumber(outputTokens)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Limit</span>
                                            <strong>
                                                {formatNumber(TOKEN_LIMIT)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Remaining</span>
                                            <strong>
                                                {formatNumber(remainingTokens)}
                                            </strong>
                                        </div>

                                    </div>

                                </div>

                                {/* ADDITIONAL STATISTICS */}
                                <div className="usage-stats-grid">

                                    <div className="usage-stat">
                                        <span>Input Tokens</span>
                                        <strong>
                                            {formatNumber(usage.prompt_tokens)}
                                        </strong>
                                    </div>

                                    <div className="usage-stat">
                                        <span>Research Requests</span>
                                        <strong>
                                            {formatNumber(usage.total_queries)}
                                        </strong>
                                    </div>

                                </div>

                                {/* EXECUTION TIME */}
                                <div className="usage-time">
                                    <span>Total AI Processing Time</span>
                                    <strong>
                                        {Number(
                                            usage.execution_time || 0
                                        ).toFixed(2)} sec
                                    </strong>
                                </div>

                                {/* DISCLAIMER */}
                                <p className="usage-disclaimer">
                                    Token counts are estimates and may not
                                    reflect exact provider billing usage.
                                </p>

                                {/* REFRESH */}
                                <button
                                    className="usage-refresh-btn"
                                    onClick={fetchUsage}
                                >
                                    <RefreshCw size={15} />
                                    Refresh Usage
                                </button>

                            </>

                        ) : null}

                    </div>
                </div>
            )}

        </div>
    );
};

export default SidebarFooter;
