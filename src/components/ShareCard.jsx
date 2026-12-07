import { forwardRef, useEffect, useState } from "react";
import { CheckCircle, AlertCircle, Clock } from "lucide-react";
import { MEAL_ORDER, MEAL_NAMES, MEAL_ICONS } from "../data/menuData";
import { getDishName } from "../data/dishesCatalog";

let cachedLogoDataUrl = null;
let logoPromise = null;

function getInlineLogoDataUrl() {
  if (cachedLogoDataUrl) return Promise.resolve(cachedLogoDataUrl);
  if (logoPromise) return logoPromise;

  logoPromise = fetch("/messmate-logo.png")
    .then((res) => (res.ok ? res.blob() : null))
    .then(
      (blob) =>
        new Promise((resolve) => {
          if (!blob) {
            resolve("/messmate-logo.png");
            return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
            cachedLogoDataUrl = typeof reader.result === "string" ? reader.result : "/messmate-logo.png";
            resolve(cachedLogoDataUrl);
          };
          reader.onerror = () => resolve("/messmate-logo.png");
          reader.readAsDataURL(blob);
        })
    )
    .catch(() => "/messmate-logo.png");

  return logoPromise;
}

function resolveDishItem(rawItem, mealData) {
  if (rawItem && typeof rawItem === "object") {
    const name = rawItem.name || getDishName(rawItem.id || "");
    const diet = rawItem.diet || (typeof rawItem.isVeg === "boolean" ? (rawItem.isVeg ? "veg" : "non-veg") : null);
    return { name, diet };
  }
  const name = getDishName(rawItem);
  const vegMap = mealData?.dietMap || null;
  const diet = vegMap && rawItem in vegMap ? vegMap[rawItem] : null;
  return { name, diet };
}

const MEAL_ACCENT_COLORS = {
  breakfast: "#F59E0B",
  lunch: "#EF4444",
  hitea: "#F59E0B",
  dinner: "#8B5CF6",
};

const ShareCard = forwardRef(function ShareCard(
  { date, dayMenu, isToday = false, mode = "day", mealKey = null },
  ref
) {
  const [logoSrc, setLogoSrc] = useState(() => cachedLogoDataUrl || "/messmate-logo.png");

  useEffect(() => {
    let active = true;
    if (!cachedLogoDataUrl) {
      getInlineLogoDataUrl().then((url) => {
        if (active && url) setLogoSrc(url);
      });
    }
    return () => {
      active = false;
    };
  }, []);

  if (!dayMenu || !date) return null;

  const isConfirmed = dayMenu?.isConfirmed ?? true;
  const shortDate = date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  const mealsToRender =
    mode === "meal" && mealKey && dayMenu[mealKey]
      ? [{ key: mealKey, data: dayMenu[mealKey] }]
      : MEAL_ORDER.map((key) => (dayMenu[key] ? { key, data: dayMenu[key] } : null)).filter(Boolean);

  const isSingleMeal = mode === "meal" && mealsToRender.length === 1;
  const singleMealTitle = isSingleMeal
    ? mealsToRender[0].data?.title || MEAL_NAMES[mealsToRender[0].key]
    : null;
  const eyebrowText = isSingleMeal
    ? isToday
      ? `Today's ${singleMealTitle}`
      : `${singleMealTitle} Menu`
    : isToday
    ? "Today's Menu"
    : "Daily Mess Menu";

  return (
    <div className="share-card-stage" aria-hidden="true">
      <div
        ref={ref}
        className={`share-card-canvas ${isSingleMeal ? "is-single-meal" : "is-full-day"}`}
      >
        <div className="share-card-glow share-card-glow-peach" />
        <div className="share-card-glow share-card-glow-blue" />
        <div className="share-card-glow share-card-glow-lavender" />
        <div className="share-card-glow share-card-glow-gold" />

        <header className="share-card-header">
          <div className="share-card-brand-row">
            <div className="share-card-brand">
              <img className="share-card-logo" src={logoSrc} alt="" />
              <span className="share-card-brand-name">
                MESSMATE <span className="share-card-brand-at">@ UH</span>
              </span>
            </div>
            <span className="share-card-campus-pill">United Homes • KU Campus</span>
          </div>

          <div className="share-card-title-row">
            <div>
              <p className="share-card-kicker">{eyebrowText}</p>
              <h1 className="share-card-date">{shortDate}</h1>
            </div>
            <span className={`share-card-status-pill ${isConfirmed ? "confirmed" : "planned"}`}>
              {isConfirmed ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
              <span>{isConfirmed ? "Confirmed Menu" : "Planned Menu"}</span>
            </span>
          </div>
        </header>

        <div className="share-card-meals">
          {mealsToRender.map(({ key, data }) => {
            const title = data?.title || MEAL_NAMES[key] || key.toUpperCase();
            const emoji = MEAL_ICONS[key] || "🍽️";
            const foodItems = (data?.food || []).map((item) => resolveDishItem(item, data)).filter((i) => i.name);
            const bevItems = (data?.beverages || [])
              .map((b) => (typeof b === "string" ? { name: b, diet: null } : resolveDishItem(b, data)))
              .filter((i) => i.name);

            return (
              <section
                key={key}
                className="share-card-meal-box"
                style={{ borderLeftColor: MEAL_ACCENT_COLORS[key] || "#e96322" }}
              >
                <div className="share-card-meal-top">
                  <div className="share-card-meal-heading">
                    <h2 className="share-card-meal-title">{title}</h2>
                    {data.timing?.start && data.timing?.end && (
                      <span className="share-card-meal-time">
                        <Clock size={isSingleMeal ? 22 : 17} />
                        <span>
                          {data.timing.start} to {data.timing.end}
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="share-card-meal-right">
                    <span className="share-card-meal-emoji">{emoji}</span>
                  </div>
                </div>

                {data.theme && <p className="share-card-meal-theme">Theme: {data.theme}</p>}

                {foodItems.length > 0 && (
                  <div className="share-card-group">
                    <span className="share-card-group-label">FOOD</span>
                    <div className="share-card-chips">
                      {foodItems.map((item, idx) => (
                        <span key={`${key}-food-${idx}`} className="share-card-chip">
                          {item.diet && (
                            <span
                              className={`share-card-diet-dot ${item.diet === "non-veg" ? "non-veg" : "veg"}`}
                            />
                          )}
                          <span>{item.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {bevItems.length > 0 && (
                  <div className="share-card-group">
                    <span className="share-card-group-label">BEVERAGES</span>
                    <div className="share-card-chips">
                      {bevItems.map((item, idx) => (
                        <span key={`${key}-bev-${idx}`} className="share-card-chip share-card-chip-bev">
                          {item.diet && (
                            <span
                              className={`share-card-diet-dot ${item.diet === "non-veg" ? "non-veg" : "veg"}`}
                            />
                          )}
                          <span>{item.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <footer className="share-card-footer">
          <div className="share-card-footer-cta">
            <span className="share-card-footer-label">Check live menu →</span>
            <span className="share-card-footer-link">messmate-uh.vercel.app</span>
          </div>
          <span className="share-card-footer-credit">
            Made by <strong>Souryajeet</strong>
          </span>
        </footer>
      </div>
    </div>
  );
});

export default ShareCard;
