
import { useState } from "react";
import Sidebar from "../Sidebar";
import MainContent from "../MainContent";
import "./index.css";

function Application() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [matterId, setMatter] = useState("");
  const [refreshMatters, setRefreshMatters] = useState(0);

  // Select an existing matter
  const handleMatter = (id) => {
    setMatter(id);
  };

  // Called when a new matter is created
  const handleMatterCreated = (id) => {
    setMatter(id);
    setRefreshMatters((prev) => prev + 1);
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="app">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
        handleMatter={handleMatter}
        refreshMatters={refreshMatters}
        activeMatterId={matterId}
      />

      <MainContent
        onMenuClick={toggleSidebar}
        matterId={matterId}
        onMatterCreated={handleMatterCreated}
      />
    </div>
  );
}

export default Application;
