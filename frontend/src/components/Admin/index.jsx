
import { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import {
  LayoutDashboard,
  FileText,
  Activity,
  Upload,
  Trash2,
  RefreshCw,
  Clock,
  CheckCircle,
  AlertCircle,
  Database,
  Zap,
  X,
} from "lucide-react";
import "./index.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001";

const AI_SERVER_URL =
  import.meta.env.VITE_AI_SERVER_URL || "http://localhost:5000";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedEndpoint, setSelectedEndpoint] = useState("all");

  const [documents, setDocuments] = useState([]);
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef(null);

  const token = Cookies.get("token");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  // ==============================
  // FETCH DOCUMENTS
  // ==============================

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${AI_SERVER_URL}/documents`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch documents");
      }

      setDocuments(data.documents || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==============================
  // FETCH USAGE LOGS
  // ==============================

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/userlogs`,
        {
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to fetch usage logs");
      }

      setLogs(data.logs || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ==============================
  // UPLOAD PDF
  // ==============================

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${AI_SERVER_URL}/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "PDF upload failed");
      }

      setSuccess(
        `${data.filename} uploaded and indexed successfully.`
      );

      await fetchDocuments();

    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // ==============================
  // DELETE PDF
  // ==============================

  const handleDelete = async (filename) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${filename}"?\n\nThis will also delete its indexed content from ChromaDB.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${AI_SERVER_URL}/delete/${encodeURIComponent(filename)}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Delete failed");
      }

      setSuccess(
        `${filename} deleted successfully.`
      );

      await fetchDocuments();

    } catch (err) {
      setError(err.message);
    }
  };

  // ==============================
  // INITIAL FETCH
  // ==============================

  useEffect(() => {
    if (activeTab === "dashboard" || activeTab === "documents") {
      fetchDocuments();
    }

    if (activeTab === "dashboard" || activeTab === "usage") {
      fetchLogs();
    }
  }, [activeTab]);

  // ==============================
  // STATISTICS
  // ==============================

  const totalDocuments = documents.length;

  const totalStorage = documents.reduce(
    (total, doc) => total + Number(doc.size || 0),
    0
  );

  const successfulRequests = logs.filter(
    (log) =>
      log.status_code >= 200 &&
      log.status_code < 400
  ).length;

  const failedRequests = logs.filter(
    (log) =>
      log.status_code >= 400
  ).length;

  const averageLatency = logs.length
    ? Math.round(
        logs.reduce(
          (total, log) =>
            total + Number(log.latency_ms || 0),
          0
        ) / logs.length
      )
    : 0;

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString();
  };

  const getStatusClass = (status) => {
    if (status >= 200 && status < 400) return "status-success";
    if (status >= 400) return "status-error";
    return "status-warning";
  };

  const uniqueEndpoints = [
  ...new Set(logs.map((log) => log.endpoint).filter(Boolean))
];

const filteredLogs =
  selectedEndpoint === "all"
    ? logs
    : logs.filter(
        (log) => log.endpoint === selectedEndpoint
      );

  return (
    <div className="admin-page">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <div className="admin-brand">
          <span>Lexora.</span>
          <small>Administration</small>
        </div>

        <div className="admin-nav">

          <p className="admin-nav-label">MANAGEMENT</p>

          <button
            className={activeTab === "dashboard" ? "active" : ""}
            onClick={() => {
              setActiveTab("dashboard");
              setError("");
              setSuccess("");
            }}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>

          <button
            className={activeTab === "documents" ? "active" : ""}
            onClick={() => {
              setActiveTab("documents");
              setError("");
              setSuccess("");
            }}
          >
            <FileText size={18} />
            Documents
          </button>

          <button
            className={activeTab === "usage" ? "active" : ""}
            onClick={() => {
              setActiveTab("usage");
              setError("");
              setSuccess("");
            }}
          >
            <Activity size={18} />
            Usage Logs
          </button>

        </div>

        <div className="admin-sidebar-footer">
          <Database size={17} />
          <span>Lexora Knowledge Base</span>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        <header className="admin-header">

          <div>
            <h1>
              {activeTab === "dashboard" && "Dashboard"}
              {activeTab === "documents" && "Document Management"}
              {activeTab === "usage" && "Usage Logs"}
            </h1>

            <p>Manage Lexora's legal research infrastructure.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={() => {
              if (activeTab === "usage") fetchLogs();
              else fetchDocuments();
            }}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? "spinning" : ""}
            />
            Refresh
          </button>

        </header>

        {/* NOTIFICATIONS */}

        {error && (
          <div className="admin-alert error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="admin-alert success-alert">
            <CheckCircle size={18} />
            <span>{success}</span>
            <button onClick={() => setSuccess("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* ================= DASHBOARD ================= */}

        {activeTab === "dashboard" && (
          <section>

            <div className="admin-stats">

              <div className="admin-stat-card">
                <div className="stat-icon purple">
                  <FileText size={21} />
                </div>

                <p>Total Documents</p>
                <h2>{totalDocuments}</h2>
                <small>Indexed legal PDFs</small>
              </div>

              <div className="admin-stat-card">
                <div className="stat-icon blue">
                  <Database size={21} />
                </div>

                <p>Document Storage</p>
                <h2>{totalStorage.toFixed(2)} KB</h2>
                <small>Total PDF file size</small>
              </div>

              <div className="admin-stat-card">
                <div className="stat-icon green">
                  <CheckCircle size={21} />
                </div>

                <p>Successful Requests</p>
                <h2>{successfulRequests}</h2>
                <small>From latest 100 logs</small>
              </div>

              <div className="admin-stat-card">
                <div className="stat-icon orange">
                  <Zap size={21} />
                </div>

                <p>Average Latency</p>
                <h2>{averageLatency} ms</h2>
                <small>From latest 100 logs</small>
              </div>

            </div>

            <div className="admin-dashboard-grid">

              {/* DOCUMENT OVERVIEW */}

              <div className="admin-panel">

                <div className="panel-header">
                  <h3>Knowledge Base</h3>

                  <button
                    onClick={() => setActiveTab("documents")}
                  >
                    View all
                  </button>
                </div>

                {documents.length === 0 ? (
                  <p className="admin-empty">
                    No documents uploaded yet.
                  </p>
                ) : (
                  documents.slice(0, 5).map((doc) => (
                    <div
                      className="document-mini"
                      key={doc.filename}
                    >
                      <FileText size={19} />

                      <div>
                        <strong>{doc.filename}</strong>
                        <small>{doc.size} KB</small>
                      </div>
                    </div>
                  ))
                )}

              </div>

              {/* USAGE OVERVIEW */}

              <div className="admin-panel">

                <div className="panel-header">
                  <h3>API Overview</h3>

                  <button
                    onClick={() => setActiveTab("usage")}
                  >
                    View logs
                  </button>
                </div>

                <div className="usage-overview">
                  <div>
                    <span>Successful</span>
                    <strong className="text-green">
                      {successfulRequests}
                    </strong>
                  </div>

                  <div>
                    <span>Failed</span>
                    <strong className="text-red">
                      {failedRequests}
                    </strong>
                  </div>

                  <div>
                    <span>Average latency</span>
                    <strong>{averageLatency} ms</strong>
                  </div>
                </div>

                <p className="admin-note">
                  Statistics are based on the latest 100 usage logs.
                </p>

              </div>

            </div>

          </section>
        )}

        {/* ================= DOCUMENTS ================= */}

        {activeTab === "documents" && (
          <section className="admin-panel">

            <div className="panel-header document-panel-header">

              <div>
                <h3>Legal Documents</h3>
                <p>
                  Upload and manage the legal PDF knowledge base.
                </p>
              </div>

              <label className="upload-button">
                <Upload size={17} />

                {uploading ? "Uploading..." : "Upload PDF"}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  hidden
                  disabled={uploading}
                  onChange={handleUpload}
                />
              </label>

            </div>

            <div className="document-count">
              {documents.length} documents available
            </div>

            {loading ? (
              <p className="admin-empty">Loading documents...</p>
            ) : documents.length === 0 ? (
              <div className="admin-empty">
                <FileText size={35} />
                <p>No legal documents found.</p>
              </div>
            ) : (

              <div className="admin-table-wrapper">

                <table className="admin-table">

                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Type</th>
                      <th>Size</th>
                      <th>Uploaded</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>

                    {documents.map((doc) => (
                      <tr key={doc.filename}>

                        <td>
                          <div className="document-name">
                            <FileText size={19} />
                            <span>{doc.filename}</span>
                          </div>
                        </td>

                        <td>
                          <span className="pdf-badge">
                            {doc.type}
                          </span>
                        </td>

                        <td>{doc.size} KB</td>

                        <td>{formatDate(doc.uploadedAt)}</td>

                        <td>
                          <button
                            className="delete-button"
                            title="Delete document"
                            onClick={() => handleDelete(doc.filename)}
                          >
                            <Trash2 size={17} />
                          </button>
                        </td>

                      </tr>
                    ))}

                  </tbody>

                </table>

              </div>

            )}

          </section>
        )}


        {/* ================= USAGE LOGS ================= */}

{activeTab === "usage" && (
  <section className="admin-panel">

    <div className="panel-header">
      <div>
        <h3>API Usage Logs</h3>
        <p>
          Monitor API activity across all registered users.
        </p>
      </div>

      <span className="log-count">
        {filteredLogs.length} / {logs.length} records
      </span>
    </div>

    {/* FILTERS */}

    <div className="usage-filters">
      <div className="filter-group">
        <label htmlFor="endpoint-filter">
          Filter by endpoint
        </label>

        <select
          id="endpoint-filter"
          value={selectedEndpoint}
          onChange={(e) => setSelectedEndpoint(e.target.value)}
        >
          <option value="all">All Endpoints</option>

          {uniqueEndpoints.map((endpoint) => (
            <option key={endpoint} value={endpoint}>
              {endpoint}
            </option>
          ))}
        </select>
      </div>
    </div>

    {loading ? (
      <p className="admin-empty">Loading usage logs...</p>
    ) : filteredLogs.length === 0 ? (
      <div className="admin-empty">
        <Activity size={35} />
        <p>No usage logs available.</p>
      </div>
    ) : (

      <div className="admin-table-wrapper">

        <table className="admin-table usage-table">

          <thead>
            <tr>
              <th>Log ID</th>
              <th>User ID</th>
              <th>User Name</th>
              <th>Email</th>
              <th>Method</th>
              <th>Endpoint</th>
              <th>Status</th>
              <th>Latency</th>
              <th>Error Message</th>
              <th>Timestamp</th>
            </tr>
          </thead>

          <tbody>

            {filteredLogs.map((log) => (

              <tr key={log.id}>

                {/* LOG ID */}

                <td className="log-id">
                  #{log.id}
                </td>

                {/* USER ID */}

                <td>
                  {log.user_id ?? "N/A"}
                </td>

                {/* USER NAME */}

                <td className="user-name">
                  {log.name || "Unknown User"}
                </td>

                {/* EMAIL */}

                <td className="user-email">
                  {log.email || "N/A"}
                </td>

                {/* HTTP METHOD */}

                <td>
                  <span
                    className={`method-badge method-${(
                      log.method || "unknown"
                    ).toLowerCase()}`}
                  >
                    {log.method || "N/A"}
                  </span>
                </td>

                {/* ENDPOINT */}

                <td>
                  <code className="endpoint-code">
                    {log.endpoint || "N/A"}
                  </code>
                </td>

                {/* STATUS */}

                <td>
                  <span
                    className={`status-badge ${getStatusClass(
                      log.status_code
                    )}`}
                  >
                    {log.status_code ?? "N/A"}
                  </span>
                </td>

                {/* LATENCY */}

                <td>
                  <span className="latency-value">
                    <Clock size={14} />
                    {log.latency_ms ?? "N/A"}
                    {log.latency_ms != null ? " ms" : ""}
                  </span>
                </td>

                {/* ERROR */}

                <td>
                  {log.error_message ? (
                    <span
                      className="error-message"
                      title={log.error_message}
                    >
                      {log.error_message}
                    </span>
                  ) : (
                    <span className="no-error">
                      —
                    </span>
                  )}
                </td>

                {/* TIMESTAMP */}
                <td className="timestamp-cell">
                  {formatDate(log.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)}

      </main>

    </div>
  );
};

export default AdminDashboard;
