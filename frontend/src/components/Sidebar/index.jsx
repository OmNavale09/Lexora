
import { useEffect, useState } from "react";
import { PanelLeftClose, Plus } from "lucide-react";
import Cookies from "js-cookie";
import ListItems from "./ListItems";
import ConversationList from "./ConversationList";
import SidebarFooter from "./SidebarFooter";
import DetailDocument from "./DetailDocument";
import SearchResearch from "./SearchResearch";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

const Sidebar = ({
    isOpen,
    onClose,
    handleMatter,
    refreshMatters,
    activeMatterId
}) => {
    const [matters, setMatters] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showDocumentLibrary, setShowDocumentLibrary] = useState(false);
    const [showSearchResearch, setShowSearchResearch] = useState(false);

    useEffect(() => {
        const fetchMatters = async () => {
            try {
                const token = Cookies.get("token");

                if (!token) {
                    setMatters([]);
                    return;
                }

                const response = await fetch(`${API_URL}/api/matters`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch matters");
                }

                setMatters(data.matters || []);
            } catch (error) {
                console.error("Error fetching matters:", error);
                setMatters([]);
            } finally {
                setLoading(false);
            }
        };

        fetchMatters();
    }, [refreshMatters]);

const handleMatterDeleted = (deletedId) => {
    setMatters((prev) =>
        prev.filter((matter) => String(matter.id) !== String(deletedId))
    );

    // If the deleted matter was currently open, return to New Research.
    if (String(activeMatterId) === String(deletedId)) {
        handleMatter("");
    }
};

    return (
        <>
            <aside className={`sidebar ${isOpen ? "open" : ""}`}>
                <div className="sidebar-header">
                    <h2>Lexora<span>.</span></h2>

                    <button
                        className="icon-btn"
                        title="Close sidebar"
                        onClick={onClose}
                    >
                        <PanelLeftClose size={19} />
                    </button>
                </div>

                <button
                    className="new-research-btn"
                    onClick={() => handleMatter("")}
                >
                    <Plus size={18} />
                    <span>New Research</span>
                </button>

                <ListItems
                    onDocumentLibraryClick={() => setShowDocumentLibrary(true)}
                    onSearchResearchClick={() => setShowSearchResearch(true)}
                />
                {showSearchResearch && (
                  <SearchResearch
                    onClose={() => setShowSearchResearch(false)}
                  />
                )}

                <ConversationList
                    matters={matters}
                    loading={loading}
                    handleMatter={handleMatter}
                    activeMatterId={activeMatterId}
                    onMatterDeleted={handleMatterDeleted}
                />

                <SidebarFooter />
            </aside>

            {showDocumentLibrary && (
                <DetailDocument
                    onClose={() => setShowDocumentLibrary(false)}
                />
            )}
        </>
    );
};

export default Sidebar;
