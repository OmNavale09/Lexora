
import React, { useState } from "react";
import { Pin, FileText } from "lucide-react";
import Cookies from "js-cookie";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

const SectionCard = ({
    section,
    matterId,
    pinnedSection,
    onPinsChange
}) => {
    const [loading, setLoading] = useState(false);
    const isPinned = Boolean(pinnedSection);

    const handlePin = async () => {
        if (!matterId || loading) return;

        try {
            setLoading(true);

            const token = Cookies.get("token");

            // UNPIN SECTION
            if (isPinned) {
                const response = await fetch(
                    `${API_URL}/api/matters/${matterId}/pins/${pinnedSection.id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Could not unpin section");
                }

                onPinsChange("remove", pinnedSection.id);
            }

            // PIN SECTION
            else {
                const response = await fetch(
                    `${API_URL}/api/matters/${matterId}/pins`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            heading: section.heading,
                            text: section.text
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Could not pin section");
                }

                onPinsChange("add", data.pinnedSection);
            }

        } catch (error) {
            console.error("Pin section error:", error);
            alert(error.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="legal-section-card">

            <div className="legal-section-heading">
                <FileText size={16} />

                <h4>{section.heading}</h4>

                <button
                    className={`pin-section-btn ${isPinned ? "pinned" : ""}`}
                    onClick={handlePin}
                    disabled={loading}
                    title={isPinned ? "Unpin section" : "Pin section"}
                    aria-label={isPinned ? "Unpin section" : "Pin section"}
                >
                    <Pin size={16} />
                </button>
            </div>

            <p className="legal-section-text">
                {section.text}
            </p>

        </div>
    );
};

export default SectionCard;
