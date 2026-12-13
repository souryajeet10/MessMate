import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, BellOff, X } from "lucide-react";
import { getAuth, signInAnonymously } from "firebase/auth";
import { ref, remove, set } from "firebase/database";
import { db, app } from "../services/firebase";

const MEALS = ["breakfast", "lunch", "hitea", "dinner"];
const STORAGE_KEY = "messmate_meal_reminders_enabled";
const TOKEN_KEY_STORAGE = "messmate_meal_reminder_token_key";
const POPUP_DISMISSED_KEY = "messmate_meal_reminders_popup_dismissed";

function isIOS() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

async function tokenKeyFor(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export default function MealReminders({ variant = "popup" }) {
  const navigate = useNavigate();
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [popupDismissed, setPopupDismissed] = useState(() => {
    if (variant !== "popup") return false;
    // Don't show if already dismissed on this device.
    try {
      if (localStorage.getItem(POPUP_DISMISSED_KEY) === "true") return true;
    } catch {
      // localStorage unavailable; fall through.
    }
    // Don't show if reminders are already on.
    if (localStorage.getItem(STORAGE_KEY) === "true") return true;
    // Don't show if the user has permanently denied notifications.
    if (typeof Notification !== "undefined" && Notification.permission === "denied") return true;
    return false;
  });
  const iosNeedsInstall = isIOS() && !isInstalled();

  useEffect(() => {
    const syncPreference = (event) => {
      if (typeof event.detail?.enabled === "boolean") setEnabled(event.detail.enabled);
      else setEnabled(localStorage.getItem(STORAGE_KEY) === "true");
    };
    window.addEventListener("messmate-meal-reminders-change", syncPreference);
    window.addEventListener("storage", syncPreference);
    return () => {
      window.removeEventListener("messmate-meal-reminders-change", syncPreference);
      window.removeEventListener("storage", syncPreference);
    };
  }, []);

  function saveEnabled(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // Storage unavailable; state still updates in memory.
    }
    setEnabled(value);
    window.dispatchEvent(new CustomEvent("messmate-meal-reminders-change", { detail: { enabled: value } }));
  }

  async function toggleReminders() {
    setBusy(true);
    setMessage("");
    try {
      if (enabled) {
        const auth = getAuth(app);
        const credential = auth.currentUser ? { user: auth.currentUser } : await signInAnonymously(auth);
        const uid = credential.user.uid;
        const key = localStorage.getItem(TOKEN_KEY_STORAGE);
        if (key) await Promise.all(MEALS.map((meal) => remove(ref(db, `meal_reminder_subscriptions/${meal}/${uid}/${key}`))));
        localStorage.removeItem(TOKEN_KEY_STORAGE);
        saveEnabled(false);
        setMessage("Meal reminders are turned off.");
        return;
      }

      if (iosNeedsInstall) {
        setMessage("On iPhone, add MessMate to your Home Screen first, then open it there to turn on reminders.");
        return;
      }
      if (!("Notification" in window) || !("serviceWorker" in navigator)) {
        setMessage("This browser doesn't support push notifications. Try an up-to-date browser, or check its notification settings.");
        return;
      }
      if (!import.meta.env.VITE_FIREBASE_VAPID_KEY) {
        setMessage("Reminders aren't configured yet. Please try again later.");
        return;
      }
      const missingFirebaseConfig = [
        ["appId", app.options.appId],
        ["messagingSenderId", app.options.messagingSenderId],
      ].filter(([, value]) => typeof value !== "string" || !value.trim()).map(([name]) => name);
      if (missingFirebaseConfig.length) {
        console.warn("[MessMate] Meal reminders need Firebase config values:", missingFirebaseConfig.join(", "));
        setMessage("Meal reminders aren't configured correctly yet. Please try again later.");
        return;
      }
      const messagingModule = await import("firebase/messaging");
      if (!(await messagingModule.isSupported())) {
        setMessage("This browser doesn't support push notifications. Try an up-to-date browser, or check its notification settings.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage(permission === "denied"
          ? "Notifications are blocked. Re-enable them in your browser or device settings, then try again."
          : "Notifications weren't enabled. You can turn them on whenever you're ready.");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const expectedWorkerUrl = new URL("/sw.js", window.location.origin).href;
      if (registration.active?.scriptURL !== expectedWorkerUrl) {
        throw new Error("The active service worker is not /sw.js.");
      }
      const auth = getAuth(app);
      const credential = auth.currentUser ? { user: auth.currentUser } : await signInAnonymously(auth);
      const token = await messagingModule.getToken(messagingModule.getMessaging(app), { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY, serviceWorkerRegistration: registration });
      if (!token) throw new Error("No push token was returned.");
      const key = await tokenKeyFor(token);
      await Promise.all(MEALS.map((meal) => set(ref(db, `meal_reminder_subscriptions/${meal}/${credential.user.uid}/${key}`), token)));
      localStorage.setItem(TOKEN_KEY_STORAGE, key);
      saveEnabled(true);
      setMessage("You're all set for friendly meal-time nudges.");
    } catch (error) {
      console.error("Meal reminder preference could not be saved:", error);
      setMessage("We couldn't update reminders just now. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const helpLink = <a href="/?install-guide=ios">Open the Home Screen install guide</a>;
  const toggle = (
    <button className={`meal-reminders-toggle${enabled ? " is-on" : ""}`} type="button" role="switch" aria-checked={enabled} aria-label="Meal reminders" disabled={busy} onClick={toggleReminders}>
      <span className="meal-reminders-toggle-label">{busy ? "Saving…" : enabled ? "On" : "Off"}</span>
      <span className="meal-reminders-switch-track" aria-hidden="true"><span className="meal-reminders-switch-knob" /></span>
    </button>
  );

  if (variant === "page") {
    return (
      <main className="meal-reminders-page page-enter">
        <header className="meal-reminders-page-header">
          <button type="button" className="meal-reminders-back" onClick={() => navigate(window.history.state?.idx > 0 ? -1 : "/")}>
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="meal-reminders-page-eyebrow">A LITTLE NUDGE, RIGHT ON TIME</span>
          <h1>Meal reminders</h1>
          <p>Get a friendly reminder for every meal, so you never miss one.</p>
        </header>
        <section className="meal-reminders meal-reminders-page-toggle" aria-labelledby="meal-reminders-title">
          <div className="meal-reminders-copy">
            <div className="meal-reminders-icon" aria-hidden="true">{enabled ? <Bell size={18} /> : <BellOff size={18} />}</div>
            <div>
              <h2 id="meal-reminders-title">Remind me about every meal</h2>
              <p>One short notification for breakfast, lunch, Hi-Tea and dinner. Permission is requested only when you turn this on.</p>
              {iosNeedsInstall && <p className="meal-reminders-hint">On iPhone, web push works from an installed Home Screen app (iOS 16.4+). {helpLink}.</p>}
            </div>
          </div>
          {toggle}
          {message && <p className="meal-reminders-message" role="status">{message} {message.includes("Home Screen first") && helpLink}</p>}
        </section>
      </main>
    );
  }

  if (popupDismissed) return null;

  return (
    <section className="meal-reminders meal-reminders-popup" aria-labelledby="meal-reminders-title">
      <button
        type="button"
        className="meal-reminders-close"
        aria-label="Dismiss meal reminders popup"
        title="Dismiss"
        onClick={() => {
          try {
            localStorage.setItem(POPUP_DISMISSED_KEY, "true");
          } catch {
            // If storage is unavailable, still hide for this session.
          }
          setPopupDismissed(true);
        }}
      >
        <X size={16} />
      </button>
      <div className="meal-reminders-copy">
        <div className="meal-reminders-icon" aria-hidden="true">{enabled ? <Bell size={18} /> : <BellOff size={18} />}</div>
        <div>
          <h2 id="meal-reminders-title">Meal reminders</h2>
          <p>Get a friendly reminder for every meal, so you never miss one.</p>
          {iosNeedsInstall && <p className="meal-reminders-hint">On iPhone, web push works from an installed Home Screen app (iOS 16.4+). {helpLink}.</p>}
        </div>
      </div>
      {toggle}
      {message && <p className="meal-reminders-message" role="status">{message} {message.includes("Home Screen first") && helpLink}</p>}
    </section>
  );
}
