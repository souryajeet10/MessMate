import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, CheckCircle, AlertCircle, RotateCcw, Check, ChevronLeft, ChevronRight, Plus, X, Search, Zap, Lock, Eye, EyeOff, Smartphone } from "lucide-react";
import { getDayMenu, updateDayMenu, updateMenuRotation, resetMenuOverrides } from "../utils/menuUtils";
import { DAY_ORDER, MEAL_ORDER, MEAL_NAMES, getMenuRotationKey } from "../data/menuData";
import { DISHES_CATALOG, getDishName } from "../data/dishesCatalog";
import { useMenuOverrides } from "../hooks/useMenuOverrides";
import { getMealPackages, applyMealPackage } from "../utils/mealPackages";
import { useSiteClock } from "../hooks/useSiteClock";
import "./AdminPanel.css";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAY_NAMES_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DISH_CATEGORIES = ["All", "Breakfast", "HI-TEA", "Main Course", "Rice & Biryani", "Breads", "Sweets", "Sides"];

// Passphrase is stored in .env — never hardcoded in source
const ADMIN_PASSPHRASE = import.meta.env.VITE_ADMIN_PASSPHRASE || "";

// ─── Passphrase Gate ──────────────────────────────────────────────────────────

function PassphraseGate({ onUnlock }) {
  const [input, setInput] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input === ADMIN_PASSPHRASE) {
      sessionStorage.setItem("messmate_admin_auth", "true");
      onUnlock();
    } else {
      setError(true);
      setInput("");
      setTimeout(() => setError(false), 2000);
    }
  };

  return (
    <div className="admin-gate-wrap">
      <motion.div
        className="admin-gate-card"
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="admin-gate-icon">
          <Lock size={28} />
        </div>
        <h2 className="admin-gate-title">Manager Access</h2>
        <p className="admin-gate-sub">
          Enter the admin passphrase to manage the mess menu.
          Changes sync instantly to all student devices.
        </p>

        <form onSubmit={handleSubmit} className="admin-gate-form">
          <div className={`admin-gate-input-wrap ${error ? "error" : ""}`}>
            <input
              type={showPass ? "text" : "password"}
              className="admin-gate-input"
              placeholder="Enter passphrase..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoFocus
              id="admin-passphrase-input"
            />
            <button
              type="button"
              className="admin-gate-eye"
              onClick={() => setShowPass((p) => !p)}
              aria-label="Toggle visibility"
            >
              {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p
                className="admin-gate-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                ❌ Incorrect passphrase. Try again.
              </motion.p>
            )}
          </AnimatePresence>

          <button type="submit" className="admin-gate-btn" id="admin-passphrase-submit">
            <Shield size={16} /> Unlock Admin Portal
          </button>
        </form>
      </motion.div>
    </div>
  );
}

// ─── Main Admin Panel ─────────────────────────────────────────────────────────

function MealPackagePicker({ date, mealKey, disabled, onApply }) {
  const packages = getMealPackages(date, mealKey);
  const [selectedId, setSelectedId] = useState("");
  const selected = packages.find((item) => item.id === selectedId);

  return (
    <details className="admin-package-picker">
      <summary>Use a weekly meal package</summary>
      <div className="admin-package-body">
      <label htmlFor="meal-package-select"><strong>Choose a meal package</strong></label>
      <p className="admin-dish-picker-sub">
        Pick a weekly menu package to replace this meal’s dishes and drinks in one step.
      </p>
      <select id="meal-package-select" value={selectedId} disabled={disabled || !packages.length}
        onChange={(event) => setSelectedId(event.target.value)}>
        <option value="">{packages.length ? "Select a day and week…" : "No packages available for this month"}</option>
        {packages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
      {selected && (
        <div className="admin-package-preview">
          <p>{selected.meal.food.map(getDishName).join(" · ")}</p>
          {selected.meal.beverages?.length > 0 && <p>Drinks: {selected.meal.beverages.join(" · ")}</p>}
          {selected.meal.theme && <p>Theme: {selected.meal.theme}</p>}
        </div>
      )}
      <button type="button" className="admin-save-btn" disabled={disabled || !selected}
        onClick={() => onApply(selected.meal)}>
        <Check size={16} /> Apply package to {MEAL_NAMES[mealKey]}
      </button>
      <p className="admin-dish-picker-sub">Applies immediately. Serving times stay the same. You can fine-tune dishes below.</p>
      </div>
    </details>
  );
}

export default function AdminPanel() {
  // Check if already authenticated this session
  const [isAuthed, setIsAuthed] = useState(
    () => sessionStorage.getItem("messmate_admin_auth") === "true"
  );

  if (!isAuthed) {
    return <PassphraseGate onUnlock={() => setIsAuthed(true)} />;
  }

  return <AdminPanelContent />;
}

function AdminPanelContent() {
  const { now: today } = useSiteClock();
  const [selectedDate, setSelectedDate] = useState(today);
  const [startDateOffset, setStartDateOffset] = useState(-3);

  // Live Firebase overrides — reactive to all remote saves
  const { overrides } = useMenuOverrides();

  // Selected day name
  const selectedDayName = DAY_ORDER[selectedDate.getDay() === 0 ? 6 : selectedDate.getDay() - 1];

  // State for the selected day's menu (derived from Firebase overrides)
  const [dayMenu, setDayMenu] = useState(null);
  const resolvedDayMenu = dayMenu ?? getDayMenu(selectedDayName, selectedDate, overrides);
  const [activeMealEdit, setActiveMealEdit] = useState("breakfast");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [dishSearchQuery, setDishSearchQuery] = useState("");
  const [autoSaveToast, setAutoSaveToast] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [excelSheets, setExcelSheets] = useState([]);
  const [selectedExcelSheet, setSelectedExcelSheet] = useState("");
  const [excelError, setExcelError] = useState("");
  const [excelMessage, setExcelMessage] = useState("");
  const [importRotation, setImportRotation] = useState("week_1_and_3");
  const [importConfirmed, setImportConfirmed] = useState(false);

  // Dev tool: reset install state toast
  const [resetInstallToast, setResetInstallToast] = useState(false);

  // Generate 14-day date window for calendar carousel
  const datesList = [];
  const baseDate = new Date(today);
  baseDate.setDate(today.getDate() + startDateOffset);

  for (let i = 0; i < 14; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    datesList.push(d);
  }

  const handleDateSelect = (dateObj) => {
    setSelectedDate(dateObj);
    setDayMenu(null);
    setAutoSaveToast(false);
  };

  const handlePrevDays = () => setStartDateOffset((prev) => prev - 7);
  const handleNextDays = () => setStartDateOffset((prev) => prev + 7);

  // Instant Auto-Save on Confirmation Status Toggle — writes to Firebase
  const handleConfirmationToggle = async () => {
    const current = resolvedDayMenu || { isConfirmed: false };
    const newStatus = !current.isConfirmed;
    const updatedDay = { ...current, isConfirmed: newStatus };
    setDayMenu(updatedDay);
    setIsSaving(true);
    await updateDayMenu(selectedDayName, updatedDay, selectedDate);
    setIsSaving(false);
    triggerAutoSaveToast();
  };

  // Instant Auto-Save on Dish Tap — writes to Firebase
  const handleToggleDishInMeal = async (mealKey, dishId) => {
    const current = resolvedDayMenu || { isConfirmed: true };
    const meal = current[mealKey] || { food: [], beverages: [] };
    const currentFood = meal.food || [];
    let updatedFood;
    if (currentFood.includes(dishId)) {
      updatedFood = currentFood.filter((id) => id !== dishId);
    } else {
      updatedFood = [...currentFood, dishId];
    }

    const updatedDay = {
      ...current,
      [mealKey]: {
        ...meal,
        food: updatedFood,
      },
    };
    setDayMenu(updatedDay);
    setIsSaving(true);
    await updateDayMenu(selectedDayName, updatedDay, selectedDate);
    setIsSaving(false);
    triggerAutoSaveToast();
  };

  const handleApplyPackage = async (sourceMeal) => {
    if (isSaving || !resolvedDayMenu?.[activeMealEdit]) return;
    const updatedDay = applyMealPackage(resolvedDayMenu, activeMealEdit, sourceMeal);
    setDayMenu(updatedDay);
    setIsSaving(true);
    try {
      await updateDayMenu(selectedDayName, updatedDay, selectedDate);
      triggerAutoSaveToast();
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (confirm("Reset all custom menu edits back to default? This will affect ALL devices.")) {
      setIsSaving(true);
      await resetMenuOverrides();
      setIsSaving(false);
      setDayMenu(getDayMenu(selectedDayName, selectedDate, {}));
      triggerAutoSaveToast();
    }
  };

  const handleExcelFile = async (event) => {
    const file = event.target.files?.[0];
    setExcelError("");
    setExcelMessage("");
    setExcelSheets([]);
    setSelectedExcelSheet("");
    if (!file) return;
    try {
      const { readExcelMenu } = await import("../utils/excelMenuImport");
      const sheets = await readExcelMenu(file);
      setExcelSheets(sheets);
      const matching = sheets.find(({ name }) => {
        const normalized = name.toLowerCase().replace(/\s+/g, "");
        return importRotation === "week_1_and_3"
          ? normalized.includes("1") || normalized.includes("odd")
          : normalized.includes("2") || normalized.includes("even");
      });
      setSelectedExcelSheet(matching?.name || sheets[0].name);
    } catch (error) {
      setExcelError(error.message || "Could not read this Excel menu.");
    }
  };

  const handlePublishExcelMenu = async () => {
    const selectedSheet = excelSheets.find(({ name }) => name === selectedExcelSheet);
    if (!selectedSheet || isSaving) return;
    const publishDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    let matchingDate = null;
    for (let day = 1; day <= 31; day += 1) {
      const candidate = new Date(publishDate.getFullYear(), publishDate.getMonth(), day);
      if (candidate.getMonth() === publishDate.getMonth() && getMenuRotationKey(candidate) === importRotation) {
        matchingDate = candidate;
        break;
      }
    }
    if (!matchingDate) {
      setExcelError(`No ${importRotation === "week_1_and_3" ? "Week 1 & 3" : "Week 2 & 4"} dates are available in this month.`);
      return;
    }
    const menu = Object.fromEntries(Object.entries(selectedSheet.menu).map(([day, data]) => [day, {
      ...data,
      isConfirmed: importConfirmed,
    }]));
    setIsSaving(true);
    setExcelError("");
    setExcelMessage("");
    try {
      const count = await updateMenuRotation(matchingDate, menu);
      setDayMenu(null);
      setExcelMessage(`Published ${selectedSheet.name} for ${MONTH_NAMES[publishDate.getMonth()]} ${publishDate.getFullYear()} (${count} days).`);
    } catch (error) {
      setExcelError(error.message || "The menu could not be published. Please check the connection and retry.");
    } finally {
      setIsSaving(false);
    }
  };

  const triggerAutoSaveToast = () => {
    setAutoSaveToast(true);
    setTimeout(() => setAutoSaveToast(false), 1800);
  };

  const formattedMonthYear = `${MONTH_NAMES[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
  const formattedSelectedDate = selectedDate.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  const filteredCatalog = DISHES_CATALOG.filter((dish) => {
    const matchesSearch =
      dish.name.toLowerCase().includes(dishSearchQuery.toLowerCase()) ||
      dish.category.toLowerCase().includes(dishSearchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || dish.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const safeDayMenu = resolvedDayMenu || { isConfirmed: false };
  const selectedFood = safeDayMenu[activeMealEdit]?.food || [];

  return (
    <div className="admin-page page-enter">
      {/* Floating Auto-Save Toast */}
      <AnimatePresence>
        {autoSaveToast && (
          <motion.div
            className="admin-autosave-toast"
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            transition={{ duration: 0.2 }}
          >
            <Zap size={15} fill="#10B981" color="#10B981" />
            <span>Synced to all devices!</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="admin-header">
        <Link to="/" className="admin-back-link"><ChevronLeft size={16} /> Back to today’s menu</Link>
        <div className="admin-badge">
          <Shield size={15} /> Mess Manager Portal
        </div>
        <h1 className="admin-title">Manage the menu</h1>
        <p className="admin-subtitle">
          Choose a date and meal, then apply a weekly menu package or edit individual dishes.
          Edits save automatically.
        </p>
        <p className="admin-save-status" role="status" aria-live="polite">
          {isSaving ? "Saving changes…" : "Changes apply immediately to the selected date"}
        </p>
      </div>

      {/* Month Title */}
      <div className="messit-calendar-header" style={{ margin: "10px 0 14px" }}>
        <h2 className="messit-month-title">{formattedMonthYear}</h2>
      </div>

      {/* Calendar Date Strip */}
      <div className="messit-date-carousel" style={{ marginBottom: "20px" }}>
        <button className="messit-nav-arrow" onClick={handlePrevDays} aria-label="Previous">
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
                onClick={() => handleDateSelect(dateObj)}
                disabled={isSaving}
              >
                <span className="messit-pill-day">{dayName}</span>
                <span className="messit-pill-num">{dateObj.getDate()}</span>
              </button>
            );
          })}
        </div>

        <button className="messit-nav-arrow" onClick={handleNextDays} aria-label="Next">
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Selected Date & Confirmation Status Card */}
      <div className="admin-card">
        <div className="admin-card-row">
          <div>
            <h3 className="admin-card-day">{formattedSelectedDate}</h3>
            <p className="admin-card-sub">
              Menu Status:{" "}
              <strong style={{ color: safeDayMenu.isConfirmed ? "#10B981" : "#F59E0B" }}>
                {safeDayMenu.isConfirmed ? "Confirmed Menu" : "Planned Menu (Subject to change)"}
              </strong>
            </p>
          </div>

          <button
            className={`admin-toggle-switch ${safeDayMenu.isConfirmed ? "confirmed" : "planned"}`}
            onClick={handleConfirmationToggle}
            disabled={isSaving}
            aria-pressed={!!safeDayMenu.isConfirmed}
            aria-label={safeDayMenu.isConfirmed ? "Mark menu as planned" : "Confirm this menu"}
          >
            {safeDayMenu.isConfirmed ? (
              <>
                <CheckCircle size={14} /> Confirmed
              </>
            ) : (
              <>
                <AlertCircle size={14} /> Planned
              </>
            )}
          </button>
        </div>
      </div>

      {/* Meal Slot Tabs for Editing */}
      <div className="admin-meal-tabs">
        {MEAL_ORDER.map((mealKey) => {
          const mealTitle = MEAL_NAMES[mealKey] || mealKey;
          const count = safeDayMenu[mealKey]?.food?.length || 0;

          return (
            <button
              key={mealKey}
              className={`admin-meal-tab ${activeMealEdit === mealKey ? "active" : ""}`}
              onClick={() => setActiveMealEdit(mealKey)}
              disabled={isSaving}
              aria-pressed={activeMealEdit === mealKey}
            >
              <span>{mealTitle}</span>
              <span className="admin-meal-tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Meal Pre-fed Dish Selector */}
      <div className="admin-editor-layout">
      <aside className="admin-selection-panel" aria-label="Selected meal">
      <div className="admin-selection-heading">
        <span className="admin-section-label">Selected meal</span>
        <h2>{MEAL_NAMES[activeMealEdit]}</h2>
        <p>{selectedFood.length} dishes · {formattedSelectedDate}</p>
      </div>
      <MealPackagePicker
        key={`${selectedDate.toDateString()}_${activeMealEdit}`}
        date={selectedDate}
        mealKey={activeMealEdit}
        disabled={isSaving || !safeDayMenu[activeMealEdit]}
        onApply={handleApplyPackage}
      />
      {!safeDayMenu[activeMealEdit] && (
        <p className="admin-dish-picker-sub">This meal is not scheduled on the selected date.</p>
      )}
        {/* Selected Dishes Chips */}
        <div className="admin-selected-dishes-chips">
          {(safeDayMenu[activeMealEdit]?.food || []).map((dishId) => (
            <span key={dishId} className="admin-selected-chip">
              <span>{getDishName(dishId)}</span>
              <button
                type="button"
                onClick={() => handleToggleDishInMeal(activeMealEdit, dishId)}
                aria-label={`Remove ${getDishName(dishId)}`}
                disabled={isSaving}
              >
                <X size={13} />
              </button>
            </span>
          ))}
          {(safeDayMenu[activeMealEdit]?.food || []).length === 0 && (
            <p className="no-dishes-text">No dishes selected for {MEAL_NAMES[activeMealEdit]}. Choose from the dish library to add.</p>
          )}
        </div>
        {!!safeDayMenu[activeMealEdit]?.beverages?.length && (
          <div className="admin-beverages">
            <h3>Beverages</h3>
            <p>{safeDayMenu[activeMealEdit].beverages.join(" · ")}</p>
            <small>Included with the meal package.</small>
          </div>
        )}
      </aside>
      <section className="admin-dish-picker-card" aria-labelledby="admin-catalog-title">
        <div className="admin-dish-picker-header">
          <h2 id="admin-catalog-title">Dish library</h2>
          <p className="admin-dish-picker-sub">Choose a dish to add it. Selected dishes show a checkmark.</p>
        </div>

        <div className="prefed-search-bar">
          <Search size={18} aria-hidden="true" />
          <input type="search" className="prefed-search-input"
            aria-label="Search dish library" placeholder="Search dishes or categories…"
            value={dishSearchQuery} onChange={(e) => setDishSearchQuery(e.target.value)} />
        </div>

        {/* Master Catalog Category Filters & Search */}
        <div className="admin-category-filter-strip">
          {DISH_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`admin-cat-btn ${selectedCategory === cat ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
            >
              {cat}
            </button>
          ))}
        </div>

        <p className="admin-results-count" role="status">{filteredCatalog.length} dishes found</p>
        <div className="prefed-dishes-grid">
          {filteredCatalog.map((dish) => {
            const isSelected = (safeDayMenu[activeMealEdit]?.food || []).includes(dish.id);

            return (
              <button
                key={dish.id}
                className={`prefed-dish-btn ${isSelected ? "selected" : ""}`}
                onClick={() => handleToggleDishInMeal(activeMealEdit, dish.id)}
                type="button"
                disabled={isSaving || !safeDayMenu[activeMealEdit]}
                aria-pressed={isSelected}
              >
                {isSelected ? <Check size={14} color="#0284C7" /> : <Plus size={14} color="var(--text-muted)" />}
                <span><span className="admin-dish-name">{dish.name}</span><small>{dish.category}</small></span>
              </button>
            );
          })}
          {filteredCatalog.length === 0 && (
            <div className="admin-empty-results">
              <Search size={24} />
              <strong>No matching dishes</strong>
              <p>Try a different name or category.</p>
              <button type="button" onClick={() => { setDishSearchQuery(""); setSelectedCategory("All"); }}>Clear filters</button>
            </div>
          )}
        </div>
      </section>
      </div>

      {/* Reset Action */}
      <details className="admin-maintenance">
        <summary>Advanced settings</summary>
      <section className="excel-menu-import" aria-labelledby="excel-import-title">
        <div>
          <h3 id="excel-import-title">Update from Excel</h3>
          <p>Upload the weekly rotation workbook. Review the detected days and meals, then publish to {formattedMonthYear}.</p>
        </div>
        <label className="excel-file-label" htmlFor="excel-menu-file">Choose Excel workbook (.xlsx)</label>
        <input id="excel-menu-file" className="excel-file-input" type="file" accept=".xlsx,.xls,.xlsm" onChange={handleExcelFile} disabled={isSaving} />
        {excelSheets.length > 0 && <div className="excel-import-controls">
          <label>Worksheet
            <select value={selectedExcelSheet} onChange={(event) => setSelectedExcelSheet(event.target.value)} disabled={isSaving}>
              {excelSheets.map(({ name }) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label>Apply this rotation
            <select value={importRotation} onChange={(event) => setImportRotation(event.target.value)} disabled={isSaving}>
              <option value="week_1_and_3">Weeks 1 &amp; 3</option>
              <option value="week_2_and_4">Weeks 2 &amp; 4</option>
            </select>
          </label>
          <label className="excel-confirm-toggle"><input type="checkbox" checked={importConfirmed} onChange={(event) => setImportConfirmed(event.target.checked)} disabled={isSaving} /> Mark as confirmed</label>
        </div>}
        {selectedExcelSheet && <div className="excel-import-preview">
          {DAY_ORDER.map((day) => {
            const dayMenu = excelSheets.find(({ name }) => name === selectedExcelSheet)?.menu[day];
            return <div key={day}><strong>{day}</strong><span>{MEAL_ORDER.map((meal) => `${MEAL_NAMES[meal]} ${dayMenu?.[meal]?.food?.length || 0}`).join(" · ")}</span></div>;
          })}
        </div>}
        {excelError && <p className="excel-import-error" role="alert">{excelError}</p>}
        {excelMessage && <p className="excel-import-success" role="status">{excelMessage}</p>}
        {excelSheets.length > 0 && <button className="admin-save-btn excel-publish-btn" type="button" onClick={handlePublishExcelMenu} disabled={isSaving || !selectedExcelSheet}>
          <Check size={16} /> {isSaving ? "Publishing menu…" : `Publish to ${formattedMonthYear}`}
        </button>}
      </section>
      <div className="admin-actions">
        <div><h3>Reset all menus</h3><p>Remove custom edits for every date on all devices.</p></div>
        <button className="admin-reset-btn" onClick={handleReset} disabled={isSaving}>
          <RotateCcw size={16} /> Reset Menu to Default
        </button>
      </div>

      {/* ── Dev Tools: Reset Install State ─────────────────────────────── */}
      {/* Clears ONLY the two PWA install flags so you can re-test the      */}
      {/* install flow without uninstalling the PWA from your device.        */}
      <div
        className="admin-card"
        style={{ marginTop: "28px", borderTop: "2px dashed var(--border-color, #e5e7eb)", paddingTop: "18px" }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "12px" }}>
          <div className="admin-gate-icon" style={{ minWidth: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Smartphone size={18} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 600 }}>Dev Tools — Reset Install State</h3>
            <p className="admin-card-sub" style={{ marginTop: 4 }}>
              Clears <code>messmate_install_dismissed</code> and{" "}
              <code>messmate_app_installed</code> only. Does not affect any other
              app data or actually uninstall the PWA from your device.
            </p>
          </div>
        </div>

        <AnimatePresence>
          {resetInstallToast && (
            <motion.div
              className="admin-autosave-toast"
              initial={{ opacity: 0, y: -10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              style={{ position: "relative", marginBottom: "10px" }}
            >
              <CheckCircle size={15} color="#10B981" />
              <span>Install state cleared — reload the page to re-test.</span>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          className="admin-reset-btn"
          id="dev-reset-install-state"
          onClick={() => {
            localStorage.removeItem("messmate_install_dismissed");
            localStorage.removeItem("messmate_app_installed");
            setResetInstallToast(true);
            setTimeout(() => setResetInstallToast(false), 3000);
          }}
        >
          <RotateCcw size={16} /> Clear Install Flags
        </button>
      </div>
      </details>
    </div>
  );
}
