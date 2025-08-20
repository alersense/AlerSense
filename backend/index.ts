import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import dotenv from "dotenv";

import express from "express";

dotenv.config(); // .env dosyasını yüklemek için

const app = express();
app.use(express.json());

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

const port = process.env.PORT || 3333;
app.listen(port, () => console.log(`Backend running on port ${port}`));
