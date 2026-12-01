import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { getMenuOverrideKey, getMenuForDate } from "../data/menuData.js";

const writes = [];
const bulkWrites = [];
mock.module("../services/firebase.js", { namedExports: { db: {} } });
mock.module("firebase/database", { namedExports: {
  ref: (_db, path) => path,
  set: async (path, data) => { writes.push({ path, data }); },
  update: async (path, data) => { bulkWrites.push({ path, data }); },
  remove: async () => {},
} });
const cache = new Map();
globalThis.localStorage = {
  getItem: (key) => cache.get(key) ?? null,
  setItem: (key, value) => cache.set(key, value),
  removeItem: (key) => cache.delete(key),
};
const { getDayMenu, updateDayMenu, setDayConfirmation, updateMenuRotation } = await import("./menuUtils.js");
const date = new Date(2026, 8, 14);

test("September 14 ignores legacy August overrides and shows the published lunch", () => {
  const oldMenu = getMenuForDate(new Date(2026, 7, 10)).Monday;
  const result = getDayMenu("Monday", date, { week_1_and_3_Monday: oldMenu });
  assert.deepEqual(result.lunch.food, ["green-salad", "palak-corn", "paneer-kali-mirch-not-sweet-white-gravy", "masoor-dal-tadka", "jeera-rice", "roti"]);
});

test("manager edits and confirmations use the same month-scoped read/write key", async () => {
  const key = getMenuOverrideKey("Monday", date);
  assert.equal(key, "2026_09_week_1_and_3_Monday");
  const day = structuredClone(getMenuForDate(date).Monday);
  day.lunch.food = ["test-dish"];
  const beforeSave = Date.now();
  await updateDayMenu("Monday", day, date);
  assert.ok(writes.at(-1).data.updatedAt >= beforeSave);
  assert.equal(day.updatedAt, undefined, "saving should not mutate the input menu");
  assert.equal(writes.at(-1).path, `menu_overrides/${key}`);
  assert.deepEqual(getDayMenu("Monday", date).lunch.food, ["test-dish"]);
  await setDayConfirmation("Monday", false, date);
  assert.ok(writes.at(-1).data.updatedAt >= beforeSave);
  assert.equal(getDayMenu("Monday", date).isConfirmed, false);
  assert.equal(writes.at(-1).path, `menu_overrides/${key}`);
  assert.notEqual(getMenuOverrideKey("Monday", new Date(2026, 7, 10)), key);
  assert.notEqual(getMenuOverrideKey("Monday", new Date(2027, 8, 14)), key);
  assert.equal(getMenuOverrideKey("Monday", new Date(2026, 9, 5)), "2026_10_week_2_and_4_Monday");
  assert.equal(getMenuOverrideKey("Monday", new Date(2026, 10, 6)), null);
});

test("Excel menu publication writes all seven day overrides in one update", async () => {
  const publishDate = new Date(2027, 0, 5);
  const rotation = Object.fromEntries(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => [day, {
    isConfirmed: true,
    breakfast: { timing: { start: "6:30 AM", end: "9:00 AM" }, food: ["test-breakfast"], beverages: [] },
    lunch: day === "Sunday" ? null : { timing: { start: "12:00 PM", end: "2:30 PM" }, food: ["test-lunch"], beverages: [] },
    hitea: { timing: { start: "5:30 PM", end: "6:30 PM" }, food: ["test-snack"], beverages: [] },
    dinner: { timing: { start: "8:00 PM", end: "9:30 PM" }, food: ["test-dinner"], beverages: [] },
  }]));

  const count = await updateMenuRotation(publishDate, rotation);
  assert.equal(count, 7);
  assert.equal(bulkWrites.at(-1).path, undefined);
  assert.equal(Object.keys(bulkWrites.at(-1).data).length, 7);
  assert.equal(getDayMenu("Monday", publishDate).breakfast.food[0], "test-breakfast");
  assert.equal(getDayMenu("Sunday", new Date(2027, 0, 10)).lunch, null);
});

test("dinner keeps the published theme when a saved edit only changes dishes", () => {
  const key = getMenuOverrideKey("Monday", date);
  const result = getDayMenu("Monday", date, {
    [key]: { dinner: { food: ["test-dish"] } },
  });
  assert.equal(result.dinner.theme, "Chatkara");
  assert.deepEqual(result.dinner.food, ["test-dish"]);
});

test("a selected package can supply its own dinner theme", () => {
  const key = getMenuOverrideKey("Monday", date);
  const source = getMenuForDate(new Date(2026, 8, 21)).Monday.dinner;
  const result = getDayMenu("Monday", date, { [key]: { dinner: source } });
  assert.equal(result.dinner.theme, source.theme);
});

test("November's new publication ignores saved October fallback dishes", async () => {
  const november = new Date(2026, 10, 23);
  const oldDay = { ...getMenuForDate(new Date(2026, 9, 5)).Monday, isConfirmed: false };
  const staleKey = "2026_11_week_2_and_4_Monday";
  const overrides = { [staleKey]: oldDay };
  cache.set("messmate_menu_overrides_v2", JSON.stringify(overrides));
  const published = getMenuForDate(november).Monday;
  assert.deepEqual(getDayMenu("Monday", november, overrides), published);
  assert.deepEqual(getDayMenu("Monday", november), published);
  assert.notEqual(getMenuOverrideKey("Monday", november), staleKey);
  await setDayConfirmation("Monday", false, november);
  assert.deepEqual(getDayMenu("Monday", november).dinner.food, published.dinner.food);
  assert.equal(getDayMenu("Monday", november).isConfirmed, false);
  const edited = structuredClone(published);
  edited.dinner.food = ["test-dish"];
  await updateDayMenu("Monday", edited, november);
  assert.deepEqual(getDayMenu("Monday", november).dinner.food, ["test-dish"]);
  assert.deepEqual(JSON.parse(cache.get("messmate_menu_overrides_v2"))[staleKey], oldDay);
  cache.clear();
});
