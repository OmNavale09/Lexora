
import React, { useState, useEffect } from "react";
import Header from "./Header";
import WelcomeScreen from "./WelcomeScreen";
import ChatContainer from "./ChatContainer";
import ChatInput from "./ChatInput";
import Cookies from "js-cookie";
import "./index.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

// Convert backend thread into frontend message
const formatThread = (thread) => ({
    id: thread.id,
    role: thread.message_role,
    content:
        thread.message_role === "assistant"
            ? thread.answer || thread.content
            : thread.content,
    sections: thread.sections || [],
    status: thread.status,
});

const MainContent = ({
    onMenuClick,
    matterId,
    onMatterCreated
}) => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [pinnedSections, setPinnedSections] = useState([]);

  const handlePinsChange = (action, pin) => {
    setPinnedSections((prev) => {
        if (action === "add") {
            // Avoid duplicate entries
            const exists = prev.some(
                (item) => item.id === pin.id
            );

            return exists ? prev : [...prev, pin];
        }

        if (action === "remove") {
            return prev.filter(
                (item) => item.id !== pin
            );
        }

        return prev;
    });
  };

    // FETCH EXISTING MATTER
    useEffect(() => {
        if (!matterId) {
            setMessages([]);
            setPinnedSections([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        const fetchMatter = async () => {
            try {
                setLoading(true);

                const token = Cookies.get("token");

                const response = await fetch(
                    `${API_URL}/api/matters/${matterId}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        signal: controller.signal,
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch matter"
                    );
                }

                const formattedMessages = (
                    data.matter.threads || []
                ).map(formatThread);

                setMessages(formattedMessages);
                setPinnedSections(data.matter.pinned_sections || []);

            } catch (error) {
                if (error.name !== "AbortError") {
                    console.error("Fetch matter error:", error);
                    setMessages([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchMatter();

        return () => controller.abort();

    }, [matterId]);


    // SEND QUESTION
    const handleSend = async (prompt) => {
        const question = prompt.trim();

        if (!question || sending) return;

        const token = Cookies.get("token");

        if (!token) {
            console.error("Authentication token not found");
            return;
        }

        // Add user message immediately
        const tempUserId = `temp-user-${Date.now()}`;
        const tempAssistantId = `temp-ai-${Date.now()}`;

        setMessages((prev) => [
            ...prev,
            {
                id: tempUserId,
                role: "user",
                content: question,
                status: "completed",
            },
            {
                id: tempAssistantId,
                role: "assistant",
                content: "",
                sections: [],
                status: "processing",
            },
        ]);

        setSending(true);

        try {
            // NEW MATTER OR EXISTING MATTER
            const isNewMatter = !matterId;

            const endpoint = isNewMatter
                ? `${API_URL}/api/matters`
                : `${API_URL}/api/matters/${matterId}/chat`;

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    question,
                }),
            });

            const data = await response.json();

            // If a new matter was created, select it even if AI processing failed.
            const createdMatterId = data.matter?.id || data.matterId;

            if (isNewMatter && createdMatterId) {
              onMatterCreated(createdMatterId);
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to process research"
                );
            }

            // Format backend messages
            const formattedMessages = data.messages.map(formatThread);

            if (isNewMatter) {
                // Matter selection triggers fetching its complete conversation.
                // Update immediately for a responsive interface.
                setMessages(formattedMessages);
            } else {
                // Append new messages to existing conversation.
                setMessages((prev) => [
                    ...prev.filter(
                        (msg) =>
                            msg.id !== tempUserId &&
                            msg.id !== tempAssistantId
                    ),
                    ...formattedMessages,
                ]);
            }

        } catch (error) {
            console.error("Send message error:", error);

            setMessages((prev) =>
                prev
                    .filter((msg) => msg.id !== tempAssistantId)
                    .map((msg) =>
                        msg.id === tempUserId
                            ? { ...msg, status: "failed" }
                            : msg
                    )
            );

        } finally {
            setSending(false);
        }
    };


    return (
        <main className="main-content">

            <Header onMenuClick={onMenuClick} />

            <div className="main-workspace">

                {loading ? (
                    <div className="loading-container">
                        Loading conversation...
                    </div>
                ) : messages.length === 0 && !matterId ? (
                    <WelcomeScreen
                        onSuggestionClick={handleSend}
                    />
                ) : (
                    <ChatContainer messages={messages} matterId={matterId} pinnedSections={pinnedSections} onPinsChange={handlePinsChange} />
                )}

            </div>

            <ChatInput
                onSend={handleSend}
                disabled={sending}
                pinnedSections={pinnedSections}
                matterId={matterId}
            />

        </main>
    );
};

export default MainContent;
