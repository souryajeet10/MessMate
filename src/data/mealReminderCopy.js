// Notification wording lives here so it can be edited without touching delivery logic.
export const MEAL_REMINDER_COPY = {
  breakfast: [
    { title: "Breakfast is calling ☀️", body: "Breakfast is on till 9:00 AM. Come say hello!" },
    { title: "Your morning plot twist 🍽️", body: "The breakfast window closes at 9:00 AM. Swing by!" },
    { title: "A little morning nudge 🌞", body: "Breakfast is here till 9:00 AM. Your day can wait a minute." },
    { title: "Rise, shine, breakfast time ✨", body: "You have till 9:00 AM to make breakfast plans happen." },
  ],
  lunch: [
    { title: "Lecture ended. Lunch hasn't 🍛", body: "It's on till 2:30 PM. Run, don't walk." },
    { title: "Lunch break, best break 😋", body: "Lunch is around till 2:30 PM. Come on over!" },
    { title: "Your afternoon called ☎️", body: "Lunch is waiting till 2:30 PM. Make it a date." },
    { title: "Midday deserves a meal 🌤️", body: "Lunch wraps up at 2:30 PM. There's still time to join." },
  ],
  hitea: [
    { title: "The afternoon plot thickens ☕", body: "Hi-Tea is on till 6:30 PM. Pop by for a pause!" },
    { title: "A tiny tea-time reminder ✨", body: "Hi-Tea stays till 6:30 PM. Your afternoon break awaits." },
    { title: "It's tea o'clock somewhere ☕", body: "Hi-Tea is here till 6:30 PM. Come take five!" },
    { title: "Pause your scroll, sip the day 🌤️", body: "Hi-Tea winds down at 6:30 PM. See you there?" },
  ],
  dinner: [
    { title: "Dinner plans: you + dinner 🍽️", body: "Dinner is on till 9:30 PM. Consider this your invite!" },
    { title: "The evening has entered dinner mode 🌙", body: "Dinner goes till 9:30 PM. Come join the table!" },
    { title: "One last stop before cozy time ✨", body: "Dinner is here till 9:30 PM. Swing by when ready." },
    { title: "Your evening deserves a dinner date 🌙", body: "The dinner window ends at 9:30 PM. There's time to come by." },
  ],
};

export function getMealReminderCopy(meal, date = new Date()) {
  const variants = MEAL_REMINDER_COPY[meal];
  if (!variants?.length) return null;
  const parts = new Intl.DateTimeFormat("en", { timeZone: "Asia/Kolkata", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(date);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const dayOfYear = Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 86400000);
  return variants[(dayOfYear - 1) % variants.length];
}
