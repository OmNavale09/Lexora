
import React from "react";
import {
    Search,
    Library
} from "lucide-react";

import "./ListItems.css";

const ListItems = ({
    onDocumentLibraryClick,
    onSearchResearchClick
}) => {
    const items = [
        {
            name: "Document Library",
            icon: Library,
            onClick: onDocumentLibraryClick
        },
        {
            name: "Search Research",
            icon: Search,
            onClick: onSearchResearchClick
        }
    ];

    return (
        <div className="sidebar-navigation">
            <p className="sidebar-label">WORKSPACE</p>

            {items.map((item, index) => {
                const Icon = item.icon;

                return (
                    <button
                        className="sidebar-item"
                        key={index}
                        onClick={item.onClick}
                    >
                        <Icon size={18} />
                        <span>{item.name}</span>
                    </button>
                );
            })}
        </div>
    );
};

export default ListItems;
