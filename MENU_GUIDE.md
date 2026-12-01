# MESSMATE @ UH — Menu Data & Admin Guide

This guide explains how to easily edit, update, or paste full monthly/daily mess menus into MESSMATE @ UH.

---

## Update a Menu from Excel

1. Open **Manage the menu** and enter the manager passphrase.
2. Expand **Advanced settings → Update from Excel**.
3. Choose the `.xlsx` workbook. Each worksheet should contain one weekly rotation, with a header row for Monday through Sunday and the meal/course rows beneath it. The importer recognizes section labels such as Breakfast, Lunch, HI TEA, and Dinner, and category rows such as Mains, Sides, Rice, Breads, and Beverages.
4. Select the worksheet, the matching rotation (Weeks 1 & 3 or Weeks 2 & 4), and the month currently selected in the admin date strip. Review the day and meal counts in the preview.
5. Leave **Mark as confirmed** unchecked for a planned menu, or check it only after the menu is final. Select **Publish** to sync that rotation to student devices.

The importer validates that all seven days and four meal sections contain menu items before it allows a publish. Dish names are matched to the dish library where possible; other names are kept as readable custom dishes. The published menu is stored as an override for the selected month and rotation, so it can also supply menus for months without built-in menu data.

For Sunday, lunch rows are combined with breakfast as Sunday brunch, matching the student menu format. The sheet should include the meal section name in the first two columns and the weekday name in the header row. Merged cells for meal sections are supported.

---

## Menu File Location

All menu data is stored in `src/data/menuData.js`.

---

## Structure of a Day Menu

Each day object inside `weeklyMenu` has the following structure:

```js
Monday: {
  isConfirmed: true, // true = Confirmed Menu, false = Planned Menu (Subject to change)
  breakfast: {
    timing: { start: "6:30 AM", end: "9:00 AM" },
    food: ["Idli", "Sambar", "Coconut Chutney", "Bread Butter", "Boiled Eggs"],
    beverages: ["Milk", "Tea", "Coffee"],
  },
  lunch: {
    timing: { start: "12:00 PM", end: "2:30 PM" },
    food: ["Jeera Rice", "Dal Tadka", "Aloo Gobi", "Roti", "Pickle", "Papad"],
    beverages: ["Buttermilk", "Water"],
  },
  hitea: {
    timing: { start: "5:30 PM", end: "6:30 PM" },
    food: ["Samosa", "Green Chutney"],
    beverages: ["Tea", "Coffee"],
  },
  dinner: {
    timing: { start: "8:00 PM", end: "9:30 PM" },
    food: ["Chapati", "Dal Fry", "Mix Veg", "Steamed Rice", "Salad"],
    beverages: ["Milk", "Water"],
  },
}
```

---

## Timings Reference

- **Breakfast**: `6:30 AM` to `9:00 AM`
- **Lunch**: `12:00 PM` to `2:30 PM`
- **HI-TEA**: `5:30 PM` to `6:30 PM`
- **Dinner**: `8:00 PM` to `9:30 PM`

---

## Confirming vs Planning a Menu

- When a day's menu is finalised by mess management, set: `isConfirmed: true`.
- When a day's menu is tentative or advance reference, set: `isConfirmed: false`.
- The app automatically displays `Confirmed Menu` (green check) or `Planned Menu` (amber alert) badges on each meal card accordingly.
- Past meals automatically show as `ENDED`.
