
import { useEffect, useState } from "react";
import Cookies from "js-cookie";

import {
    X,
    FileText,
    Download,
    RefreshCw,
    FolderOpen
} from "lucide-react";

import "./DetailDocument.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5001";

const DetailDocument = ({ onClose }) => {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [downloading, setDownloading] = useState("");

    // FETCH DOCUMENTS
    const fetchDocuments = async () => {
        try {
            setLoading(true);
            setError("");

            // STEP 1: Call Node.js backend
            const response = await fetch(
                `${API_URL}/api/documents`,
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
                    data.message || "Failed to load documents"
                );
            }

            // STEP 3: Update documents
            setDocuments(data.documents || []);

        } catch (err) {
            console.error("Document fetch error:", err);

            setError(
                err.message || "Unable to load documents"
            );

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDocuments();
    }, []);

    // DOWNLOAD DOCUMENT
    const handleDownload = async (filename) => {
        try {
            setDownloading(filename);

            // STEP 1: Call Node.js download API
            const response = await fetch(
                `${API_URL}/api/documents/${encodeURIComponent(filename)}/download`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${Cookies.get("token")}`
                    }
                }
            );

            // STEP 2: Handle errors
            if (!response.ok) {
                const data = await response.json();

                throw new Error(
                    data.message || "Unable to download document"
                );
            }

            // STEP 3: Convert response into Blob
            const blob = await response.blob();

            // STEP 4: Create download link
            const url = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = filename;

            document.body.appendChild(link);
            link.click();

            link.remove();

            window.URL.revokeObjectURL(url);

        } catch (err) {
            console.error("Document download error:", err);

            setError(
                err.message || "Unable to download document"
            );

        } finally {
            setDownloading("");
        }
    };

    // FORMAT DATE
    const formatDate = (date) => {
        if (!date) return "Unknown date";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div
            className="document-modal-overlay"
            onClick={onClose}
        >
            <div
                className="document-modal"
                onClick={(e) => e.stopPropagation()}
            >
                {/* HEADER */}
                <div className="document-modal-header">
                    <div>
                        <h2>Document Library</h2>
                        <p>Your legal research knowledge base</p>
                    </div>

                    <button
                        className="document-icon-btn"
                        onClick={onClose}
                        title="Close"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* DOCUMENT SUMMARY */}
                <div className="document-summary">
                    <div className="document-summary-icon">
                        <FolderOpen size={22} />
                    </div>

                    <div>
                        <h3>{documents.length} Documents</h3>
                        <p>
                            PDF documents available for legal research
                        </p>
                    </div>

                    <button
                        className="document-refresh-btn"
                        onClick={fetchDocuments}
                        disabled={loading}
                        title="Refresh documents"
                    >
                        <RefreshCw
                            size={17}
                            className={
                                loading ? "refresh-spinning" : ""
                            }
                        />
                    </button>
                </div>

                {/* DOCUMENT LIST */}
                <div className="document-list">

                    {loading ? (
                        <div className="document-state">
                            Loading documents...
                        </div>

                    ) : error ? (
                        <div className="document-state document-error">
                            {error}

                            <button onClick={fetchDocuments}>
                                Try again
                            </button>
                        </div>

                    ) : documents.length === 0 ? (
                        <div className="document-state">
                            <FolderOpen size={35} />

                            <h3>No documents found</h3>

                            <p>
                                Your PDF documents will appear here.
                            </p>
                        </div>

                    ) : (
                        documents.map((document) => (
                            <div
                                className="document-item"
                                key={document.filename}
                            >
                                <div className="document-file-icon">
                                    <FileText size={22} />
                                </div>

                                <div className="document-info">
                                    <h4 title={document.filename}>
                                        {document.filename}
                                    </h4>

                                    <p>
                                        {document.type} · {document.size} KB
                                        {" · "}
                                        {formatDate(document.uploadedAt)}
                                    </p>
                                </div>

                                <button
                                    className="document-download-btn"
                                    onClick={() =>
                                        handleDownload(document.filename)
                                    }
                                    disabled={downloading === document.filename}
                                    title="Download PDF"
                                >
                                    {downloading === document.filename ? (
                                        <RefreshCw
                                            size={18}
                                            className="refresh-spinning"
                                        />
                                    ) : (
                                        <Download size={18} />
                                    )}
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {/* FOOTER */}
                <div className="document-modal-footer">
                    Documents in this library are used as the legal
                    research knowledge base.
                </div>
            </div>
        </div>
    );
};

export default DetailDocument;
