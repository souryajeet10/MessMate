import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getDayMenu, getMealStatus } from "../utils/menuUtils";
import { DAY_ORDER, MEAL_ORDER } from "../data/menuData";
import { useMenuOverrides } from "../hooks/useMenuOverrides";
import MealCard from "./MealCard";
import NoMenuBanner from "./NoMenuBanner";
import { useSiteClock } from "../hooks/useSiteClock";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarView() {
  const { now: today } = useSiteClock();
  const [selectedDate, setSelectedDate] = useState(today);
  const { overrides } = useMenuOverrides();
  const dateStripRef = useRef(null);
  const selectedDateRef = useRef(null);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const datesList = Array.from(
    { length: daysInMonth },
    (_, index) => new Date(monthStart.getFullYear(), monthStart.getMonth(), index + 1),
  );
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();
  const todayKey = `${todayYear}-${todayMonth}-${todayDay}`;
  const todayStart = new Date(todayYear, todayMonth, todayDay);
  const selectedDateKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;

  useEffect(() => {
    setSelectedDate((current) => (
      current.getFullYear() === todayYear && current.getMonth() === todayMonth
        ? current
        : new Date(todayYear, todayMonth, todayDay)
    ));
  }, [todayYear, todayMonth, todayDay]);

  useEffect(() => {
    const strip = dateStripRef.current;
    const selected = selectedDateRef.current;
    if (!strip || !selected) return;

    const stripBounds = strip.getBoundingClientRect();
    const selectedBounds = selected.getBoundingClientRect();
    const selectedOffset = selectedBounds.left - stripBounds.left;
    strip.scrollTo({
      left: strip.scrollLeft + selectedOffset - (strip.clientWidth - selectedBounds.width) / 2,
      behavior: "smooth",
    });
  }, [selectedDateKey, todayKey]);

  const scrollDateStrip = (direction) => {
    dateStripRef.current?.scrollBy({
      left: direction * dateStripRef.current.clientWidth * 0.8,
      behavior: "smooth",
    });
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
        {!isToday && (
          <button
            type="button"
            className="messit-today-button"
            onClick={() => setSelectedDate(today)}
          >
            Today
          </button>
        )}
      </div>

      {/* Date Pill Carousel Strip */}
      <div className="messit-date-carousel">
        <button
          type="button"
          className="messit-nav-arrow"
          onClick={() => scrollDateStrip(-1)}
          aria-label="Previous days"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="messit-date-pills" ref={dateStripRef}>
          {datesList.map((dateObj) => {
            const isSelected =
              dateObj.getDate() === selectedDate.getDate() &&
              dateObj.getMonth() === selectedDate.getMonth() &&
              dateObj.getFullYear() === selectedDate.getFullYear();
            const dayName = DAY_NAMES_SHORT[dateObj.getDay()];
            const isDateToday =
              dateObj.getDate() === todayDay &&
              dateObj.getMonth() === todayMonth &&
              dateObj.getFullYear() === todayYear;
            const isPast = dateObj < todayStart;

            return (
              <button
                type="button"
                key={dateObj.toISOString()}
                ref={isSelected ? selectedDateRef : null}
                className={`messit-date-pill ${isSelected ? "selected" : ""} ${isPast ? "is-past" : ""}`}
                onClick={() => setSelectedDate(dateObj)}
                aria-pressed={isSelected}
                aria-label={`${dateObj.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${isDateToday ? ", today" : ""}`}
              >
                <span className="messit-pill-day">{dayName}</span>
                <span className="messit-pill-num">{dateObj.getDate()}</span>
                <span className="messit-pill-markers" aria-hidden="true">
                  {isDateToday && <span className="messit-pill-today-dot" />}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="messit-nav-arrow"
          onClick={() => scrollDateStrip(1)}
          aria-label="Next days"
        >
          <ChevronRight size={20} />
        </button>
      </div>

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
                    showStatus={isToday}
                    index={i}
                  />
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
