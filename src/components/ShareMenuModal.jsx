import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Share2, X } from "lucide-react";
import { MEAL_NAMES, MEAL_ORDER } from "../data/menuData";
import ShareCard from "./ShareCard";
import { useShareImage } from "../hooks/useShareImage";

export default function ShareMenuModal({
  isOpen,
  onClose,
  date,
  dayName,
  dayMenu,
  isToday = false,
  initialMode = "meal",
  initialMealKey = null,
}) {
  const availableMeals = dayMenu
    ? MEAL_ORDER.filter((key) => Boolean(dayMenu[key]))
    : [];
  const defaultMealKey =
    (initialMealKey && dayMenu?.[initialMealKey] ? initialMealKey : null) ||
    availableMeals[0] ||
    null;

  const [mode, setMode] = useState(initialMode === "day" || !defaultMealKey ? "day" : "meal");
  const [selectedMealKey, setSelectedMealKey] = useState(defaultMealKey);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode === "day" || !defaultMealKey ? "day" : "meal");
    setSelectedMealKey(defaultMealKey);
  }, [isOpen, initialMode, defaultMealKey]);

  const activeMealKey = selectedMealKey && dayMenu?.[selectedMealKey] ? selectedMealKey : defaultMealKey;
  const activeMealTitle = activeMealKey
    ? dayMenu?.[activeMealKey]?.title || MEAL_NAMES[activeMealKey] || activeMealKey
    : "";
  // getDayMenu may return a fresh merged object on each parent render (the
  // page clock updates every second). Regenerate only when menu content changes.
  const dayMenuSignature = JSON.stringify(dayMenu);

  const {
    generating,
    previewUrl,
    error,
    toast,
    dismissToast,
    generateImage,
    clearPreview,
    shareImage,
    copyImage,
    downloadImage,
    canNativeShare,
    canCopyImage,
  } = useShareImage({
    cardRef,
    date,
    mode,
    mealTitle: activeMealTitle,
  });

  useEffect(() => {
    if (!isOpen || !dayMenu) {
      clearPreview();
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      generateImage();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, dayMenuSignature, mode, activeMealKey, generateImage, clearPreview]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const toastPortal = toast
    ? createPortal(
      <div
        className={`share-toast ${toast.type === "error" ? "is-error" : "is-success"}`}
        role="status"
        aria-live="polite"
        onClick={dismissToast}
      >
        {toast.message}
      </div>,
      document.body
    )
    : null;

  if (!isOpen) return toastPortal;

  return (
    <>
      {toastPortal}
      {createPortal(
        <div
          className="share-sheet-overlay"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Share menu options"
        >
          <ShareCard
            ref={cardRef}
            date={date}
            dayName={dayName}
            dayMenu={dayMenu}
            isToday={isToday}
            mode={mode}
            mealKey={activeMealKey}
          />

          <div className="share-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="share-sheet-handle" aria-hidden="true" />

            <div className="share-sheet-header">
              <div>
                <h2 className="share-sheet-title">Share Menu</h2>
                <p className="share-sheet-subtitle">Send a clean menu card to WhatsApp groups</p>
              </div>
              <button
                type="button"
                className="share-sheet-close"
                onClick={onClose}
                aria-label="Close share sheet"
              >
                <X size={20} />
              </button>
            </div>

            <div className="share-sheet-options" role="radiogroup" aria-label="Share format">
              <button
                type="button"
                role="radio"
                aria-checked={mode === "meal"}
                className={`share-option-btn ${mode === "meal" ? "active" : ""}`}
                onClick={() => setMode("meal")}
                disabled={!activeMealKey}
                id="share-option-this-meal"
              >
                Share this meal{activeMealTitle ? ` (${activeMealTitle})` : ""}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "day"}
                className={`share-option-btn ${mode === "day" ? "active" : ""}`}
                onClick={() => setMode("day")}
                id="share-option-full-day"
              >
                Share full meal
              </button>
            </div>

            {mode === "meal" && availableMeals.length > 1 && (
              <div className="share-meal-selector" aria-label="Select meal to share">
                {availableMeals.map((key) => {
                  const label = dayMenu?.[key]?.title || MEAL_NAMES[key] || key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`share-meal-pill ${activeMealKey === key ? "active" : ""}`}
                      onClick={() => setSelectedMealKey(key)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="share-sheet-preview">
              {error ? (
                <p className="share-sheet-status share-sheet-error">{error}</p>
              ) : previewUrl ? (
                <img src={previewUrl} alt="Generated WhatsApp menu card preview" className="share-sheet-img" />
              ) : (
                <p className="share-sheet-status">Creating image...</p>
              )}
            </div>

            <div className="share-sheet-actions">
              <button
                type="button"
                className="share-action-btn share-action-primary"
                onClick={shareImage}
                disabled={generating || !previewUrl}
                id="share-primary-action-btn"
              >
                {canNativeShare ? <Share2 size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
                <span>
                  {generating
                    ? "Creating image..."
                    : canNativeShare
                      ? "Share to WhatsApp"
                      : "Download PNG"}
                </span>
              </button>

              {canCopyImage && (
                <button
                  type="button"
                  className="share-action-btn"
                  onClick={copyImage}
                  disabled={generating || !previewUrl}
                  id="share-copy-image-btn"
                >
                  <Copy size={17} aria-hidden="true" />
                  <span>Copy image</span>
                </button>
              )}

              {canNativeShare && (
                <button
                  type="button"
                  className="share-action-btn"
                  onClick={downloadImage}
                  disabled={generating || !previewUrl}
                  aria-label="Download PNG"
                >
                  <Download size={17} aria-hidden="true" />
                  <span>Save</span>
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
