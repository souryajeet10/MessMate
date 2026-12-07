import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import { getDayMenu, getMealStatus } from "../utils/menuUtils";
import { DAY_ORDER, MEAL_ORDER } from "../data/menuData";
import { useMenuOverrides } from "../hooks/useMenuOverrides";
import MealCard from "./MealCard";
import NoMenuBanner from "./NoMenuBanner";
import ShareMenuModal from "./ShareMenuModal";

import { useSiteClock } from "../hooks/useSiteClock";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarView() {
  const { now: today } = useSiteClock();
  const [selectedDate, setSelectedDate] = useState(today);
  const [shareState, setShareState] = useState({ open: false, mode: "meal", mealKey: null });
  const { overrides } = useMenuOverrides();

  // Generate 14-day window around selected date or month
  const [startDateOffset, setStartDateOffset] = useState(-3); // Start 3 days before today

  const datesList = [];
  const baseDate = new Date(today);
  baseDate.setDate(today.getDate() + startDateOffset);

  for (let i = 0; i < 14; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    datesList.push(d);
  }

  const handlePrevDays = () => {
    setStartDateOffset((prev) => prev - 7);
  };

  const handleNextDays = () => {
    setStartDateOffset((prev) => prev + 7);
  };

  // Selected date day name
  const selectedDayName = DAY_ORDER[selectedDate.getDay() === 0 ? 6 : selectedDate.getDay() - 1]; // Convert Sun(0)->Sunday(6)
  const isToday =
    selectedDate.getDate() === today.getDate() &&
    selectedDate.getMonth() === today.getMonth() &&
    selectedDate.getFullYear() === today.getFullYear();

  const dayMenu = getDayMenu(selectedDayName, selectedDate, overrides);

  const formattedMonthYear = `${MONTH_NAMES[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;

  return (
    <div className="weekly-page page-enter">

      {/* Month Year Header matching Messit Web */}
      <div className="messit-calendar-header">
        <h2 className="messit-month-title">{formattedMonthYear}</h2>
      </div>

      {/* Date Pill Carousel Strip */}
      <div className="messit-date-carousel">
        <button
          className="messit-nav-arrow"
          onClick={handlePrevDays}
          aria-label="Previous days"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="messit-date-pills">
          {datesList.map((dateObj) => {
            const isSelected =
              dateObj.getDate() === selectedDate.getDate() &&
              dateObj.getMonth() === selectedDate.getMonth() &&
              dateObj.getFullYear() === selectedDate.getFullYear();
            const dayName = DAY_NAMES_SHORT[dateObj.getDay()];

            return (
              <button
                key={dateObj.toISOString()}
                className={`messit-date-pill ${isSelected ? "selected" : ""}`}
                onClick={() => setSelectedDate(dateObj)}
                aria-pressed={isSelected}
                aria-label={dateObj.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              >
                <span className="messit-pill-day">{dayName}</span>
                <span className="messit-pill-num">{dateObj.getDate()}</span>
              </button>
            );
          })}
        </div>

        <button
          className="messit-nav-arrow"
          onClick={handleNextDays}
          aria-label="Next days"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {dayMenu && (
        <div className="calendar-share-bar">
          <button
            type="button"
            className="share-menu-btn"
            onClick={() => setShareState({ open: true, mode: "meal", mealKey: null })}
            id="calendar-share-menu-btn"
          >
            <Share2 size={15} aria-hidden="true" />
            <span>Share menu</span>
          </button>
        </div>
      )}

      {/* 2x2 Grid Meal Cards */}
      <div className="messit-meals-grid-container">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDate.toISOString()}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="messit-meals-2x2-grid"
          >
            {!dayMenu ? (
              <NoMenuBanner
                date={selectedDate}
                month={selectedDate.toLocaleDateString("en-IN", { month: "long" })}
              />
            ) : (
              MEAL_ORDER.map((mealKey, i) => {
                const mealData = dayMenu[mealKey];
                if (!mealData) return null;
                const status = isToday ? getMealStatus(mealKey, mealData, today) : "upcoming";
                return (
                  <MealCard
                    key={`${selectedDayName}-${mealKey}`}
                    mealKey={mealKey}
                    mealData={mealData}
                    status={status}
                    date={selectedDate}
                    isConfirmed={dayMenu?.isConfirmed ?? false}
                    index={i}
                    onShare={(key) => setShareState({ open: true, mode: "meal", mealKey: key })}
                  />
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <ShareMenuModal
        isOpen={shareState.open}
        onClose={() => setShareState((prev) => ({ ...prev, open: false }))}
        date={selectedDate}
        dayName={selectedDayName}
        dayMenu={dayMenu}
        initialMode={shareState.mode}
        initialMealKey={shareState.mealKey}
      />
    </div>
  );
}
