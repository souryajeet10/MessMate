import { useState, useCallback } from "react";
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
import MealReminders from "./components/MealReminders";
import { Analytics } from "@vercel/analytics/react";
import SiteClockProvider from "./context/SiteClockProvider";

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const handleWelcomeComplete = useCallback(() => {
    localStorage.setItem("messmate_welcomed", "true");
  }, []);

  const isWelcomePage = location.pathname === "/welcome";
  const isAdminPage = location.pathname === "/admin";

  return (
    <div className={`app-layout${location.pathname === "/" ? " app-layout-home" : ""}`}>
      {!isWelcomePage && !isAdminPage && (
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      )}
      {!isWelcomePage && !isAdminPage && (
        <DesktopNav onMenuClick={() => setSidebarOpen(true)} />
      )}

      <Routes>
        <Route
          path="/welcome"
          element={<WelcomeScreen onComplete={handleWelcomeComplete} />}
        />
        <Route
          path="/"
          element={<TodayPage onMenuClick={() => setSidebarOpen(true)} />}
        />
        <Route
          path="/calendar"
          element={<CalendarView />}
        />
        <Route path="/reminders" element={<MealReminders variant="page" />} />
        <Route path="/weekly" element={<Navigate to="/calendar" replace />} />

        <Route path="/admin" element={<AdminPanel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!isWelcomePage && !isAdminPage && <Footer />}
      {!isWelcomePage && !isAdminPage && <BottomNav />}
      {!isWelcomePage && !isAdminPage && <MealReminders />}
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
