import { MEAL_ORDER, MEAL_NAMES, MEAL_ICONS } from "../data/menuData";
import { getDishName } from "../data/dishesCatalog";

const CANVAS_WIDTH = 1080;
const PAGE_PAD_X = 56;
const CARD_WIDTH = CANVAS_WIDTH - PAGE_PAD_X * 2;
const CARD_PAD_X = 34;
const CARD_INNER_WIDTH = CARD_WIDTH - CARD_PAD_X * 2;
const FONT_FAMILY = "'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const MEAL_ACCENTS = {
  breakfast: "#F59E0B",
  lunch: "#EF4444",
  hitea: "#F59E0B",
  dinner: "#8B5CF6",
};

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = typeof r === "number"
    ? { tl: r, tr: r, br: r, bl: r }
    : { tl: 0, tr: 0, br: 0, bl: 0, ...r };

  ctx.beginPath();
  ctx.moveTo(x + radius.tl, y);
  ctx.lineTo(x + w - radius.tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius.tr);
  ctx.lineTo(x + w, y + h - radius.br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius.br, y + h);
  ctx.lineTo(x + radius.bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius.bl);
  ctx.lineTo(x, y + radius.tl);
  ctx.quadraticCurveTo(x, y, x + radius.tl, y);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

function layoutChipRows(ctx, labels, maxWidth) {
  const chipHeight = 44;
  const chipPadX = 18;
  const gapX = 10;
  const gapY = 10;

  ctx.font = `600 22px ${FONT_FAMILY}`;
  const rows = [];
  let currentRow = [];
  let rowWidth = 0;

  for (const rawLabel of labels) {
    const text = fitText(ctx, rawLabel, maxWidth - chipPadX * 2);
    const chipWidth = Math.min(maxWidth, Math.ceil(ctx.measureText(text).width) + chipPadX * 2);

    if (currentRow.length > 0 && rowWidth + gapX + chipWidth > maxWidth) {
      rows.push(currentRow);
      currentRow = [{ text, width: chipWidth }];
      rowWidth = chipWidth;
    } else {
      rowWidth += (currentRow.length > 0 ? gapX : 0) + chipWidth;
      currentRow.push({ text, width: chipWidth });
    }
  }
  if (currentRow.length > 0) rows.push(currentRow);

  const totalHeight = rows.length > 0 ? rows.length * chipHeight + (rows.length - 1) * gapY : 0;
  return { rows, chipHeight, gapX, gapY, totalHeight };
}

function measureMealCard(ctx, mealKey, mealData) {
  const title = mealData?.title || MEAL_NAMES[mealKey] || mealKey.toUpperCase();
  const foodLabels = (mealData?.food || []).map(getDishName).filter(Boolean);
  const bevLabels = (mealData?.beverages || []).filter(Boolean);

  const foodLayout = layoutChipRows(ctx, foodLabels, CARD_INNER_WIDTH);
  const bevLayout = layoutChipRows(ctx, bevLabels, CARD_INNER_WIDTH);

  let height = 28; // top pad
  height += 36; // title row
  if (mealData?.theme) height += 28;
  height += 10 + 24; // timing row
  height += 22; // gap before body

  if (foodLabels.length > 0) {
    height += 22 + 10 + foodLayout.totalHeight;
  }
  if (bevLabels.length > 0) {
    if (foodLabels.length > 0) height += 18;
    height += 22 + 10 + bevLayout.totalHeight;
  }
  height += 28; // bottom pad

  return {
    mealKey,
    mealData,
    title,
    foodLayout,
    bevLayout,
    hasFood: foodLabels.length > 0,
    hasBev: bevLabels.length > 0,
    height,
  };
}

function drawAmbientBackground(ctx, width, height) {
  ctx.fillStyle = "#f6f7fb";
  ctx.fillRect(0, 0, width, height);

  const blobs = [
    { x: width * 0.92, y: height * 0.08, r: width * 0.68, inner: "rgba(248, 192, 156, 0.72)", mid: "rgba(251, 212, 184, 0.34)" },
    { x: width * 0.08, y: height * 0.38, r: width * 0.72, inner: "rgba(186, 212, 248, 0.72)", mid: "rgba(208, 226, 250, 0.32)" },
    { x: width * 0.92, y: height * 0.72, r: width * 0.7, inner: "rgba(250, 228, 166, 0.72)", mid: "rgba(252, 237, 192, 0.34)" },
    { x: width * 0.14, y: height * 0.92, r: width * 0.56, inner: "rgba(210, 224, 248, 0.45)", mid: "rgba(210, 224, 248, 0.15)" },
  ];

  for (const blob of blobs) {
    const grad = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
    grad.addColorStop(0, blob.inner);
    grad.addColorStop(0.48, blob.mid);
    grad.addColorStop(1, "rgba(246, 247, 251, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }
}

export async function renderMenuShareImage({ date, dayName, dayMenu, isToday = false }) {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const logoImg = await loadImage("/messmate-logo.png");
  const measureCanvas = document.createElement("canvas");
  const mCtx = measureCanvas.getContext("2d");

  const meals = MEAL_ORDER
    .map((mealKey) => (dayMenu?.[mealKey] ? measureMealCard(mCtx, mealKey, dayMenu[mealKey]) : null))
    .filter(Boolean);

  const headerHeight = 250;
  const cardGap = 22;
  const cardsTotalHeight = meals.reduce((sum, m) => sum + m.height, 0) + Math.max(0, meals.length - 1) * cardGap;
  const footerHeight = 96;
  const totalHeight = Math.max(640, headerHeight + cardsTotalHeight + footerHeight);

  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = totalHeight;
  const ctx = canvas.getContext("2d");

  drawAmbientBackground(ctx, CANVAS_WIDTH, totalHeight);

  // Header brand lockup
  let cursorY = 52;
  const logoSize = 54;
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(PAGE_PAD_X + logoSize / 2, cursorY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, PAGE_PAD_X, cursorY, logoSize, logoSize);
    ctx.restore();
  }

  const brandTextX = PAGE_PAD_X + (logoImg ? logoSize + 14 : 0);
  ctx.font = `800 36px ${FONT_FAMILY}`;
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#101022";
  ctx.fillText("messmate", brandTextX, cursorY + logoSize / 2);
  const messmateWidth = ctx.measureText("messmate").width;
  ctx.fillStyle = "#ec6224";
  ctx.fillText("@UH", brandTextX + messmateWidth, cursorY + logoSize / 2);

  // Campus pill on top right
  const campusLabel = "United Homes • KU Campus";
  ctx.font = `600 20px ${FONT_FAMILY}`;
  const campusWidth = ctx.measureText(campusLabel).width + 36;
  const campusX = CANVAS_WIDTH - PAGE_PAD_X - campusWidth;
  const campusY = cursorY + 7;
  ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
  drawRoundedRect(ctx, campusX, campusY, campusWidth, 40, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#4b4a56";
  ctx.textAlign = "center";
  ctx.fillText(campusLabel, campusX + campusWidth / 2, campusY + 20);
  ctx.textAlign = "left";

  // Date & Menu Heading
  cursorY += 86;
  const formattedDate = date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  ctx.font = `800 42px ${FONT_FAMILY}`;
  ctx.fillStyle = "#101022";
  const heading = isToday ? "Today's Mess Menu" : `${dayName}'s Mess Menu`;
  ctx.fillText(heading, PAGE_PAD_X, cursorY + 20);

  cursorY += 56;
  ctx.font = `600 24px ${FONT_FAMILY}`;
  ctx.fillStyle = "#5f5d6b";
  ctx.fillText(formattedDate, PAGE_PAD_X, cursorY + 14);

  const isConfirmed = dayMenu?.isConfirmed ?? true;
  const statusText = isConfirmed ? "✓ Confirmed Menu" : "Planned Menu";
  ctx.font = `700 20px ${FONT_FAMILY}`;
  const statusWidth = ctx.measureText(statusText).width + 30;
  const statusX = CANVAS_WIDTH - PAGE_PAD_X - statusWidth;
  ctx.fillStyle = isConfirmed ? "rgba(16, 185, 129, 0.14)" : "rgba(245, 158, 11, 0.15)";
  drawRoundedRect(ctx, statusX, cursorY - 5, statusWidth, 38, 12);
  ctx.fill();
  ctx.fillStyle = isConfirmed ? "#047857" : "#b45309";
  ctx.textAlign = "center";
  ctx.fillText(statusText, statusX + statusWidth / 2, cursorY + 14);
  ctx.textAlign = "left";

  // Meal Cards
  let cardY = headerHeight;
  for (const meal of meals) {
    const accentColor = MEAL_ACCENTS[meal.mealKey] || "#e96322";

    ctx.save();
    ctx.shadowColor = "rgba(35, 45, 80, 0.08)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;

    const cardGrad = ctx.createLinearGradient(PAGE_PAD_X, cardY, PAGE_PAD_X + CARD_WIDTH, cardY + meal.height);
    cardGrad.addColorStop(0, "rgba(255, 255, 255, 0.68)");
    cardGrad.addColorStop(1, "rgba(255, 255, 255, 0.44)");
    ctx.fillStyle = cardGrad;
    drawRoundedRect(ctx, PAGE_PAD_X, cardY, CARD_WIDTH, meal.height, 28);
    ctx.fill();
    ctx.restore();

    // Frosted border
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, PAGE_PAD_X, cardY, CARD_WIDTH, meal.height, 28);
    ctx.stroke();

    // Left accent stripe clipped to card shape
    ctx.save();
    drawRoundedRect(ctx, PAGE_PAD_X, cardY, CARD_WIDTH, meal.height, 28);
    ctx.clip();
    ctx.fillStyle = accentColor;
    ctx.fillRect(PAGE_PAD_X, cardY, 8, meal.height);
    ctx.restore();

    let innerY = cardY + 28;
    const innerX = PAGE_PAD_X + CARD_PAD_X;

    // Title + Emoji
    ctx.font = `800 28px ${FONT_FAMILY}`;
    ctx.fillStyle = "#101022";
    ctx.fillText(meal.title.toUpperCase(), innerX, innerY + 18);

    const emoji = MEAL_ICONS[meal.mealKey] || "🍽️";
    ctx.font = `400 32px ${FONT_FAMILY}`;
    ctx.textAlign = "right";
    ctx.fillText(emoji, PAGE_PAD_X + CARD_WIDTH - CARD_PAD_X, innerY + 20);
    ctx.textAlign = "left";
    innerY += 36;

    if (meal.mealData.theme) {
      ctx.font = `600 20px ${FONT_FAMILY}`;
      ctx.fillStyle = "#62606e";
      ctx.fillText(`Theme: ${meal.mealData.theme}`, innerX, innerY + 14);
      innerY += 28;
    }

    // Timing
    innerY += 10;
    ctx.font = `500 21px ${FONT_FAMILY}`;
    ctx.fillStyle = "#6f6d7a";
    ctx.fillText(`🕒  ${meal.mealData.timing.start} – ${meal.mealData.timing.end}`, innerX, innerY + 12);
    innerY += 24 + 22;

    const drawChipSection = (label, layout) => {
      ctx.font = `700 17px ${FONT_FAMILY}`;
      ctx.fillStyle = "#7a7886";
      ctx.fillText(label, innerX, innerY + 10);
      innerY += 22 + 10;

      ctx.font = `600 22px ${FONT_FAMILY}`;
      for (const row of layout.rows) {
        let chipX = innerX;
        for (const chip of row) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
          drawRoundedRect(ctx, chipX, innerY, chip.width, layout.chipHeight, 22);
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = "#1a1a2e";
          ctx.fillText(chip.text, chipX + 18, innerY + layout.chipHeight / 2);
          chipX += chip.width + layout.gapX;
        }
        innerY += layout.chipHeight + layout.gapY;
      }
      innerY -= layout.gapY;
    };

    if (meal.hasFood) {
      drawChipSection("FOOD", meal.foodLayout);
    }
    if (meal.hasBev) {
      if (meal.hasFood) innerY += 18;
      drawChipSection("BEVERAGES", meal.bevLayout);
    }

    cardY += meal.height + cardGap;
  }

  // Footer strip
  const footerY = totalHeight - footerHeight / 2;
  ctx.font = `600 20px ${FONT_FAMILY}`;
  ctx.fillStyle = "#72707e";
  ctx.textAlign = "center";
  const host = typeof window !== "undefined" ? window.location.host : "messmate";
  ctx.fillText(`messmate@UH  •  ${host}`, CANVAS_WIDTH / 2, footerY);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not generate menu image."));
    }, "image/png");
  });
}
