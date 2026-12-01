import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { readExcelMenu } from "./excelMenuImport.js";

const dayLabels = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY (BRUNCH-DINNER)"];

function workbookFile() {
  const rows = [
    ["", "WEEK 1 & WEEK 3", ...dayLabels],
    ["BREAKFAST", "Mains", "Poha", "Idli", "Upma", "Dosa", "Thepla", "Sandwich", "Kachori"],
    ["", "Beverages", "Tea", "Tea", "Tea", "Tea", "Tea", "Tea", "Tea"],
    ["LUNCH", "Main Course", "Rice", "Rice", "Rice", "Rice", "Rice", "Rice", "Brunch Khichdi"],
    ["", "Beverage", "Buttermilk", "Buttermilk", "Buttermilk", "Buttermilk", "Buttermilk", "Buttermilk", "Lassi"],
    ["HI TEA", "Snacks", "Samosa", "Dhokla", "Puff", "Toast", "Biscuits", "Noodles", "Sandwich"],
    ["", "Beverages", "Coffee", "Coffee", "Coffee", "Coffee", "Coffee", "Coffee", "Coffee"],
    ["DINNER", "", "Desi Zaika", "Chaat Night", "South Night", "Italian Night", "Street Food", "Gujarati Night", "Punjab Night"],
    ["", "Main Course", "Paneer", "Pulao", "Dal", "Pasta", "Pav Bhaji", "Dum Aloo", "Rajma"],
    ["", "Beverage", "Chaas", "Chaas", "Chaas", "Chaas", "Chaas", "Chaas", "Chaas"],
    ["", "Dessert", "Gulab Jamun", "Halwa", "Kheer", "Jalebi", "Rava Kesari", "Ice Cream", "Kulfi"],
    ["", "", "Khichdi in small portions daily.", "", "", "", "", "", ""],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!merges"] = ["A2:A3", "A4:A5", "A6:A7", "A8:A11", "C12:I12"].map((range) => XLSX.utils.decode_range(range));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Week 1 & 3");
  return new File([XLSX.write(workbook, { type: "array", bookType: "xlsx" })], "menu.xlsx");
}

test("imports the weekly Excel grid, merged sections and Sunday brunch", async () => {
  const [rotation] = await readExcelMenu(workbookFile());
  const monday = rotation.menu.Monday;
  const sunday = rotation.menu.Sunday;

  assert.equal(rotation.name, "Week 1 & 3");
  assert.ok(monday.breakfast.food.includes("poha"));
  assert.ok(monday.lunch.food.includes("rice"));
  assert.ok(monday.hitea.food.includes("samosa"));
  assert.equal(monday.dinner.theme, "Desi Zaika");
  assert.ok(!monday.dinner.food.includes("khichdi-in-small-portions-daily"));
  assert.ok(sunday.breakfast.food.includes("kachori"));
  assert.ok(sunday.breakfast.food.includes("brunch-khichdi"));
  assert.equal(sunday.lunch, null);
  assert.equal(Object.keys(rotation.menu).length, 7);
});
