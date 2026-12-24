
import React from "react";
import {
  Scale,
  FileSearch,
  BookOpen,
  ShieldCheck
} from "lucide-react";

import "./WelcomeScreen.css";

const WelcomeScreen = ({ onSuggestionClick }) => {

  const suggestions = [
    {
      icon: FileSearch,
      title: "Understand the DPDP Act",
      description: "Explore data protection laws and compliance requirements.",
      prompt: "Explain the key provisions of the DPDP Act, 2023."
    },
    {
      icon: Scale,
      title: "Research legal sections",
      description: "Find relevant sections from Indian IT laws.",
      prompt: "Explain Section 43A of the Information Technology Act, 2000."
    },
    {
      icon: ShieldCheck,
      title: "Data protection compliance",
      description: "Understand obligations of data fiduciaries.",
      prompt: "What are the obligations of a Data Fiduciary under the DPDP Act?"
    },
    {
      icon: BookOpen,
      title: "Explore legal documents",
      description: "Research uploaded legal documents and regulations.",
      prompt: "What documents and legal sources are available for research?"
    }
  ];

  return (
    <div className="welcome-screen">

      <div className="welcome-content">

        <div className="welcome-icon">
          <Scale size={28} />
        </div>

        <h1>Legal research, <span>simplified.</span></h1>

        <p className="welcome-description">
          Research Indian IT and data protection laws with
          reliable answers backed by legal sources and citations.
        </p>

        <div className="suggestion-grid">

          {suggestions.map((item, index) => {
            const Icon = item.icon;

            return (
              <button
                className="suggestion-card"
                key={index}
                onClick={() => onSuggestionClick(item.prompt)}
              >
                <div className="suggestion-icon">
                  <Icon size={19} />
                </div>

                <div className="suggestion-details">
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>
              </button>
            );
          })}

        </div>

        <div className="welcome-disclaimer">
          <ShieldCheck size={14} />
          <span>Answers grounded in legal sources. Always verify citations.</span>
        </div>

      </div>

    </div>
  );
};

export default WelcomeScreen;
