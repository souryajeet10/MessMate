import test from "node:test";
import assert from "node:assert/strict";
import {
  getMenuForDate,
  getMenuSourceLabel,
  buildArrayDayMenu,
  getMenuRotationKey,
  isDiwaliHoliday,
  septWeeklyMenu1And3,
  septWeeklyMenu2And4,
  octWeeklyMenu1And3,
  octWeeklyMenu2And4,
  novWeeklyMenu1And3,
  novWeeklyMenu2And4,
  decWeeklyMenu1And3,
  decWeeklyMenu2And4,
  slugify,
} from "./menuData.js";

test("breakfast drinks appear only in beverages across all menu formats", () => {
  for (const date of [new Date(2026, 7, 3), new Date(2026, 8, 7), new Date(2026, 9, 5), new Date(2026, 10, 20)]) {
    for (const day of Object.values(getMenuForDate(date))) {
      assert.ok(day.breakfast.food.every((item) => !/^(detox-water|milk|hot-milk|cold-milk|tea|coffee)\b/.test(item)));
      assert.equal(day.breakfast.beverages.filter((item) => /milk/i.test(item)).length, 1);
      assert.equal(day.breakfast.beverages.filter((item) => /detox water/i.test(item)).length, 1);
    }
  }
  const friday = novWeeklyMenu1And3.Friday.breakfast;
  assert.ok(friday.beverages.includes("Detox Water - Lemon + Mint + Saunf"));
  assert.ok(friday.beverages.includes("Milk (hot & cold)"));
  assert.ok(friday.food.includes("watermelon"));
  const sample = buildArrayDayMenu({ days: { Sunday: { breakfast: ["Steam Rice", "Tea / Coffee", "Hot Milk & Cold Milk"] } } });
  assert.ok(sample.Sunday.breakfast.food.includes("steam-rice"));
});

test("source labels identify both published November menus", () => {
  assert.equal(getMenuSourceLabel(new Date(2026, 10, 20)), "November · Weeks 1 & 3");
  assert.equal(getMenuSourceLabel(new Date(2026, 10, 23)), "November · Weeks 2 & 4");
  assert.equal(getMenuSourceLabel(new Date(2026, 11, 1)), "December · Weeks 1 & 3");
});

test("September menu changes on Mondays, including September 14", () => {
  const weeks = [[1, 6], [7, 13], [14, 20], [21, 27], [28, 30]];
  weeks.forEach(([start, end], index) => {
    const odd = index % 2 === 0;
    for (let day = start; day <= end; day++) {
      const date = new Date(2026, 8, day, 12);
      assert.equal(getMenuRotationKey(date), odd ? "week_1_and_3" : "week_2_and_4", `September ${day}`);
      assert.equal(getMenuForDate(date), odd ? septWeeklyMenu1And3 : septWeeklyMenu2And4);
    }
  });
  assert.ok(getMenuForDate(new Date(2026, 8, 14)).Monday.breakfast.food.includes("mix-veg-paratha"));
});

test("August also rotates Monday after its initial partial week", () => {
  assert.equal(getMenuRotationKey(new Date(2026, 7, 2)), "week_1_and_3");
  assert.equal(getMenuRotationKey(new Date(2026, 7, 3)), "week_2_and_4");
  assert.equal(getMenuRotationKey(new Date(2026, 7, 9)), "week_2_and_4");
  assert.equal(getMenuRotationKey(new Date(2026, 7, 10)), "week_1_and_3");
});

test("October rotates between both week menus", () => {
  const weeks = [[1, 4], [5, 11], [12, 18], [19, 25], [26, 31]];
  weeks.forEach(([start, end], index) => {
    const odd = index % 2 === 0;
    for (let day = start; day <= end; day++) {
      const date = new Date(2026, 9, day, 12);
      assert.equal(getMenuRotationKey(date), odd ? "week_1_and_3" : "week_2_and_4", `October ${day}`);
      assert.equal(getMenuForDate(date), odd ? octWeeklyMenu1And3 : octWeeklyMenu2And4);
    }
  });
  // Oct 12 is Week 1&3
  const oct12 = new Date(2026, 9, 12, 12);
  const oct12Menu = getMenuForDate(oct12);
  assert.ok(oct12Menu.Monday.breakfast.food.includes("moonglet"));
  assert.ok(oct12Menu.Monday.lunch.food.includes("matar-paneer"));
  // Oct 5 is Week 2&4
  const oct5 = new Date(2026, 9, 5, 12);
  const oct5Menu = getMenuForDate(oct5);
  assert.ok(oct5Menu.Monday.breakfast.food.includes("masala-poha"));
  assert.ok(oct5Menu.Monday.lunch.food.includes("shahi-paneer"));
});

test("months without menu files return no menu", () => {
  assert.equal(getMenuForDate(new Date(2026, 6, 1)), null);
});

test("December week 1 & 3 and week 2 & 4 use their supplied menus", () => {
  assert.equal(getMenuForDate(new Date(2026, 11, 1)), decWeeklyMenu1And3);
  assert.equal(getMenuForDate(new Date(2026, 11, 14)), decWeeklyMenu1And3);
  assert.equal(getMenuForDate(new Date(2026, 11, 7)), decWeeklyMenu2And4);
  assert.equal(getMenuForDate(new Date(2026, 11, 21)), decWeeklyMenu2And4);
  assert.ok(decWeeklyMenu1And3.Monday.breakfast.food.includes("masala-poha"));
  assert.ok(decWeeklyMenu1And3.Monday.lunch.food.includes("kadai-paneer"));
  assert.ok(decWeeklyMenu1And3.Monday.hitea.food.includes("khaman"));
  assert.ok(decWeeklyMenu1And3.Monday.dinner.food.includes("payasam"));
  assert.ok(decWeeklyMenu1And3.Sunday.breakfast.food.includes("dal-chawal"));
  assert.ok(decWeeklyMenu1And3.Sunday.hitea.food.includes("mexican-puff"));
});

test("November 1–5 uses the first week's published menu", () => {
  for (let day = 1; day <= 5; day++) {
    const date = new Date(2026, 10, day);
    assert.equal(getMenuForDate(date), novWeeklyMenu1And3);
    assert.equal(isDiwaliHoliday(date), false);
  }
  assert.equal(getMenuForDate(new Date(2027, 10, 1)), null);
});

test("Diwali holidays cover November 6–14 inclusive without serving menus", () => {
  for (let day = 6; day <= 15; day++) {
    const date = new Date(2026, 10, day);
    assert.equal(isDiwaliHoliday(date), day <= 14);
    assert.equal(getMenuForDate(date), null);
    assert.equal(getMenuRotationKey(date), null);
  }
  assert.equal(isDiwaliHoliday(new Date(2027, 10, 6)), false);
  assert.equal(isDiwaliHoliday(new Date(2026, 9, 6)), false);
});

test("November 16–30 uses the November odd weeks with the existing Monday rotation", () => {
  for (let day = 16; day <= 30; day++) {
    const date = new Date(2026, 10, day);
    const secondRotation = day >= 23 && day <= 29;
    assert.equal(getMenuRotationKey(date), secondRotation ? "week_2_and_4" : "week_1_and_3");
    assert.equal(getMenuForDate(date), secondRotation ? novWeeklyMenu2And4 : novWeeklyMenu1And3);
    assert.equal(isDiwaliHoliday(date), false);
  }
  assert.equal(getMenuForDate(new Date(2027, 10, 16)), null);
});


test("November preserves meals, dinner themes and Sunday's combined brunch", () => {
  const menu = getMenuForDate(new Date(2026, 10, 20));
  assert.equal(getMenuRotationKey(new Date(2026, 10, 20)), "week_1_and_3");
  assert.ok(menu.Friday.breakfast.food.includes("thepla-curd"));
  assert.ok(menu.Friday.lunch.food.includes("palak-corn"));
  assert.equal(menu.Friday.dinner.theme, "Chatkara Street");
  assert.ok(menu.Monday.breakfast.food.includes("ghee-podi-idli"));
  assert.ok(menu.Monday.hitea.food.includes("veg-vermicelli"));
  assert.equal(menu.Monday.dinner.theme, "Desi Zaika");
  assert.ok(menu.Monday.dinner.food.includes("soya-keema-bakery-kulcha"));
  assert.ok(menu.Sunday.breakfast.food.includes("kachori-sabzi-khaman"));
  assert.ok(menu.Sunday.breakfast.food.includes("dal-rice"));
  assert.equal(menu.Sunday.lunch, null);
  for (const day of Object.values(menu)) {
    for (const meal of [day.breakfast, day.hitea, day.dinner]) {
      assert.ok(meal.food.length > 0);
      assert.ok(meal.timing);
    }
  }
});


test("November 23 serves the published week 4 menu and source label", () => {
  const date = new Date(2026, 10, 23);
  const menu = getMenuForDate(date);
  assert.equal(menu, novWeeklyMenu2And4);
  assert.equal(getMenuSourceLabel(date), "November · Weeks 2 & 4");
  assert.ok(menu.Monday.breakfast.food.includes("gobhi-mooli-parantha"));
  assert.ok(menu.Monday.lunch.food.includes("punjabi-kadhi-pakoda"));
  assert.deepEqual(menu.Monday.lunch.beverages, ["Shikanji"]);
  assert.equal(menu.Monday.dinner.theme, "Vanakkam Night");
});

test("November even weeks preserve every published dish and beverage", async () => {
  const { default: raw } = await import("./november_menu_2_4.json", { with: { type: "json" } });
  for (const [day, menu] of Object.entries(novWeeklyMenu2And4)) {
    const source = raw.days[day.toLowerCase()];
    for (const [key, data] of Object.entries(source)) {
      const meal = key === "hi_tea" ? menu.hitea : key === "lunch" && day === "Sunday" ? menu.breakfast : menu[key];
      for (const [field, values] of Object.entries(data)) {
        if (!Array.isArray(values)) continue;
        for (const value of values) {
          const isDrink = ["beverage", "beverages"].includes(field);
          assert.ok((isDrink ? meal.beverages : meal.food).includes(isDrink ? value : slugify(value)), `${day} ${key}: ${value}`);
        }
      }
    }
  }
});
