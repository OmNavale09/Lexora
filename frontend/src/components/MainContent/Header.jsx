
import React from "react";
import { PanelLeft, ChevronDown, ShieldCheck } from "lucide-react";
import "./Header.css";

const Header = ({ onMenuClick }) => {
  return (
    <header className="main-header">

      <div className="header-left">
        <button
          className="header-icon-btn mobile-menu-btn"
          onClick={onMenuClick}
        >
          <PanelLeft size={20} />
        </button>

        <div className="header-title">
          <h3>Lexora</h3>
          <ChevronDown size={15} />
        </div>
      </div>

      <div className="header-right">
        <div className="research-status">
          <ShieldCheck size={15} />
          <span>Legal Research</span>
        </div>
      </div>

    </header>
  );
};

export default Header;
