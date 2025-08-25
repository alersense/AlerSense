import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import bcrypt from "bcrypt";
import cors from "cors";
import { randomUUID } from "crypto";
import dotenv from "dotenv";
import express from "express";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

app.use((req, _res, next) => {
  const safeBody = { ...req.body };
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

app.post("/users", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, password required" });
  }

  const normEmail = String(email).trim().toLowerCase();
  const normName  = String(name).trim();

  try {
    const hash = await bcrypt.hash(String(password), 12);
    const userId   = randomUUID();                        
    const normEmail = String(email).trim().toLowerCase();
    const normName  = String(name).trim();

    await ddb.send(new PutCommand({
      TableName: USERS_TABLE,
      Item: {
        user_id: userId,
        email: normEmail,        
        name: normName,        
        password_hash: hash,
        user_joined_at: new Date().toISOString(),
      },
      ConditionExpression: "attribute_not_exists(email)",//unique
    }));

    return res.status(201).json({ ok: true, user: { email: normEmail, username: normName } });
  } catch (err: any) {
    if (err?.name === "ConditionalCheckFailedException") {
      return res.status(409).json({ error: "Email already exists" });
    }
    console.error("POST /users error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

app.get("/users/:email", async (req, res) => {
  try {
    const keyEmail = String(req.params.email).trim().toLowerCase();
    const out = await ddb.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { email: keyEmail }, //PK email
    }));
    return res.json(out.Item || {});
  } catch (err: any) {
    console.error("GET /users/:email error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});


app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "email and password required" });

  try {
    const normEmail = String(email).trim().toLowerCase();
    const out = await ddb.send(new GetCommand({ TableName: USERS_TABLE, Key: { email: normEmail } }));
    const user = out.Item as any;
    if (!user) return res.status(401).json({ error: "Invalid email or password" });

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    return res.json({ ok: true, user: { email: user.email, username: user.username } });
  } catch (err) {
    console.error("POST /auth/login error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

const port = Number(process.env.PORT) || 3333;
app.listen(port, "0.0.0.0", () => console.log(`Backend running on port ${port}`));
