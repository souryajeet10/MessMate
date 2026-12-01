import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import WelcomeScreen from "./components/WelcomeScreen";
import TodayPage from "./pages/TodayPage";
import CalendarView from "./components/CalendarView";

import Sidebar from "./components/Sidebar";
import BottomNav from "./components/BottomNav";
import DesktopNav from "./components/DesktopNav";
import AdminPanel from "./components/AdminPanel";
import Footer from "./components/Footer";
import InstallPrompt from "./components/InstallPrompt";
import { Analytics } from "@vercel/analytics/react";
import SiteClockProvider from "./context/SiteClockProvider";

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hasWelcomed, setHasWelcomed] = useState(() => {
    return localStorage.getItem("messmate_welcomed") === "true";
  });
  const location = useLocation();

  const handleWelcomeComplete = () => {
    localStorage.setItem("messmate_welcomed", "true");
    setHasWelcomed(true);
  };

  // Keep welcome state in sync when it changes in another browser tab.
  useEffect(() => {
    const checkWelcome = () => {
      setHasWelcomed(localStorage.getItem("messmate_welcomed") === "true");
    };
    window.addEventListener("storage", checkWelcome);
    checkWelcome();
    return () => window.removeEventListener("storage", checkWelcome);
  }, []);

  const isWelcomePage = location.pathname === "/welcome";
  const isAdminPage = location.pathname === "/admin";

  return (
    <div className={`app-layout${location.pathname === "/" ? " app-layout-home" : ""}`}>
      {!isWelcomePage && !isAdminPage && (
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      )}
      {!isWelcomePage && !isAdminPage && hasWelcomed && (
        <DesktopNav onMenuClick={() => setSidebarOpen(true)} />
      )}

      <Routes>
        <Route
          path="/welcome"
          element={<WelcomeScreen onComplete={handleWelcomeComplete} />}
        />
        <Route
          path="/"
          element={
            !hasWelcomed ? (
              <Navigate to="/welcome" replace />
            ) : (
              <TodayPage onMenuClick={() => setSidebarOpen(true)} />
            )
          }
        />
        <Route
          path="/calendar"
          element={
            !hasWelcomed ? (
              <Navigate to="/welcome" replace />
            ) : (
              <CalendarView />
            )
          }
        />
        <Route path="/weekly" element={<Navigate to="/calendar" replace />} />

        <Route path="/admin" element={<AdminPanel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!isWelcomePage && !isAdminPage && <Footer />}
      {!isWelcomePage && !isAdminPage && hasWelcomed && <BottomNav />}
      {/* Keep install listeners mounted through welcome and route changes. */}
      <InstallPrompt />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <SiteClockProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
        <Analytics />
      </SiteClockProvider>
    </ThemeProvider>
  );
}
