import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import bcrypt from "bcrypt";
import cors from "cors";
import { randomUUID } from "crypto";
import dotenv from "dotenv";
import express from "express";


dotenv.config();
console.log(
  "ENV CHECK → USERS_TABLE=",
  process.env.DDB_TABLE_USERS,
  "AWS_REGION=",
  process.env.AWS_REGION
);

const app = express();
app.use(express.json());
app.use(cors());

// Basit log (şifre maskeli)
app.use((req, _res, next) => {
  const safeBody: any = { ...req.body };
  if (safeBody?.password) safeBody.password = "***";
  if (safeBody?.newPassword) safeBody.newPassword = "***";
  console.log(`${req.method} ${req.path}`, { query: req.query, body: safeBody });
  next();
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

const ddbClient = new DynamoDBClient({ region: process.env.AWS_REGION });
const ddb = DynamoDBDocumentClient.from(ddbClient);

const USERS_TABLE = process.env.DDB_TABLE_USERS!;
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

// ---- küçük yardımcı: timeout'lı fetch (Node 18+ global fetch)
async function fetchWithTimeout(url: string, ms = 12000) {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), ms);
  try {
    // @ts-ignore
    const res = await fetch(url, { signal: ac.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

// --------------------- REGISTER --------------------
app.post("/users", async (req, res) => {
  const {
    name,
    email,
    password,
    age,
    allergies,
    conditions,
    city,
    location, // city alias
    lat,
    lon,
  } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, password required" });
  }
  if (!isEmail(String(email))) {
    return res.status(400).json({ error: "invalid email" });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: "password must be at least 8 characters" });
  }

  // age normalize/validate
  let normAge: number | undefined = undefined;
  if (age !== undefined && age !== null && String(age).trim() !== "") {
    const n = parseInt(String(age), 10);
    if (Number.isNaN(n) || n < 1 || n > 120) {
      return res.status(400).json({ error: "age must be a number between 1 and 120" });
    }
    normAge = n;
  }

  // dizi normalizasyonu
  const normalizeStringArray = (val: unknown): string[] | undefined => {
    if (val === undefined || val === null) return undefined;
    const arr = Array.isArray(val) ? val : [val];
    const cleaned = arr
      .map((x) => String(x).trim())
      .filter((x) => x.length > 0)
      .map((x) => x.toLowerCase());
    return Array.from(new Set(cleaned));
  };

  const normAllergies = normalizeStringArray(allergies) ?? [];
  const normConditions = normalizeStringArray(conditions) ?? [];
  const normEmail = String(email).trim().toLowerCase();
  const normName = String(name).trim();

  // şehir & coord
  const rawCity = (city ?? location) ? String(city ?? location).trim() : "";
  const cityNormalized = rawCity ? rawCity.toLowerCase() : undefined;
  const normLat = Number.isFinite(Number(lat)) ? Number(lat) : undefined;
  const normLon = Number.isFinite(Number(lon)) ? Number(lon) : undefined;

  try {
    // duplicate email kontrol (küçük tabloda Scan yeterli)
    const dupe = await ddb.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: { "#e": "email" },
        ExpressionAttributeValues: { ":e": normEmail },
        ProjectionExpression: "user_id",
        ConsistentRead: true,
      })
    );
    if ((dupe.Count ?? 0) > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const hash = await bcrypt.hash(String(password), 12);
    const userId = randomUUID();

    await ddb.send(
      new PutCommand({
        TableName: USERS_TABLE,
        Item: {
          user_id: userId,
          email: normEmail,
          name: normName,
          password_hash: hash,
          user_joined_at: new Date().toISOString(),
          ...(normAge !== undefined ? { age: normAge } : {}),
          allergies: normAllergies,
          conditions: normConditions,
          ...(rawCity ? { city: rawCity } : {}),
          ...(cityNormalized ? { cityNormalized } : {}),
          ...(normLat !== undefined ? { lat: normLat } : {}),
          ...(normLon !== undefined ? { lon: normLon } : {}),
          expoPushToken: null,
          lastUvAlertAt: null,
        },
        ConditionExpression: "attribute_not_exists(user_id)",
      })
    );

    return res.status(201).json({ ok: true, user: { email: normEmail, name: normName } });
  } catch (err: any) {
    if (err?.name === "ConditionalCheckFailedException") {
      return res.status(409).json({ error: "User already exists" });
    }
    console.error("POST /users error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// ----------------------- EMAIL EXISTS -----------------------
app.get("/users/exists", async (req, res) => {
  try {
    const e = String(req.query.email || "").trim().toLowerCase();
    if (!e) return res.status(400).json({ exists: false, error: "email required" });

    const out = await ddb.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: { "#e": "email" },
        ExpressionAttributeValues: { ":e": e },
        ProjectionExpression: "user_id",
        ConsistentRead: true,
      })
    );
    const exists = (out.Items || []).length > 0;
    return res.json({ exists });
  } catch (err: any) {
    console.error("GET /users/exists error:", err);
    if (err?.code === "ETIMEDOUT" || err?.name === "TimeoutError") {
      return res.status(504).json({ exists: false, error: "DynamoDB timeout" });
    }
    return res.status(500).json({ exists: false, error: "Server error" });
  }
});

// ----------------------- GET USER BY EMAIL (opsiyonel) -----------------------
app.get("/users/:email", async (req, res) => {
  try {
    const keyEmail = String(req.params.email).trim().toLowerCase();
    const out = await ddb.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: { "#e": "email", "#n": "name" },
        ProjectionExpression: "user_id, email, #n, user_joined_at",
        ExpressionAttributeValues: { ":e": keyEmail },
        ConsistentRead: true,
      })
    );

    const item = out.Items?.[0];
    if (!item) return res.status(404).json({ error: "Not found" });

    return res.json({
      email: item.email,
      name: item.name,
      user_joined_at: item.user_joined_at,
      user_id: item.user_id,
    });
  } catch (err: any) {
    console.error("GET /users/:email error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// -------------------------- LOGIN --------------------------
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "email and password required" });
  }

  try {
    const normEmail = String(email).trim().toLowerCase();
    if (!normEmail) {
      return res.status(400).json({ error: "email required" });
    }

    // 🔎 DynamoDB'de city / cityNormalized tutarlı
    const scanParams = {
      TableName: USERS_TABLE,
      FilterExpression: "#e = :e",
      ExpressionAttributeNames: {
        "#e": "email",
        "#n": "name",
        "#lat": "lat",
        "#lon": "lon",
        "#ct": "city",
      },
      ExpressionAttributeValues: { ":e": normEmail },
      ProjectionExpression:
        "user_id, email, #n, password_hash, user_joined_at, age, #ct, #lat, #lon, allergies, conditions",
      ConsistentRead: true,
    } as const;

    console.log("LOGIN → Scan params:", {
      FilterExpression: scanParams.FilterExpression,
      EAN: scanParams.ExpressionAttributeNames,
      EAV: scanParams.ExpressionAttributeValues,
    });

    const out = await ddb.send(new ScanCommand(scanParams));
    const items = out.Items || [];
    if (!items.length) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Şifre hash’i gerçekten eşleşen kaydı bul
    let user: any = null;
    for (const u of items) {
      if (
        u.password_hash &&
        (await bcrypt.compare(String(password), String(u.password_hash)))
      ) {
        user = u;
        break;
      }
    }

    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    return res.json({
      ok: true,
      user: {
        email: user.email,
        name: user.name,
        user_id: user.user_id,
        user_joined_at: user.user_joined_at,
        age: user.age,
        city: user.city,
        lat: user.lat,
        lon: user.lon,
        allergies: user.allergies,
        conditions: user.conditions,
      },
    });
  } catch (err: any) {
    console.error("POST /auth/login error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
});

// --------------------- PUSH TOKEN KAYDETME ---------------------
app.post("/me/push-token", async (req, res) => {
  try {
    const { email, token } = req.body || {};
    if (!email || !token)
      return res.status(400).json({ error: "email and token required" });

    const normEmail = String(email).trim().toLowerCase();
    const out = await ddb.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: { "#e": "email" },
        ExpressionAttributeValues: { ":e": normEmail },
        ProjectionExpression: "user_id, expoPushToken",
        ConsistentRead: true,
      })
    );
    const user = out.Items?.[0] as any;
    if (!user) return res.status(404).json({ error: "user not found" });

    await ddb.send(
      new UpdateCommand({
        TableName: USERS_TABLE,
        Key: { user_id: user.user_id },
        UpdateExpression: "SET expoPushToken = :t, pushTokenUpdatedAt = :now",
        ExpressionAttributeValues: {
          ":t": String(token),
          ":now": new Date().toISOString(),
        },
      })
    );

    return res.json({ ok: true });
  } catch (err) {
    console.error("POST /me/push-token error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});
// --------------------- UPDATE PROFILE ---------------------
app.post("/user/update-profile", async (req, res) => {
  const { email, name, age, allergies, conditions, city, location,  lat, lon } = req.body || {};
  if (!email) return res.status(400).json({ error: "email required" });

  try {
    const normEmail = String(email).trim().toLowerCase();

    // Kullanıcıyı bul
    const out = await ddb.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: "#e = :e",
      ExpressionAttributeNames: { "#e": "email" },
      ExpressionAttributeValues: { ":e": normEmail },
      ProjectionExpression: "user_id, allergies, conditions, city, lat, lon",
      ConsistentRead: true,
    }));

    
    const user = out.Items?.[0] as any;
    if (!user) return res.status(404).json({ error: "User not found" });

    // Güncellenecek alanları hazırla
    const updates: string[] = [];
    const values: Record<string, any> = {};
    const names: Record<string, string> = {}; // ExpressionAttributeNames için

    if (name) {
      updates.push("#n = :n");
      values[":n"] = String(name).trim();
      names["#n"] = "name"; // 'name' reserved word olabilir
    }
    if (age !== undefined) { updates.push("age = :a"); values[":a"] = Number(age); }
    if (Array.isArray(allergies)) {
      // Eski alerjileri al
      const existing = Array.isArray(user.allergies) ? user.allergies : [];
      const merged = Array.from(new Set([...existing, ...allergies.map(String)]));
    
      updates.push("allergies = :al");
      values[":al"] = merged;
    }
    
    if (Array.isArray(conditions)) {
      const existing = Array.isArray(user.conditions) ? user.conditions : [];
      const merged = Array.from(new Set([...existing, ...conditions.map(String)]));
    
      updates.push("conditions = :c");
      values[":c"] = merged;
    }
    
    const finalCity = String(city ?? location ?? "").trim(); // city ya da location hangisi varsa alır
    if (finalCity) {
      updates.push("city = :ct");
      values[":ct"] = finalCity;

    }

    if (lat !== undefined && lon !== undefined) {
      updates.push("lat = :lat");
      values[":lat"] = Number(lat);

      updates.push("lon = :lon");
      values[":lon"] = Number(lon);
    }

    if (!updates.length) {
      return res.json({ ok: true, message: "No fields to update" });
    }

    await ddb.send(
      new UpdateCommand({
        TableName: USERS_TABLE,
        Key: { user_id: user.user_id },
        UpdateExpression: "SET " + updates.join(", "),
        ExpressionAttributeValues: values,
        ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
      })
    );

    // 🟢 Yeni, daha açıklayıcı mesaj
    return res.json({ ok: true, message: "Profile updated successfully" });
  } catch (err) {
    console.error("POST /user/update-profile error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

//--------------------- CHAT PAGE(MAINSCREEN) ---------------------
app.get("/user/profile", async (req, res) => {
  try {
    const email = String(req.query.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ error: "Email required" });

    const out = await ddb.send(
      new ScanCommand({
        TableName: process.env.DDB_TABLE_USERS,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: { "#e": "email" },
        ExpressionAttributeValues: { ":e": email },
        ProjectionExpression: "user_id, email, allergies, conditions, city, lat, lon",
        ConsistentRead: true,
      })
    );

    if (!out.Items?.length) return res.status(404).json({ error: "User not found" });

    const user = out.Items[0];
    res.json(user);
  } catch (err) {
    console.error("Profile fetch error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

//--------------------- SETTINGS PAGE ---------------------

app.post("/user/update-password", async (req, res) => {
  const { email, oldPassword, newPassword } = req.body || {};
  if (!email || !oldPassword || !newPassword) {
    return res.status(400).json({ error: "email, oldPassword, newPassword required" });
  }

  try {
    const normEmail = String(email).trim().toLowerCase();

    // 1. Kullanıcıyı bul
    const out = await ddb.send(new ScanCommand({
      TableName: USERS_TABLE,
      FilterExpression: "#e = :e",
      ExpressionAttributeNames: { "#e": "email" },
      ExpressionAttributeValues: { ":e": normEmail },
      ProjectionExpression: "user_id, password_hash",
      ConsistentRead: true,
    }));

    const user = out.Items?.[0] as any;
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // 2. Eski şifre doğru mu kontrol et
    const isMatch = await bcrypt.compare(String(oldPassword), String(user.password_hash));
    if (!isMatch) {
      return res.status(400).json({ error: "Old password is incorrect" });
    }

    // 3. Yeni şifreyi hashle ve kaydet
    const newHash = await bcrypt.hash(String(newPassword), 12);

    await ddb.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { user_id: user.user_id },
      UpdateExpression: "SET password_hash = :h",
      ExpressionAttributeValues: { ":h": newHash },
    }));

    return res.json({ success: true, message: "Password updated" });
  } catch (err) {
    console.error("POST /user/update-password error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});
// --------------------- WEATHER & AIR QUALITY ---------------------
const OM_FORECAST = "https://api.open-meteo.com/v1/forecast";
const OM_AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";

function qs(base: string, p: Record<string, string | number>) {
  return (
    base +
    "?" +
    new URLSearchParams(
      Object.entries(p).map(([k, v]) => [k, String(v)])
    ).toString()
  );
}

app.get("/indices", async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return res.status(400).json({ error: "lat/lon required" });
    }

    const weatherUrl = qs(OM_FORECAST, {
      latitude: lat,
      longitude: lon,
      hourly: "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m",
      timezone: "Europe/Istanbul",
    });

    const airUrl = qs(OM_AIR, {
      latitude: lat,
      longitude: lon,
      hourly:
        "uv_index,uv_index_clear_sky,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen,european_aqi",
      timezone: "Europe/Istanbul",
    });
    

    // timeout'lı/sağlam çağrı
    const [wRes, aRes] = await Promise.allSettled([
      fetchWithTimeout(weatherUrl, 12000),
      fetchWithTimeout(airUrl, 12000),
    ]);

    if (wRes.status !== "fulfilled" || aRes.status !== "fulfilled") {
      console.error("UPSTREAM TIMEOUT/NETWORK", { wRes, aRes });
      return res.status(502).json({ error: "Upstream timeout" });
    }

    if (!wRes.value.ok || !aRes.value.ok) {
      const wt = await wRes.value.text().catch(() => "");
      const at = await aRes.value.text().catch(() => "");
      console.error("UPSTREAM NON-OK", {
        wStatus: wRes.value.status,
        wt,
        aStatus: aRes.value.status,
        at,
      });
      return res
        .status(502)
        .json({ error: "Upstream error", weather: wRes.value.status, air: aRes.value.status });
    }

    const wJ = await wRes.value.json();
    const aJ = await aRes.value.json();

    const times: string[] = aJ?.hourly?.time ?? [];
    let bestI = 0, bestDiff = Infinity, now = Date.now();
    times.forEach((t, i) => {
      const d = Math.abs(new Date(t).getTime() - now);
      if (d < bestDiff) { bestDiff = d; bestI = i; }
    });

    const uv = aJ?.hourly?.uv_index?.[bestI] ?? 0;
    const pollen = aJ?.hourly?.grass_pollen?.[bestI] ?? 0;
    const aqi = aJ?.hourly?.european_aqi?.[bestI] ?? 0;
    console.log("📦 Raw indices response:", { uv, aqi, pollen }); 
    
    res.json({ uv, aqi, pollen });

  } catch (e: any) {
    console.error("GET /indices error:", e);
    res.status(500).json({ error: e.message || "internal error" });
  }
});

// Tek noktadan indeks çekme helper'ı
async function fetchIndicesFor(lat: number, lon: number): Promise<{ uv: number; aqi: number; pollen: number; }> {
  const weatherUrl = qs(OM_FORECAST, {
    latitude: lat,
    longitude: lon,
    hourly: "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m",
    timezone: "Europe/Istanbul",
  });

  const airUrl = qs(OM_AIR, {
    latitude: lat,
    longitude: lon,
    hourly: "uv_index,uv_index_clear_sky,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen,european_aqi",
    timezone: "Europe/Istanbul",
  });

  const [wRes, aRes] = await Promise.allSettled([
    fetchWithTimeout(weatherUrl, 12000),
    fetchWithTimeout(airUrl, 12000),
  ]);

  if (wRes.status !== "fulfilled" || aRes.status !== "fulfilled") {
    throw new Error("Upstream timeout");
  }
  if (!wRes.value.ok || !aRes.value.ok) {
    throw new Error(`Upstream error: weather=${wRes.value.status} air=${aRes.value.status}`);
  }

  const wJ = await wRes.value.json();
  const aJ = await aRes.value.json();

  const times: string[] = aJ?.hourly?.time ?? [];
  let bestI = 0, bestDiff = Infinity, now = Date.now();
  times.forEach((t, i) => {
    const d = Math.abs(new Date(t).getTime() - now);
    if (d < bestDiff) { bestDiff = d; bestI = i; }
  });

  const uv = aJ?.hourly?.uv_index?.[bestI] ?? 0;
  const pollen = aJ?.hourly?.grass_pollen?.[bestI] ?? 0;
  const aqi = aJ?.hourly?.european_aqi?.[bestI] ?? 0;

  console.log("🌍 European AQI:", aqi);

  return { uv, aqi, pollen };
}


app.post("/debug/check-password", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password required" });

  const normEmail = String(email).trim().toLowerCase();

  const out = await ddb.send(new ScanCommand({
    TableName: USERS_TABLE,
    FilterExpression: "#e = :e",
    ExpressionAttributeNames: { "#e": "email" },
    ExpressionAttributeValues: { ":e": normEmail },
    ProjectionExpression: "user_id, email, user_joined_at, password_hash",
    ConsistentRead: true,
  }));

  const items = out.Items || [];
  const checks = await Promise.all(items.map(async (u: any) => ({
    user_id: u.user_id,
    user_joined_at: u.user_joined_at,
    match: u.password_hash ? await bcrypt.compare(String(password), String(u.password_hash)) : false,
  })));

  const anyMatch = checks.some(c => c.match);
  res.json({ count: items.length, anyMatch, checks });
});

app.post("/debug/set-password", async (req, res) => {
  const { email, newPassword } = req.body || {};
  if (!email || !newPassword) return res.status(400).json({ error: "email and newPassword required" });

  const normEmail = String(email).trim().toLowerCase();

  const out = await ddb.send(new ScanCommand({
    TableName: USERS_TABLE,
    FilterExpression: "#e = :e",
    ExpressionAttributeNames: { "#e": "email" },
    ExpressionAttributeValues: { ":e": normEmail },
    ProjectionExpression: "user_id",
    ConsistentRead: true,
  }));

  const items = out.Items || [];
  if (!items.length) return res.status(404).json({ error: "user not found" });

  const hash = await bcrypt.hash(String(newPassword), 12);

  for (const u of items as any[]) {
    await ddb.send(new UpdateCommand({
      TableName: USERS_TABLE,
      Key: { user_id: u.user_id },
      UpdateExpression: "SET password_hash = :h",
      ExpressionAttributeValues: { ":h": hash },
    }));
  }

  res.json({ ok: true, updated: items.length, users: items.map((x: any) => x.user_id) });
});


// Expo push API’sine bildirim gönderen helper
async function sendPushNotification(
  expoPushToken: string,
  title: string,
  body: string
): Promise<void> {
  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: expoPushToken,
      sound: 'default',
      title,
      body,
    }),
  });
}

app.post("/debug/send-notif", async (req, res) => {
  const { email, title, body } = req.body;
  if (!email || !title || !body) {
    return res.status(400).json({ error: "email, title, body required" });
  }

  // kullanıcının push tokenını bul
  const out = await ddb.send(new ScanCommand({
    TableName: USERS_TABLE,
    FilterExpression: "#e = :e",
    ExpressionAttributeNames: { "#e": "email" },
    ExpressionAttributeValues: { ":e": String(email).trim().toLowerCase() },
    ProjectionExpression: "user_id, expoPushToken",
    ConsistentRead: true,
  }));

  const user = out.Items?.[0] as any;
  if (!user || !user.expoPushToken) {
    return res.status(404).json({ error: "Push token not found" });
  }

  await sendPushNotification(user.expoPushToken, title, body);
  res.json({ ok: true });
});

// Kullanıcı koşullarını "solunum/alerji" olarak algıla (küçük/basit eşleşme)
function hasRespiratoryOrAllergy(conditions: any): boolean {
  const arr = Array.isArray(conditions) ? conditions : (conditions ? [conditions] : []);
  const norm = arr.map((s) => String(s || "").toLowerCase().trim());
  const keywords = [
    "asthma", "astım", "astim",
    "copd", "koah",
    "bronch", "bronk",
    "allergy", "allerji", "aleri", "allergic", "rinit", "rhinitis", "sinus"
  ];
  return norm.some(c => keywords.some(k => c.includes(k)));
}

// Pollen alert tetikleyici (manuel çalıştırma): /debug/pollen-alerts
app.post("/debug/pollen-alerts", async (req, res) => {
  const threshold = Number(req.body?.threshold ?? 3); // 0..5 ölçeğinde ~3: orta-yüksek
  const minHoursBetweenAlerts = Number(req.body?.cooldownHours ?? 6); // 6 saat cooldown

  // Tüm kullanıcıları çek (gerekirse sayfalama eklersin)
  const out = await ddb.send(new ScanCommand({
    TableName: USERS_TABLE,
    ProjectionExpression: "user_id, email, name, lat, lon, expoPushToken, conditions, lastPollenAlertAt"
  }));

  const users = (out.Items || []) as any[];
  let checked = 0, sent = 0;
  const skipped: any[] = [];

  for (const u of users) {
    checked++;

    // lokasyon ve push token şart
    if (!u?.expoPushToken || typeof u.lat !== "number" || typeof u.lon !== "number") {
      skipped.push({ email: u?.email, reason: "missing token or lat/lon" });
      continue;
    }

    // koşul filtresi: kullanıcının bir solunum/alerji durumu olsun
    if (!hasRespiratoryOrAllergy(u?.conditions)) {
      skipped.push({ email: u?.email, reason: "no respiratory/allergy condition" });
      continue;
    }

    // rate-limit kontrolü
    const lastAt = u?.lastPollenAlertAt ? new Date(u.lastPollenAlertAt).getTime() : 0;
    const since = Date.now() - lastAt;
    if (since < minHoursBetweenAlerts * 3600_000) {
      skipped.push({ email: u?.email, reason: "cooldown" });
      continue;
    }

    // indeksi çek
    let indices;
    try {
      indices = await fetchIndicesFor(u.lat, u.lon);
    } catch (e: any) {
      skipped.push({ email: u?.email, reason: "fetch indices failed: " + (e?.message || "err") });
      continue;
    }

    if ((indices?.pollen ?? 0) >= threshold) {
      // gönder!
      const title = "High pollen alert";
      const body = `Pollen is ${indices.pollen.toFixed(1)} in your area. Consider precautions.`;
      try {
        await sendPushNotification(u.expoPushToken, title, body);
        await ddb.send(new UpdateCommand({
          TableName: USERS_TABLE,
          Key: { user_id: u.user_id },
          UpdateExpression: "SET lastPollenAlertAt = :now",
          ExpressionAttributeValues: { ":now": new Date().toISOString() },
        }));
        sent++;
      } catch (e: any) {
        skipped.push({ email: u?.email, reason: "send failed: " + (e?.message || "err") });
      }
    } else {
      skipped.push({ email: u?.email, reason: `pollen ${indices.pollen} < threshold ${threshold}` });
    }
  }

  res.json({ ok: true, checked, sent, skipped });
});

async function checkAndNotifyUsers() {
  console.log('⏰ Periodic check running at', new Date().toISOString());

  const allUsers = await ddb.send(new ScanCommand({
    TableName: USERS_TABLE,
    ProjectionExpression: 'user_id, email, lat, lon, allergies, conditions, expoPushToken'
  }));

  for (const u of allUsers.Items ?? []) {
    if (!u.lat || !u.lon || !u.expoPushToken) continue;

    try {
      const res = await fetch(
        `${OM_AIR}?latitude=${u.lat}&longitude=${u.lon}&hourly=uv_index,grass_pollen,european_aqi&timezone=Europe/Istanbul`
      );
      if (!res.ok) {
        console.error("API error", res.status, await res.text());
        continue;
      }
      const aJ = await res.json();

      // ⏰ en yakın saat indexini bul
      const times: string[] = aJ?.hourly?.time ?? [];
      let bestI = 0, bestDiff = Infinity, now = Date.now();
      times.forEach((t, i) => {
        const d = Math.abs(new Date(t).getTime() - now);
        if (d < bestDiff) { bestDiff = d; bestI = i; }
      });

      const uv = aJ?.hourly?.uv_index?.[bestI] ?? 0;
      const pollen = aJ?.hourly?.grass_pollen?.[bestI] ?? 0;
      const aqi = aJ?.hourly?.european_aqi?.[bestI] ?? 0;

      console.log("User:", u.email, "UV=", uv, "Pollen=", pollen, "AQI=", aqi);

      if (uv > 4) {
        await sendPushNotification(
          u.expoPushToken,
          'UV Alert',
          `UV index ${uv.toFixed(1)} – protect from the sun!`
        );
      }
      if (pollen > 3 && (u.allergies ?? []).includes('pollen')) {
        await sendPushNotification(
          u.expoPushToken,
          'Pollen Alert',
          `Pollen index ${pollen.toFixed(1)} – be careful outside!`
        );
      }
      if (aqi > 50) {
        await sendPushNotification(
          u.expoPushToken,
          'Air Quality Alert',
          `European AQI ${aqi} – Air quality is poor, consider precautions!`
        );
      }
    } catch (err) {
      console.error("checkAndNotifyUsers error for", u.email, err);
    }
  }
}


// her 15 dakikada bir otomatik çalıştır
setInterval(checkAndNotifyUsers, 15 * 60 * 1000);

// --------------------- START SERVER ---------------------
const port = Number(process.env.PORT) || 3333;
app.listen(port, "0.0.0.0", () => console.log(`Backend running on port ${port}`));
