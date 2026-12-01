import * as XLSX from "xlsx";
import { DAY_ORDER, MEAL_ORDER } from "../data/menuData.js";
import { DISHES_CATALOG } from "../data/dishesCatalog.js";

const DAY_ALIASES = {
  monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
  thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday",
};
const MEAL_ALIASES = {
  breakfast: "breakfast", brunch: "breakfast", lunch: "lunch",
  "hi tea": "hitea", "hi-tea": "hitea", hitea: "hitea", snacks: "hitea", dinner: "dinner",
};
const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim();
const normalize = (value) => clean(value).toLowerCase().replace(/[–—]/g, "-");
const slugify = (value) => normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const catalogNames = new Map(DISHES_CATALOG.map((dish) => [normalize(dish.name), dish.id]));
const toDishId = (name) => catalogNames.get(normalize(name)) || slugify(name);
const timings = {
  breakfast: { start: "6:30 AM", end: "9:00 AM" },
  lunch: { start: "12:00 PM", end: "2:30 PM" },
  hitea: { start: "5:30 PM", end: "6:30 PM" },
  dinner: { start: "8:00 PM", end: "9:30 PM" },
};

function sectionName(value) {
  const key = normalize(value).replace(/[^a-z -]/g, "");
  return MEAL_ALIASES[key] || null;
}

function splitItems(value) {
  return clean(value).split(/\r?\n|\s*[;•]\s*/).map(clean).filter(Boolean);
}

function parseSheet(sheet, sheetName) {
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false, blankrows: false });
  const headerIndex = rows.findIndex((row) => row.map(normalize).some((cell) =>
    DAY_ALIASES[cell] || Object.keys(DAY_ALIASES).some((day) => cell.startsWith(`${day} (`))
  ));
  if (headerIndex < 0) throw new Error(`Sheet “${sheetName}” has no Monday–Sunday header row.`);

  const header = rows[headerIndex].map(normalize);
  const dayColumns = {};
  header.forEach((cell, column) => {
    const day = DAY_ALIASES[cell] || Object.entries(DAY_ALIASES).find(([name]) => cell.startsWith(`${name} (`))?.[1];
    if (day) dayColumns[day] = column;
  });
  const missingDays = DAY_ORDER.filter((day) => dayColumns[day] === undefined);
  if (missingDays.length) throw new Error(`Sheet “${sheetName}” is missing columns: ${missingDays.join(", ")}.`);

  const weeklyMenu = Object.fromEntries(DAY_ORDER.map((day) => [day, {
    isConfirmed: false,
    breakfast: { timing: timings.breakfast, food: [], beverages: [] },
    lunch: { timing: timings.lunch, food: [], beverages: [] },
    hitea: { timing: timings.hitea, food: [], beverages: [] },
    dinner: { timing: timings.dinner, food: [], beverages: [], theme: null },
  }]));
  let currentMeal = null;
  for (const row of rows.slice(headerIndex + 1)) {
    const first = normalize(row[0]);
    const second = normalize(row[1]);
    currentMeal = sectionName(first) || sectionName(second) || currentMeal;
    if (!currentMeal) continue;

    const category = first && !sectionName(first) ? first : second;
    const populatedDays = DAY_ORDER.filter((day) => clean(row[dayColumns[day]])).length;
    const isThemeRow = currentMeal === "dinner" && !category && populatedDays > 1;
    if (!category && !isThemeRow) continue;
    for (const day of DAY_ORDER) {
      const value = clean(row[dayColumns[day]]);
      if (!value) continue;
      if (isThemeRow) {
        weeklyMenu[day].dinner.theme = value;
        continue;
      }
      const items = splitItems(value);
      if (!items.length) continue;
      const meal = weeklyMenu[day][currentMeal];
      if (/beverage|drink/i.test(category)) meal.beverages.push(...items);
      else meal.food.push(...items);
    }
  }

  for (const day of DAY_ORDER) {
    const menu = weeklyMenu[day];
    if (day === "Saturday") {
      menu.breakfast.timing = { start: "7:00 AM", end: "9:30 AM" };
    }
    if (day === "Sunday") {
      menu.breakfast.title = "Sunday Brunch";
      menu.breakfast.timing = { start: "8:00 AM", end: "2:30 PM" };
      menu.breakfast.food.push(...menu.lunch.food);
      menu.breakfast.beverages.push(...menu.lunch.beverages);
    }
    for (const mealKey of MEAL_ORDER) {
      if (!menu[mealKey]) continue;
      menu[mealKey].food = [...new Set(menu[mealKey].food.map(toDishId))];
      menu[mealKey].beverages = [...new Set(menu[mealKey].beverages)];
      if (mealKey !== "dinner") delete menu[mealKey].theme;
      if (!menu[mealKey].food.length && !menu[mealKey].beverages.length) {
        throw new Error(`${day} is missing ${mealKey} items on sheet “${sheetName}”.`);
      }
    }
    if (day === "Sunday") menu.lunch = null;
  }
  return weeklyMenu;
}

export async function readExcelMenu(file) {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  if (!workbook.SheetNames.length) throw new Error("The workbook has no worksheets.");
  return workbook.SheetNames.map((name) => ({ name, menu: parseSheet(workbook.Sheets[name], name) }));
}
