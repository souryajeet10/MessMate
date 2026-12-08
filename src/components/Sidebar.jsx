import { NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, UtensilsCrossed, Calendar, Moon, Sun, Share2 } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import Brand from "./Brand";

export default function Sidebar({ isOpen, onClose }) {
  const { theme, toggleTheme } = useTheme();

  const handleShare = async () => {
    const message = "Check today's mess menu on messmate@UH 🍽️";
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: "messmate@UH", text: message, url });
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}`, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      if (error?.name !== "AbortError") console.error("Unable to share MessMate", error);
    }
  };

  const links = [
    { to: "/", icon: <UtensilsCrossed size={20} />, label: "Today's Menu" },
    { to: "/calendar", icon: <Calendar size={20} />, label: "Calendar Menu" },
  ];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="sidebar-overlay open"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <nav className={`sidebar ${isOpen ? "open" : ""}`} id="sidebar">
        <div className="sidebar-brand">
          <Brand />
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close menu"
            id="sidebar-close-btn"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
              onClick={onClose}
              id={`sidebar-link-${link.label.replace(/\s/g, "-").toLowerCase()}`}
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="sidebar-share-section">
          <button type="button" className="sidebar-share" onClick={handleShare}>
            <Share2 size={18} />
            Share app
          </button>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-theme-toggle">
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
              {theme === "dark" ? "Dark Mode" : "Light Mode"}
            </span>
            <div
              className={`theme-switch ${theme === "dark" ? "dark" : ""}`}
              onClick={toggleTheme}
              role="switch"
              aria-checked={theme === "dark"}
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  toggleTheme();
                }
              }}
              id="theme-toggle"
            >
              <div className="theme-switch-knob" />
            </div>
          </div>
          <span className="sidebar-version">v1.3.0</span>
        </div>
      </nav>
    </>
  );
}
