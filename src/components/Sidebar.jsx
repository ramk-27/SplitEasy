
import React from "react";

function Sidebar({ theme, onToggleTheme }) {
  return (
    <aside className="sidebar">

      <div className="sidebar-brand">
        <div className="brand-icon">₹</div>
        <h2 className="logo">SplitEasy</h2>
      </div>

      <p className="menu-title">MENU</p>

      <nav className="sidebar-nav">

        <a href="#dashboard" className="sidebar-link active">
          <span className="nav-icon">▦</span>
          <span>Dashboard</span>
        </a>

        <a href="#groups" className="sidebar-link">
          <span className="nav-icon">👥</span>
          <span>Members</span>
        </a>

        <a href="#expenses" className="sidebar-link">
          <span className="nav-icon">↔</span>
          <span>Expenses</span>
        </a>

        <a href="#balances" className="sidebar-link">
          <span className="nav-icon">₹</span>
          <span>Balances</span>
        </a>

        <a href="#settlements" className="sidebar-link">
          <span className="nav-icon">✓</span>
          <span>Settle Up</span>
        </a>

      </nav>

      <div className="sidebar-bottom">

        <p className="menu-title">PREFERENCES</p>

        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          type="button"
        >
          <span className="theme-icon">
            {theme === "dark" ? "☀️" : "🌙"}
          </span>

          <span>
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </span>
        </button>

      </div>
    </aside>
  );
}

export default Sidebar;
