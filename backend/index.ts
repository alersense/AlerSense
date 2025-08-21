import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";

dotenv.config(); // .env dosyasını yüklemek için

console.log("ENV:", {
  AWS_REGION: process.env.AWS_REGION,
  DDB_TABLE_USERS: process.env.DDB_TABLE_USERS,
});

const app = express();
app.use(express.json());
app.use(cors());

app.use((req, _res, next) => {
  console.log(`${req.method} ${req.path}`, { query: req.query, body: req.body });
  next();
});

// Sağlık kontrolü (GET /health → JSON)
app.get("/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

const ddbClient = new DynamoDBClient({ region: process.env.AWS_REGION });
const ddb = DynamoDBDocumentClient.from(ddbClient);

const USERS_TABLE = process.env.DDB_TABLE_USERS!;

app.post("/users", async (req, res) => {
  const { userId, name } = req.body;
  if (!userId || !name) return res.status(400).json({ error: "userId and name required" });

  try {
    await ddb.send(new PutCommand({
      TableName: USERS_TABLE,
      Item: { user_id: userId, name },
    }));
    res.status(201).json({ message: "User created", userId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/users/:id", async (req, res) => {
  try {
    const out = await ddb.send(new GetCommand({
      TableName: USERS_TABLE,
      Key: { user_id: req.params.id },
    }));
    res.json(out.Item || {});
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const port = Number(process.env.PORT) || 3333;
app.listen(port, "0.0.0.0", () => console.log(`Backend running on port ${port}`));
