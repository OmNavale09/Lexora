
import SectionCard from "./SectionCard";
import { Pin, LoaderCircle, AlertCircle } from "lucide-react";
import "./ChatContainer.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const ChatContainer = ({ messages, matterId, pinnedSections, onPinsChange }) => {
  return (
    <div className="chat-container">

      {messages.map((message) => (
        <div
          className={`chat-message ${message.role === "user" ? "user-message" : "assistant-message"}`}
          key={message.id}
        >

          {/* USER MESSAGE */}
          {message.role === "user" && (
            <div className="user-message-content user-message-bubble">
              {message.content}


              {message.status === "failed" && (
                <div className="message-error">
                  <AlertCircle size={14} />
                  <span>Research request failed. Please try again.</span>
                </div>
              )}
            </div>
          )}

          {/* ASSISTANT MESSAGE */}
          {message.role === "assistant" && (
            <div className="assistant-content">

              {message.status === "processing" ? (
                <div className="research-status">
                  <LoaderCircle size={17} className="loading-icon" />
                  <span>Researching legal provisions...</span>
                </div>
              ) : message.status === "failed" ? (
                <div className="message-error">
                  <AlertCircle size={16} />
                  <span>Unable to generate a legal answer.</span>
                </div>
              ) : (
                <>
                  {/* ANSWER */}
                  <div className="answer-section">
                    <div className="answer-text">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content || ""}
                      </ReactMarkdown>
                    </div>
                  </div>

                  {/* CITED LEGAL SECTIONS */}
                  {message.sections?.length > 0 && (
                    <div className="cited-sections">

                      <div className="cited-sections-header">
                        <div className="cited-title">
                          <Pin size={17} />
                          <span>Referenced Legal Sections</span>
                        </div>

                        <span className="section-count">
                          {message.sections.length} sources
                        </span>
                      </div>

<div className="sections-list">
    {message.sections.map((section, index) => {
        const pinnedSection = pinnedSections.find(
            (pin) => pin.heading === section.heading
        );

        return (
            <SectionCard
                key={`${message.id}-${index}`}
                section={section}
                matterId={matterId}
                pinnedSection={pinnedSection}
                onPinsChange={onPinsChange}
            />
        );
    })}
</div>

                    </div>
                  )}
                </>
              )}

            </div>
          )}

        </div>
      ))}

    </div>
  );
};

export default ChatContainer;
