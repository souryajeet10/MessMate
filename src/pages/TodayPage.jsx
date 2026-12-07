import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getDayMenu, getTodayName, getMealStatus } from "../utils/menuUtils";
import { MEAL_ORDER } from "../data/menuData";
import { useMenuOverrides } from "../hooks/useMenuOverrides";
import Header from "../components/Header";
import Brand from "../components/Brand";
import MealCard from "../components/MealCard";
import NoMenuBanner from "../components/NoMenuBanner";
import ShareMenuModal from "../components/ShareMenuModal";
import { useSiteClock } from "../hooks/useSiteClock";
import "./TodayPage.css";

// Change this public date only when the site owner explicitly requests it.
// Admin saves and the current clock must not update this label automatically.
const MENU_LAST_UPDATED = "7 Dec 2026";

export default function TodayPage({ onMenuClick }) {
  const navigate = useNavigate();
  const { now: today } = useSiteClock();

  const [dayOffset, setDayOffset] = useState(0);
  const [shareState, setShareState] = useState({ open: false, mode: "meal", mealKey: null });
  const { overrides } = useMenuOverrides();

  // Reset scroll to top on mount
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Compute the selected date based on offset
  const selectedDate = new Date(today);
  selectedDate.setDate(today.getDate() + dayOffset);

  const selectedDayName = getTodayName(selectedDate);
  const dayMenu = getDayMenu(selectedDayName, selectedDate, overrides);
  const menuLastUpdated = dayMenu?.updatedAt
    ? new Date(dayMenu.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : MENU_LAST_UPDATED;
  const isToday = dayOffset === 0;

  const formattedDate = selectedDate.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const compactDate = selectedDate.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const goPrev = () => setDayOffset((prev) => prev - 1);
  const goNext = () => setDayOffset((prev) => prev + 1);
  const goToday = () => setDayOffset(0);

  // Separate serving meal from the rest
  const allMeals = dayMenu
    ? MEAL_ORDER.map((mealKey) => {
        const mealData = dayMenu[mealKey];
        const status = isToday ? getMealStatus(mealKey, mealData, today) : "upcoming";
        return { mealKey, mealData, status };
      }).filter((m) => m.mealData)
    : [];

  const servingMeal = isToday ? allMeals.find((m) => m.status === "serving") : null;
  const otherMeals = isToday
    ? allMeals.filter((m) => m.status !== "serving")
    : allMeals;

  // Sort other meals: upcoming first, then ended
  const statusPriority = { upcoming: 0, ended: 1 };
  if (isToday) {
    otherMeals.sort((a, b) => (statusPriority[a.status] ?? 2) - (statusPriority[b.status] ?? 2));
  }

  const defaultMealKey = servingMeal?.mealKey || otherMeals[0]?.mealKey || allMeals[0]?.mealKey || null;
  const openShareSheet = (mode = "meal", mealKey = defaultMealKey) => {
    setShareState({ open: true, mode, mealKey });
  };
  const closeShareSheet = () => {
    setShareState((prev) => ({ ...prev, open: false }));
  };

  return (
    <div className="today-page page-enter">
      <Header onMenuClick={onMenuClick} formattedDate={formattedDate} />

      {/* Date display (mobile only) */}
      <div className="today-date-strip">
        <span className="today-date-text">{formattedDate}</span>
      </div>

      {/* Main Grid Wrapper for Desktop */}
      <main className={`today-main-layout ${servingMeal ? "has-serving" : "no-serving"}`}>
        {/* Left Column: Currently Serving Meal Card */}
        {servingMeal && (
          <section className="today-primary-col" aria-label="Currently Serving">
            <div className="serving-hero-container">
              <div className="serving-hero-section">
                <p className="serving-hero-label">🟢 Currently Serving</p>
                <MealCard
                  mealKey={servingMeal.mealKey}
                  mealData={servingMeal.mealData}
                  status={servingMeal.status}
                  date={selectedDate}
                  isConfirmed={dayMenu?.isConfirmed ?? true}
                  index={0}
                />
              </div>
            </div>
          </section>
        )}

        {/* Right Column: Other Meals & Navigation */}
        <section className="today-secondary-col" aria-label="Today's Other Meals">
          {/* Section label */}
          <div className="today-label">
            <span className="today-label-text">
              {isToday ? "TODAY'S MENU" : `${selectedDayName.toUpperCase()}'S MENU`}
            </span>
            <div className="today-label-nav">
              <button
                type="button"
                className="today-nav-icon-btn"
                onClick={() => navigate("/calendar")}
                aria-label="View calendar"
                id="today-calendar-btn"
                title="Calendar view"
              >
                <Calendar size={17} strokeWidth={1.9} aria-hidden="true" />
              </button>
              <div className="today-date-stepper">
                <button
                  type="button"
                  className="today-nav-icon-btn"
                  onClick={goPrev}
                  aria-label="Previous day"
                  id="today-prev-btn"
                  title="Previous day"
                >
                  <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                </button>
                {isToday ? (
                  <span className="today-stepper-label">{compactDate}</span>
                ) : (
                  <button
                    type="button"
                    className="today-stepper-label is-jumpable"
                    onClick={goToday}
                    aria-label={`${compactDate} — Back to today`}
                    id="today-today-btn"
                    title="Back to today"
                  >
                    {compactDate}
                  </button>
                )}
                <button
                  type="button"
                  className="today-nav-icon-btn"
                  onClick={goNext}
                  aria-label="Next day"
                  id="today-next-btn"
                  title="Next day"
                >
                  <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {dayMenu && (
            <div className="today-menu-info" aria-label="Last menu update">
              <span>Last updated: {menuLastUpdated}</span>
              <button
                type="button"
                className="share-menu-btn"
                onClick={() => openShareSheet("meal", defaultMealKey)}
                id="today-share-menu-btn"
              >
                <Share2 size={14} aria-hidden="true" />
                <span>Share menu</span>
              </button>
            </div>
          )}

          {/* Remaining Meal cards Grid */}
          <div className="meals-container">
            <AnimatePresence mode="wait">
              <motion.div
                className="today-meals-transition"
                key={selectedDate.toDateString()}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
              >
                {!dayMenu ? (
                  <NoMenuBanner
                    date={selectedDate}
                    month={selectedDate.toLocaleDateString("en-IN", { month: "long" })}
                  />
                ) : otherMeals.length > 0 ? (
                  <div className="meals-grid">
                    {otherMeals.map((m, i) => (
                      <MealCard
                        key={m.mealKey}
                        mealKey={m.mealKey}
                        mealData={m.mealData}
                        status={m.status}
                        date={selectedDate}
                        isConfirmed={dayMenu?.isConfirmed ?? true}
                        index={i}
                      />
                    ))}
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </main>

      <div className="brand-watermark" aria-hidden="true">
        <Brand />
      </div>

      <ShareMenuModal
        isOpen={shareState.open}
        onClose={closeShareSheet}
        date={selectedDate}
        dayName={selectedDayName}
        dayMenu={dayMenu}
        isToday={isToday}
        initialMode={shareState.mode}
        initialMealKey={shareState.mealKey}
      />
    </div>
  );
}
