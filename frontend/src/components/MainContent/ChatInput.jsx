
import React, { useState } from "react";
import { Send, Pin, ChevronDown, ChevronUp } from "lucide-react";
import "./ChatInput.css";

const ChatInput = ({
    onSend,
    disabled = false,
    pinnedSections = [],
    matterId
}) => {
    const [prompt, setPrompt] = useState("");
    const [showPinned, setShowPinned] = useState(false);
    const [expandedPin, setExpandedPin] = useState(null);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!prompt.trim() || disabled) return;

        onSend(prompt);
        setPrompt("");
    };

    const togglePinnedPanel = () => {
        setShowPinned((prev) => !prev);
        setExpandedPin(null);
    };

    const toggleSection = (id) => {
        setExpandedPin((prev) => prev === id ? null : id);
    };

    return (
        <div className="chat-input-wrapper">

            {/* PINNED SECTIONS PANEL */}
            {showPinned && (
                <div className="pinned-sections-panel">

                    <div className="pinned-panel-header">
                        <div className="pinned-panel-title">
                            <Pin size={17} />
                            <span>Pinned Sections</span>
                        </div>

                        <span className="pinned-panel-count">
                            {pinnedSections.length}
                        </span>
                    </div>

                    {!matterId ? (
                        <div className="pinned-empty">
                            Open a matter to view pinned sections.
                        </div>
                    ) : pinnedSections.length === 0 ? (
                        <div className="pinned-empty">
                            No pinned sections yet.

                            <span>
                                Pin legal sections from the research answers.
                            </span>
                        </div>
                    ) : (
                        <div className="pinned-list">

                            {pinnedSections.map((section) => (
                                <div
                                    className="pinned-item"
                                    key={section.id}
                                >
                                    <button
                                        type="button"
                                        className="pinned-item-heading"
                                        onClick={() => toggleSection(section.id)}
                                    >
                                        <div className="pinned-item-title">
                                            <Pin size={14} />
                                            <span>{section.heading}</span>
                                        </div>

                                        {expandedPin === section.id ? (
                                            <ChevronUp size={16} />
                                        ) : (
                                            <ChevronDown size={16} />
                                        )}
                                    </button>

                                    {expandedPin === section.id && (
                                        <div className="pinned-item-text">
                                            {section.section_text}
                                        </div>
                                    )}
                                </div>
                            ))}

                        </div>
                    )}

                </div>
            )}

            {/* CHAT INPUT */}
            <form
                className="chat-input-box"
                onSubmit={handleSubmit}
            >

                <textarea
                    placeholder="Ask anything about Indian IT and data protection laws..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={1}
                    disabled={disabled}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e);
                        }
                    }}
                />

                <div className="chat-input-actions">

                    {/* PINNED SECTIONS BUTTON */}
                    <button
                        type="button"
                        className={`input-action-btn pinned-toggle-btn ${
                            showPinned ? "active" : ""
                        }`}
                        onClick={togglePinnedPanel}
                        title="View pinned sections"
                        aria-label="View pinned sections"
                        aria-expanded={showPinned}
                    >
                        <Pin size={19} />

                        <span>Pinned sections</span>

                        {pinnedSections.length > 0 && (
                            <span className="pinned-button-count">
                                {pinnedSections.length}
                            </span>
                        )}
                    </button>

                    {/* SEND BUTTON */}
                    <button
                        type="submit"
                        className="send-btn"
                        disabled={!prompt.trim() || disabled}
                        title="Send message"
                    >
                        <Send size={17} />
                    </button>

                </div>

            </form>

            <p className="input-disclaimer">
                Lexora can make mistakes. Verify important legal information with original sources.
            </p>

        </div>
    );
};

export default ChatInput;
