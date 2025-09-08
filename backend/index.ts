import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  ScanCommand
} from "@aws-sdk/lib-dynamodb";
import bcrypt from "bcrypt";
import cors from "cors";
import { randomUUID } from "crypto";
import dotenv from "dotenv";
import express from "express";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// Basit log (şifre maskeli)
app.use((req, _res, next) => {
  const safeBody: any = { ...req.body };
  if (safeBody?.password) safeBody.password = "***";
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

// --------------------- REGISTER ---------------------
app.post("/users", async (req, res) => {
  const { name, email, password, age, allergies, conditions, location } = req.body || {};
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
  const normLocation = location ? String(location).trim() : undefined;

  try {
    const hash = await bcrypt.hash(String(password), 12);
    const userId = randomUUID();

    await ddb.send(
      new PutCommand({
        TableName: USERS_TABLE,
        Item: {
          // Tablo PK'nız user_id olduğu için user_id şart
          user_id: userId,
          email: normEmail,
          name: normName,
          password_hash: hash,
          user_joined_at: new Date().toISOString(),
          ...(normAge !== undefined ? { age: normAge } : {}),
          allergies: normAllergies,
          conditions: normConditions,
          ...(normLocation ? { location: normLocation } : {}),
        },
        // email benzersizliği istiyorsanız GSI gerekir; burada sadece user_id'ye koşul koyabiliriz.
        // Eğer tabloda email'i unique tutmak istiyorsanız: önce Scan ile email var mı kontrol edin.
        ConditionExpression: "attribute_not_exists(user_id)",
      })
    );

    return res.status(201).json({ ok: true, user: { email: normEmail, name: normName } });
  } catch (err: any) {
    // ConditionalCheckFailedException sadece user_id çakışırsa olur (UUID olduğundan pratikte nadir)
    if (err?.name === "ConditionalCheckFailedException") {
      return res.status(409).json({ error: "User already exists" });
    }
    console.error("POST /users error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// ----------------------- GET USER BY EMAIL (opsiyonel) -----------------------
app.get("/users/:email", async (req, res) => {
  try {
    // PK user_id olduğu için doğrudan GetCommand kullanamayız.
    // Küçük ölçekte Scan + Filter; prod'da email GSI önerilir.
    const keyEmail = String(req.params.email).trim().toLowerCase();
    const out = await ddb.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: { "#e": "email", "#n": "name" },
        ProjectionExpression: "user_id, email, #n, user_joined_at",
        ExpressionAttributeValues: { ":e": keyEmail },
        Limit: 1,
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

    // Tablo PK: user_id. Email'e göre kullanıcıyı bulmak için Scan (küçük tabloda ok).
    // Prod için: email üzerine GSI (IndexName: "email-index") + QueryCommand önerilir.
    const out = await ddb.send(
      new ScanCommand({
        TableName: USERS_TABLE,
        FilterExpression: "#e = :e",
        ExpressionAttributeNames: {
          "#e": "email",
          "#n": "name",
          "#loc": "location", // reserved keyword alias
        },
        ProjectionExpression:
          "user_id, email, #n, password_hash, user_joined_at, age, #loc, allergies, conditions",
        ExpressionAttributeValues: { ":e": normEmail },
        Limit: 1,
      })
    );

    const user = out.Items?.[0] as any;
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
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
        location: user.location,
        allergies: user.allergies,
        conditions: user.conditions,
      },
    });
  } catch (err) {
    console.error("POST /auth/login error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});
// --------------------- WEATHER & AIR QUALITY ---------------------
const OM_FORECAST = "https://api.open-meteo.com/v1/forecast";
const OM_AIR      = "https://air-quality-api.open-meteo.com/v1/air-quality";

function qs(base: string, p: Record<string, string | number>) {
  return base + "?" + new URLSearchParams(
    Object.entries(p).map(([k, v]) => [k, String(v)])
  ).toString();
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
      hourly: "uv_index,uv_index_clear_sky,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen",
      timezone: "Europe/Istanbul",
    });

    const [wRes, aRes] = await Promise.all([fetch(weatherUrl), fetch(airUrl)]);
    if (!wRes.ok) throw new Error(`weather ${wRes.status}`);
    if (!aRes.ok) throw new Error(`air ${aRes.status}`);

    const wJ = await wRes.json();
    const aJ = await aRes.json();

    const times: string[] = aJ?.hourly?.time ?? [];
    let bestI = 0, bestDiff = Infinity, now = Date.now();
    times.forEach((t, i) => {
      const d = Math.abs(new Date(t).getTime() - now);
      if (d < bestDiff) { bestDiff = d; bestI = i; }
    });

    const uv     = aJ?.hourly?.uv_index?.[bestI] ?? 0;
    const pollen = aJ?.hourly?.grass_pollen?.[bestI] ?? 0;
    const aqi    = 0;

    res.json({ uv, aqi, pollen });
  } catch (e: any) {
    console.error("GET /indices error:", e);
    res.status(500).json({ error: e.message || "internal error" });
  }
});
const port = Number(process.env.PORT) || 3333;
app.listen(port, "0.0.0.0", () => console.log(`Backend running on port ${port}`));
