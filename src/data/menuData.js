// MESSMATE Weekly & Monthly Menu Data for Karnavati University
import rawAugustMenu from "./auguyst menu.json" with { type: "json" };
// September 2nd & 4th week menu (flat per-day format from canteen)
import rawSep2And4Menu from "./september_menu_2_4.json" with { type: "json" };
// September 1st & 3rd week menu (flat array format)
import rawSep1And3Menu from "./september_menu_1_3.json" with { type: "json" };
// October 2nd & 4th week menu (flat array format)
import rawOct2And4Menu from "./october_menu_2_4.json" with { type: "json" };
// October 1st & 3rd week menu (flat array format)
import rawOct1And3Menu from "./october_menu_1_3.json" with { type: "json" };
import rawNov1And3Menu from "./november_menu_1_3.json" with { type: "json" };
import rawNov2And4Menu from "./november_menu_2_4.json" with { type: "json" };
import rawDec1And3Menu from "./december_menu_1_3.json" with { type: "json" };
import rawDec2And4Menu from "./december_menu_2_4.json" with { type: "json" };

const DAY_ORDER_LIST = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const defaultTimings = {
  breakfast: { start: "6:30 AM", end: "9:00 AM" },
  lunch: { start: "12:00 PM", end: "2:30 PM" },
  hitea: { start: "5:30 PM", end: "6:30 PM" },
  dinner: { start: "8:00 PM", end: "9:30 PM" },
};

const saturdayTimings = {
  breakfast: { start: "7:00 AM", end: "9:30 AM" },
  lunch: { start: "12:00 PM", end: "2:30 PM" },
  hitea: { start: "5:30 PM", end: "6:30 PM" },
  dinner: { start: "8:00 PM", end: "9:30 PM" },
};

const sundayTimings = {
  breakfast: { start: "8:00 AM", end: "2:30 PM" },
  lunch: null,
  hitea: { start: "5:30 PM", end: "6:30 PM" },
  dinner: { start: "8:00 PM", end: "9:30 PM" },
};

export const slugify = (str) => {
  if (!str) return "";
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
};

function extractItems(val) {
  if (!val) return [];
  if (typeof val === "string") return [val];
  if (Array.isArray(val)) return val;
  if (typeof val === "object") {
    return Object.values(val).filter((v) => typeof v === "string" && v.trim().length > 0);
  }
  return [];
}

function splitBreakfastItems(items) {
  const entries = items.filter((item) => typeof item === "string" && item.trim());
  const milk = /^(?:(?:hot|cold)\s+)?milk\b/i;
  const detox = /^detox\s+water\b/i;
  const teaCoffee = /^(?:tea|coffee)\b/i;
  return {
    food: entries.filter((item) => !milk.test(item.trim()) && !detox.test(item.trim()) && !teaCoffee.test(item.trim())).map(slugify),
    beverages: [
      entries.find((item) => milk.test(item.trim())) || "Milk",
      "Tea",
      "Coffee",
      entries.find((item) => detox.test(item.trim())) || "Detox Water",
    ],
  };
}

export function buildWeeklyMenu(rawWeekData) {
  if (!rawWeekData) return {};
  const menu = {};

  DAY_ORDER_LIST.forEach((day) => {
    const dayTimings =
      day === "Sunday"
        ? sundayTimings
        : day === "Saturday"
        ? saturdayTimings
        : defaultTimings;

    // Breakfast
    const bfObj = rawWeekData.breakfast?.days?.[day];
    const bfItems = extractItems(bfObj);
    const bfDaily = rawWeekData.breakfast?.daily || [];
    const bfFoodRaw = [...bfItems, ...bfDaily];

    // Lunch
    const lunchObj = rawWeekData.lunch?.days?.[day];
    const lunchDrink = lunchObj && lunchObj.drink ? lunchObj.drink : "Buttermilk";
    let lunchFoodRaw = [];
    if (lunchObj && typeof lunchObj === "object") {
      lunchFoodRaw = Object.entries(lunchObj)
        .filter(([k, v]) => k !== "drink" && v && typeof v === "string" && v.trim().length > 0)
        .map(([_, v]) => v);
    }
    const lunchDaily = rawWeekData.lunch?.daily || [];
    lunchFoodRaw = [...lunchFoodRaw, ...lunchDaily];

    // Hi-Tea
    const snackObj = rawWeekData.hi_tea?.days?.[day] || rawWeekData.evening_snacks?.days?.[day];
    const snackFoodRaw = extractItems(snackObj);

    // Dinner
    const dinnerObj = rawWeekData.dinner?.days?.[day];
    const dinnerDrink = dinnerObj && dinnerObj.drink ? dinnerObj.drink : null;
    let dinnerFoodRaw = [];
    if (dinnerObj && typeof dinnerObj === "object") {
      dinnerFoodRaw = Object.entries(dinnerObj)
        .filter(([k, v]) => k !== "drink" && v && typeof v === "string" && v.trim().length > 0)
        .map(([_, v]) => v);
    }
    const dinnerDaily = rawWeekData.dinner?.daily || [];
    dinnerFoodRaw = [...dinnerDaily, ...dinnerFoodRaw];

    menu[day] = {
      isConfirmed: true,
      breakfast: {
        title: day === "Sunday" ? "Sunday Brunch" : "Breakfast",
        timing: dayTimings.breakfast,
        ...splitBreakfastItems(bfFoodRaw),
      },
      lunch: day === "Sunday" ? null : {
        timing: dayTimings.lunch,
        food: (lunchFoodRaw.length > 0 ? lunchFoodRaw : ["Khichdi", "Choice of Salad"]).map(slugify),
        beverages: [lunchDrink].filter(Boolean),
      },
      hitea: {
        timing: dayTimings.hitea,
        food: snackFoodRaw.map(slugify),
        beverages: ["Tea", "Coffee"],
      },
      dinner: {
        timing: dayTimings.dinner,
        food: dinnerFoodRaw.map(slugify),
        beverages: [dinnerDrink].filter(Boolean),
      },
    };
  });

  return menu;
}

/**
 * Builds a weekly menu from the September flat-per-day format:
 * { days: { Monday: { breakfast: {}, lunch: {}, hi_tea: {}, dinner: {} }, ... } }
 */
export function buildFlatDayMenu(rawData) {
  if (!rawData || !rawData.days) return {};
  const menu = {};

  DAY_ORDER_LIST.forEach((day) => {
    const dayTimings =
      day === "Sunday"
        ? sundayTimings
        : day === "Saturday"
        ? saturdayTimings
        : defaultTimings;

    const dayData = rawData.days[day] || {};

    // Breakfast
    const bf = dayData.breakfast || {};
    const bfFoodRaw = [
      bf.mains,
      bf.sides,
      bf.fruits,
      bf.extras,
      ...(Array.isArray(bf.cereals) ? bf.cereals : bf.cereals ? [bf.cereals] : []),
      bf.boiled_sprouts,
      bf.beverages,
      bf.milk,
    ].filter((v) => v && typeof v === "string" && v.trim().length > 0);

    // Lunch
    const lunch = dayData.lunch || {};
    const lunchDrink = lunch.beverage || "Buttermilk";
    const lunchFoodRaw = [
      lunch.salad,
      lunch.dry_veg,
      lunch.curry,
      lunch.dal,
      lunch.rice,
      lunch.breads,
    ].filter((v) => v && typeof v === "string" && v.trim().length > 0);

    // Hi-Tea
    const hiTea = dayData.hi_tea || {};
    const snackFoodRaw = [hiTea.snacks].filter(
      (v) => v && typeof v === "string" && v.trim().length > 0
    );

    // Dinner
    const dinner = dayData.dinner || {};
    const dinnerDrink = dinner.beverage || null;
    const dinnerFoodRaw = [
      dinner.soup,
      dinner.salad_sauces_dips,
      dinner.starters,
      dinner.maincourse,
      dinner.optional_dish,
      dinner.rice_noodles,
      dinner.breads,
      dinner.dessert,
    ].filter((v) => v && typeof v === "string" && v.trim().length > 0);

    menu[day] = {
      isConfirmed: true,
      breakfast: {
        title: day === "Sunday" ? "Sunday Brunch" : "Breakfast",
        timing: dayTimings.breakfast,
        ...splitBreakfastItems(bfFoodRaw),
      },
      lunch: day === "Sunday" ? null : {
        timing: dayTimings.lunch,
        food: (lunchFoodRaw.length > 0 ? lunchFoodRaw : ["Khichdi", "Choice of Salad"]).map(slugify),
        beverages: [lunchDrink].filter(Boolean),
      },
      hitea: {
        timing: dayTimings.hitea,
        food: snackFoodRaw.map(slugify),
        beverages: ["Tea", "Coffee"],
      },
      dinner: {
        title: "Dinner",
        theme: dinner.theme?.trim() || null,
        timing: dayTimings.dinner,
        food: dinnerFoodRaw.map(slugify),
        beverages: [dinnerDrink].filter(Boolean),
      },
    };
  });

  return menu;
}

/**
 * Builds a weekly menu from the flat array format:
 * { days: { Monday: { breakfast: [...], lunch: [...], hi_tea: [...], dinner: [...], dinner_theme: "..." } } }
 */
export function buildArrayDayMenu(rawData) {
  const daysData = rawData?.days || rawData?.menu;
  if (!daysData) return {};
  const menu = {};

  DAY_ORDER_LIST.forEach((day) => {
    const dayTimings =
      day === "Sunday"
        ? sundayTimings
        : day === "Saturday"
        ? saturdayTimings
        : defaultTimings;

    const dayData = daysData[day] || {};

    // Keep source drink details; split food and beverages when building the meal.
    const bfArr = Array.isArray(dayData.breakfast) ? dayData.breakfast : [];
    const bfFoodRaw = bfArr;

    // Lunch
    const lunchArr = Array.isArray(dayData.lunch) ? dayData.lunch : [];
    // last item may be a drink (Buttermilk / Jaljeera / Rasna / Shikanji / Chaas)
    const drinkKeywords = /buttermilk|jaljeera|rasna|shikanji|chaas|chaach|lassi/i;
    const lunchDrinkItem = lunchArr.find((v) => drinkKeywords.test(v));
    const lunchDrink = lunchDrinkItem || "Buttermilk";
    const lunchFoodRaw = lunchArr.filter(
      (v) => v && typeof v === "string" && v.trim().length > 0 && !drinkKeywords.test(v)
    );

    // Hi-Tea
    const hiTeaArr = Array.isArray(dayData.hi_tea) ? dayData.hi_tea : [];
    const snackFoodRaw = hiTeaArr.filter(
      (v) => v && typeof v === "string" && v.trim().length > 0 &&
             !/(tea|coffee)/i.test(v)
    );

    // Dinner
    const dinnerArr = Array.isArray(dayData.dinner) ? dayData.dinner : [];
    const dinnerDrinkKeywords = /ice tea|rasna|jaljeera|chaas|chaach|mint cooler|buttermilk/i;
    const dinnerDrinkItem = dinnerArr.find((v) => dinnerDrinkKeywords.test(v));
    const dinnerDrink = dinnerDrinkItem || null;
    const theme = dayData.dinner_theme || null;
    const dinnerFoodRaw = [
      ...dinnerArr.filter(
        (v) => v && typeof v === "string" && v.trim().length > 0 && v !== dinnerDrinkItem
      ),
    ].filter(Boolean);

    menu[day] = {
      isConfirmed: true,
      breakfast: {
        title: day === "Sunday" ? "Sunday Brunch" : "Breakfast",
        timing: dayTimings.breakfast,
        ...splitBreakfastItems(bfFoodRaw),
      },
      lunch: day === "Sunday" ? null : {
        timing: dayTimings.lunch,
        food: (lunchFoodRaw.length > 0 ? lunchFoodRaw : ["Khichdi", "Choice of Salad"]).map(slugify),
        beverages: [lunchDrink].filter(Boolean),
      },
      hitea: {
        timing: dayTimings.hitea,
        food: snackFoodRaw.map(slugify),
        beverages: ["Tea", "Coffee"],
      },
      dinner: {
        title: "Dinner",
        theme: theme?.trim() || null,
        timing: dayTimings.dinner,
        food: dinnerFoodRaw.map(slugify),
        beverages: [dinnerDrink].filter(Boolean),
      },
    };
  });

  return menu;
}

// December week 1 & 3 menu supplied as nested meal/course objects.
export function buildDecemberMenu(rawData) {
  const daysData = rawData?.menu || {};
  const menu = {};
  const items = (...values) => values.flat(Infinity)
    .filter((value) => typeof value === "string" && value.trim());

  DAY_ORDER_LIST.forEach((day) => {
    const dayTimings = day === "Sunday" ? sundayTimings : day === "Saturday" ? saturdayTimings : defaultTimings;
    const source = daysData[day.toLowerCase()] || {};
    const brunch = source.brunch || source.breakfast || {};
    const breakfastFood = items(brunch.mains, brunch.sides, brunch.fruits, brunch.extras, brunch.beverages);
    if (day === "Sunday") breakfastFood.push(...items(source.lunch?.main));

    const lunch = source.lunch || {};
    const lunchFood = items(lunch.salad, lunch.dry_veg, lunch.curry, lunch.dal, lunch.rice, lunch.breads);
    if (day === "Sunday") lunchFood.push(...items(lunch.main));

    const hiTea = lunch.hi_tea || {};
    const dinner = source.dinner || {};
    const dinnerFood = items(
      dinner.soup, dinner.salad_sauces_dips, dinner.starters, dinner.maincourse,
      dinner.rice_noodles, dinner.breads, dinner.extras, dinner.dessert
    );

    menu[day] = {
      isConfirmed: true,
      breakfast: {
        title: day === "Sunday" ? "Sunday Brunch" : "Breakfast",
        timing: dayTimings.breakfast,
        ...splitBreakfastItems(breakfastFood),
      },
      lunch: day === "Sunday" ? null : {
        timing: dayTimings.lunch,
        food: (lunchFood.length ? lunchFood : ["Khichdi", "Choice of Salad"]).map(slugify),
        beverages: items(lunch.beverage),
      },
      hitea: {
        timing: dayTimings.hitea,
        food: items(hiTea.snacks).map(slugify),
        beverages: items(hiTea.beverages).length ? items(hiTea.beverages) : ["Tea", "Coffee"],
      },
      dinner: {
        title: "Dinner",
        theme: null,
        timing: dayTimings.dinner,
        food: dinnerFood.map(slugify),
        beverages: items(dinner.beverage),
      },
    };
  });

  return menu;
}

// ── August menus (week rotation) ──────────────────────────────────────────────
export const weeklyMenu1And3 = buildWeeklyMenu(rawAugustMenu.week_1_and_3 || rawAugustMenu);
export const weeklyMenu2And4 = buildWeeklyMenu(rawAugustMenu.week_2_and_4 || rawAugustMenu);

// ── September menus ───────────────────────────────────────────────────────────
// Sep 2nd & 4th week menu built from flat-object-per-day format
export const septWeeklyMenu2And4 = buildFlatDayMenu(rawSep2And4Menu);
// Sep 1st & 3rd week menu built from flat-array-per-day format
export const septWeeklyMenu1And3 = buildArrayDayMenu(rawSep1And3Menu);

// ── October menus ─────────────────────────────────────────────────────────────
// October 2nd & 4th week menu built from flat-array-per-day format
export const octWeeklyMenu2And4 = buildArrayDayMenu(rawOct2And4Menu);
// October 1st & 3rd week menu built from flat-array-per-day format
export const octWeeklyMenu1And3 = buildArrayDayMenu(rawOct1And3Menu);

// Adapt November's brunch, hiTea and themed dinner fields to the array format.
export const novWeeklyMenu1And3 = buildArrayDayMenu({
  days: Object.fromEntries(Object.entries(rawNov1And3Menu.days).map(([day, meals]) => [day, {
    ...meals,
    // Sunday uses a combined brunch service in the app; retain its lunch dishes.
    breakfast: meals.brunch ? [...meals.brunch, ...meals.lunch] : meals.breakfast,
    hi_tea: meals.hiTea,
    dinner: meals.dinner.items,
    dinner_theme: meals.dinner.theme,
  }])),
});

// November's even weeks supply arrays grouped by course, with explicit drinks.
export const novWeeklyMenu2And4 = Object.fromEntries(DAY_ORDER_LIST.map((day) => {
  const source = rawNov2And4Menu.days[day.toLowerCase()];
  const timings = day === "Sunday" ? sundayTimings : day === "Saturday" ? saturdayTimings : defaultTimings;
  const foodItems = (meal) => Object.entries(meal)
    .filter(([key, value]) => !["beverage", "beverages"].includes(key) && Array.isArray(value))
    .flatMap(([, value]) => value);
  const meal = (data, timing, title) => ({
    title,
    timing,
    food: foodItems(data).map(slugify),
    beverages: data.beverages || data.beverage || [],
  });
  const breakfast = meal(source.breakfast, timings.breakfast, day === "Sunday" ? "Sunday Brunch" : "Breakfast");
  if (day === "Sunday") breakfast.food.push(...foodItems(source.lunch).map(slugify));
  return [day, {
    isConfirmed: true,
    breakfast,
    lunch: day === "Sunday" ? null : meal(source.lunch, timings.lunch, "Lunch"),
    hitea: meal(source.hi_tea, timings.hitea, "HI-TEA"),
    dinner: { ...meal(source.dinner, timings.dinner, "Dinner"), theme: source.dinner.theme },
  }];
}));

export const decWeeklyMenu1And3 = buildDecemberMenu(rawDec1And3Menu);
export const decWeeklyMenu2And4 = buildDecemberMenu(rawDec2And4Menu);

export function isDiwaliHoliday(date = new Date()) {
  return date.getFullYear() === 2026 && date.getMonth() === 10 &&
    date.getDate() >= 6 && date.getDate() <= 14;
}

export function getMenuRotationKey(date = new Date()) {
  const month = date.getMonth();
  const decemberRepeat = date.getFullYear() === 2026 && month === 11;
  // November service dates retain the existing holiday closure.
  const novemberExtension = date.getFullYear() === 2026 && month === 10 &&
    (date.getDate() <= 5 || date.getDate() >= 16);
  if (month !== 7 && month !== 8 && month !== 9 && !novemberExtension && !decemberRepeat) return null;

  // Weeks run Monday–Sunday. The partial week containing the 1st is week 1.
  const firstDay = new Date(date.getFullYear(), month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  let weekNumber = Math.floor((date.getDate() - 1 + mondayOffset) / 7) + 1;
  // November's published schedule starts week 1 on Monday the 2nd.
  // Its opening Sunday must not shift November 16–22 into week 4.
  if (novemberExtension) weekNumber = Math.max(1, weekNumber - 1);

  return weekNumber % 2 === 1 ? "week_1_and_3" : "week_2_and_4";
}

/** Return the monthly parity for a manually imported menu, including future months. */
export function getMenuImportRotationKey(date = new Date()) {
  const builtInRotation = getMenuRotationKey(date);
  if (builtInRotation) return builtInRotation;
  if (date.getFullYear() === 2026 && date.getMonth() === 10 && date.getDate() >= 6 && date.getDate() <= 15) return null;
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const weekNumber = Math.floor((date.getDate() - 1 + mondayOffset) / 7) + 1;
  return weekNumber % 2 === 1 ? "week_1_and_3" : "week_2_and_4";
}

export function getMenuOverrideKey(dayName, date = new Date()) {
  const rotationKey = getMenuImportRotationKey(date);
  if (!rotationKey) return null;
  const month = String(date.getMonth() + 1).padStart(2, "0");
  // Published even-week menus replace the previous month's fallback schedule.
  // Versioned keys prevent saved edits to that old fallback from masking the
  // newly published November and December menus.
  if (date.getFullYear() === 2026 && (date.getMonth() === 10 || date.getMonth() === 11) && rotationKey === "week_2_and_4") {
    return `${date.getFullYear()}_${month}_${rotationKey}_published_v1_${dayName}`;
  }
  return `${date.getFullYear()}_${month}_${rotationKey}_${dayName}`;
}

export function getMenuForDate(date = new Date()) {
  const month = date.getMonth();
  const rotationKey = getMenuRotationKey(date);
  if (!rotationKey) return null; // No menu data for this month
  if (month < 7 || month > 11) return null; // No built-in monthly menu for this month

  // November has published menus for both rotations.
  if (month === 10) {
    return rotationKey === "week_1_and_3" ? novWeeklyMenu1And3 : novWeeklyMenu2And4;
  }

  // December has its own published menu for both rotations.
  if (month === 11) {
    return rotationKey === "week_1_and_3" ? decWeeklyMenu1And3 : decWeeklyMenu2And4;
  }

  // October: both week rotations are now published
  if (month === 9) {
    return rotationKey === "week_2_and_4" ? octWeeklyMenu2And4 : octWeeklyMenu1And3;
  }

  // September: Weeks 2 & 4 and Weeks 1 & 3
  if (month === 8) {
    return rotationKey === "week_2_and_4" ? septWeeklyMenu2And4 : septWeeklyMenu1And3;
  }

  // August (and fallback): serve the August menus
  return rotationKey === "week_1_and_3" ? weeklyMenu1And3 : weeklyMenu2And4;
}

export function getMenuSourceLabel(date = new Date()) {
  const menu = getMenuForDate(date);
  if (date.getFullYear() === 2026 && date.getMonth() === 11 && menu) {
    return menu === decWeeklyMenu1And3 ? "December · Weeks 1 & 3" : "December · Weeks 2 & 4";
  }
  const sources = [
    [weeklyMenu1And3, "August · Weeks 1 & 3"],
    [weeklyMenu2And4, "August · Weeks 2 & 4"],
    [septWeeklyMenu1And3, "September · Weeks 1 & 3"],
    [septWeeklyMenu2And4, "September · Weeks 2 & 4"],
    [octWeeklyMenu1And3, "October · Weeks 1 & 3"],
    [octWeeklyMenu2And4, "October · Weeks 2 & 4"],
    [novWeeklyMenu1And3, "November · Weeks 1 & 3"],
    [novWeeklyMenu2And4, "November · Weeks 2 & 4"],
  ];
  return sources.find(([source]) => source === menu)?.[1] ?? null;
}

const weeklyMenu = getMenuForDate(new Date());

export const MEAL_ORDER = ["breakfast", "lunch", "hitea", "dinner"];

export const MEAL_NAMES = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  hitea: "HI-TEA",
  dinner: "Dinner",
};

export const DAY_ORDER = DAY_ORDER_LIST;

export const MEAL_ICONS = {
  breakfast: "☀️🍳",
  lunch: "🍛🥘",
  hitea: "☕🧃",
  dinner: "🌙🌯",
};

export default weeklyMenu;
