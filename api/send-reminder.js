import { createSign } from "node:crypto";
import { getMealReminderCopy } from "../src/data/mealReminderCopy.js";

const MEALS = new Set(["breakfast", "lunch", "hitea", "dinner"]);
const base64url = (value) => Buffer.from(value).toString("base64url");

function serviceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON");
  return JSON.parse(raw);
}

async function accessToken(account) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const assertion = `${unsigned}.${signer.sign(account.private_key).toString("base64url")}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(`Google token exchange failed (${response.status})`);
  return body.access_token;
}

function databaseRoot() {
  const root = process.env.FIREBASE_DATABASE_URL;
  if (!root) throw new Error("Missing FIREBASE_DATABASE_URL");
  return root.trim().replace(/\/+$/, "");
}

async function claimDailySend(root, token, date, meal) {
  const url = `${root}/meal_reminder_sent/${date}/${meal}.json`;
  const read = await fetch(url, { headers: { Authorization: `Bearer ${token}`, "X-Firebase-ETag": "true" } });
  if (!read.ok) throw new Error(`Could not check send status (${read.status})`);
  if (await read.json() === true) return false;
  const etag = read.headers.get("etag");
  const write = await fetch(url, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "content-type": "application/json", "if-match": etag },
    body: "true",
  });
  if (write.status === 412) return false;
  if (!write.ok) throw new Error(`Could not reserve daily send (${write.status})`);
  return true;
}

function todayInKolkata() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${part.year}-${part.month}-${part.day}`;
}

function invalidRegistration(result) {
  return result.status === "UNREGISTERED" || result.details?.some((detail) =>
    detail.errorCode === "UNREGISTERED" || detail.errorCode === "INVALID_ARGUMENT"
  );
}

export default async function handler(request, response) {
  if (request.method !== "POST" && request.method !== "GET") {
    response.setHeader("Allow", "GET, POST");
    return response.status(405).json({ error: "Method not allowed" });
  }
  const secret = process.env.REMINDER_SECRET;
  if (!secret || request.headers.authorization !== `Bearer ${secret}`) {
    return response.status(401).json({ error: "Unauthorized" });
  }
  const meal = request.query?.meal;
  if (!MEALS.has(meal)) return response.status(400).json({ error: "meal must be breakfast, lunch, hitea, or dinner" });

  try {
    const account = serviceAccount();
    const oauth = await accessToken(account);
    const root = databaseRoot();
    const date = todayInKolkata();
    if (!await claimDailySend(root, oauth, date, meal)) {
      return response.status(200).json({ sent: 0, duplicate: true, date, meal });
    }

    const subscriptionUrl = `${root}/meal_reminder_subscriptions/${meal}.json`;
    const subscriptionResponse = await fetch(subscriptionUrl, { headers: { Authorization: `Bearer ${oauth}` } });
    if (!subscriptionResponse.ok) throw new Error(`Could not load subscriptions (${subscriptionResponse.status})`);
    const subscriptions = await subscriptionResponse.json() || {};
    const message = getMealReminderCopy(meal, new Date());
    let sent = 0;
    let removed = 0;
    const failures = [];

    for (const [uid, registrations] of Object.entries(subscriptions)) {
      for (const [tokenKey, fcmToken] of Object.entries(registrations || {})) {
        if (typeof fcmToken !== "string" || !fcmToken) continue;
        const pushResponse = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(account.project_id)}/messages:send`, {
          method: "POST",
          headers: { Authorization: `Bearer ${oauth}`, "content-type": "application/json" },
          body: JSON.stringify({ message: { token: fcmToken, notification: message } }),
        });
        if (pushResponse.ok) { sent += 1; continue; }
        const error = await pushResponse.json().catch(() => ({}));
        const result = error.error || {};
        if (invalidRegistration(result)) {
          const encodedUid = encodeURIComponent(uid);
          const encodedKey = encodeURIComponent(tokenKey);
          await fetch(`${root}/meal_reminder_subscriptions/${meal}/${encodedUid}/${encodedKey}.json`, {
            method: "DELETE", headers: { Authorization: `Bearer ${oauth}` },
          });
          removed += 1;
        } else {
          failures.push(result.status || String(pushResponse.status));
        }
      }
    }
    return response.status(200).json({ sent, removed, failed: failures.length, duplicate: false, date, meal });
  } catch (error) {
    console.error("Meal reminder delivery failed:", error.message);
    return response.status(500).json({ error: "Reminder delivery failed" });
  }
}
