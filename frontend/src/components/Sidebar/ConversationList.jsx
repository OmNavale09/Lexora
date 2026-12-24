
import { useState } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import Cookies from "js-cookie";
import "./ConversationList.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

const ConversationList = ({
    matters,
    loading,
    handleMatter,
    activeMatterId,
    onMatterDeleted
}) => {
    const [deletingId, setDeletingId] = useState(null);

    const handleDelete = async (e, matter) => {
        e.stopPropagation();

        const confirmed = window.confirm(
            `Are you sure you want to delete "${matter.title}"?\n\nThis will permanently delete its research conversation and pinned sections.`
        );

        if (!confirmed) return;

        try {
            const token = Cookies.get("token");

            if (!token) {
                alert("Please login again.");
                return;
            }

            setDeletingId(matter.id);

            const response = await fetch(
                `${API_URL}/api/matters/${matter.id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete matter");
            }

            onMatterDeleted(matter.id);

        } catch (error) {
            console.error("Delete matter error:", error);
            alert(error.message || "Could not delete research.");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="conversation-list">
            <h4>RECENT RESEARCH</h4>

            {loading ? (
                <p className="conversation-message">
                    Loading research...
                </p>
            ) : matters.length === 0 ? (
                <p className="conversation-message">
                    No recent research
                </p>
            ) : (
                matters.map((matter) => (
                    <div
                        key={matter.id}
                        className={`conversation-row ${
                            String(activeMatterId) === String(matter.id)
                                ? "active"
                                : ""
                        }`}
                    >
                        <button
                            className={`conversation-item ${
                                String(activeMatterId) === String(matter.id)
                                    ? "active"
                                    : ""
                            }`}
                            onClick={() => handleMatter(matter.id)}
                            title={matter.title}
                            disabled={deletingId === matter.id}
                        >
                            <MessageSquare size={17} />
                            <span>{matter.title}</span>
                        </button>

                        <button
                            className="delete-matter-btn"
                            onClick={(e) => handleDelete(e, matter)}
                            disabled={deletingId === matter.id}
                            title="Delete research"
                        >
                            <Trash2 size={15} />
                        </button>
                    </div>
                ))
            )}
        </div>
    );
};

export default ConversationList;
