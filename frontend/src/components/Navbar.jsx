import { LogOut, Menu, Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";

export default function Navbar({ userName = "", onMenu, onLogout }) {
  const { theme, toggleTheme } = useTheme();
  const initials =
    userName.split(" ").filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "U";

  return (
    <header className="navbar">
      <div className="row">
        <button className="btn btn-ghost btn-icon menu-btn" onClick={onMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>
        <span className="navbar-greeting">
          Hello, <strong>{userName.split(" ")[0]}</strong>
        </span>
      </div>
      <div className="row">
        <button
          className="btn btn-ghost btn-icon"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <div className="user-chip">
          <span className="avatar" aria-hidden="true">{initials}</span>
          <span className="user-name">{userName}</span>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={onLogout}>
          <LogOut size={14} /> Log out
        </button>
      </div>
    </header>
  );
}
