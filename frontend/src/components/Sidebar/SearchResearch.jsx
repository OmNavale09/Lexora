
import { useState } from "react";
import Cookies from "js-cookie";

import {
    Search,
    X,
    FileText,
    LoaderCircle,
    AlertCircle
} from "lucide-react";

import "./SearchResearch.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5001";

const SearchResearch = ({ onClose }) => {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searched, setSearched] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();

        if (!query.trim()) return;

        setLoading(true);
        setError("");
        setResults([]);
        setSearched(true);

        try {
            // STEP 1: Call Node.js backend
            const response = await fetch(
                `${API_URL}/api/documents/search?q=${encodeURIComponent(query.trim())}`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${Cookies.get("token")}`
                    }
                }
            );

            // STEP 2: Parse response
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to search legal documents."
                );
            }

            // STEP 3: Update results
            setResults(data.results || []);

        } catch (err) {
            console.error("Legal document search error:", err);

            setError(
                err.message || "Something went wrong."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="search-modal-overlay" onClick={onClose}>
            <div
                className="search-modal"
                onClick={(e) => e.stopPropagation()}
            >
                {/* HEADER */}
                <div className="search-modal-header">
                    <div>
                        <h2>Search Research</h2>
                        <p>
                            Find relevant provisions across legal documents.
                        </p>
                    </div>

                    <button
                        className="search-close-btn"
                        onClick={onClose}
                        aria-label="Close search"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* SEARCH INPUT */}
                <form
                    className="research-search-form"
                    onSubmit={handleSearch}
                >
                    <Search size={19} />

                    <input
                        type="text"
                        placeholder="Search Indian IT and data protection laws..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        autoFocus
                    />

                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                    >
                        {loading ? "Searching..." : "Search"}
                    </button>
                </form>

                {/* RESULTS */}
                <div className="research-search-results">

                    {!searched && (
                        <div className="search-empty-state">
                            <Search size={34} />
                            <h3>Search legal provisions</h3>
                            <p>
                                Enter a legal question to discover
                                relevant sections from your available documents.
                            </p>
                        </div>
                    )}

                    {loading && (
                        <div className="search-loading">
                            <LoaderCircle
                                size={22}
                                className="search-spinner"
                            />
                            <span>
                                Finding relevant legal provisions...
                            </span>
                        </div>
                    )}

                    {error && !loading && (
                        <div className="search-error">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    {!loading && !error && searched && results.length === 0 && (
                        <div className="search-empty-state">
                            <FileText size={32} />
                            <h3>No relevant sections found</h3>
                            <p>
                                Try using different keywords or a more
                                specific legal question.
                            </p>
                        </div>
                    )}

                    {!loading && !error && results.length > 0 && (
                        <>
                            <div className="search-results-heading">
                                <h3>Search Results</h3>
                                <span>
                                    {results.length} relevant sections
                                </span>
                            </div>

                            <div className="search-result-list">
                                {results.map((result, index) => (
                                    <div
                                        className="search-result-card"
                                        key={`${result.source}-${result.section_number}-${index}`}
                                    >
                                        <div className="search-result-title">
                                            <FileText size={18} />

                                            <div>
                                                <h4>
                                                    {result.section_heading ||
                                                        `Section ${result.section_number}`}
                                                </h4>

                                                <span>
                                                    {result.source}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="search-result-meta">
                                            <span>
                                                Section {result.section_number}
                                            </span>

                                            <span>
                                                Pages {result.start_page}
                                                {result.end_page &&
                                                result.end_page !== result.start_page
                                                    ? `–${result.end_page}`
                                                    : ""}
                                            </span>
                                        </div>

                                        <p className="search-result-relevance">
                                            {result.relevance}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SearchResearch;
