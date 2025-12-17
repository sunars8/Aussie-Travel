// index.js – Aussie Travel Explorer backend (Node.js 24.x, Lambda proxy)

// ---------- Imports ----------
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  ScanCommand,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
} = require("@aws-sdk/lib-dynamodb");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { v4: uuid } = require("uuid");

// ---------- Clients ----------
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const s3 = new S3Client({});

// ---------- Environment ----------
const DEST_TABLE = process.env.DEST_TABLE; // DynamoDB table for destinations
const COMMENT_TABLE = process.env.COMMENT_TABLE; // DynamoDB table for comments
const IMAGE_BUCKET = process.env.IMAGE_BUCKET; // S3 bucket for images

const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASS = process.env.ADMIN_PASS || "password";

// ---------- Main handler ----------
exports.handler = async (event) => {
  console.log("EVENT:", JSON.stringify(event));

  const { httpMethod, resource, pathParameters, body } = event;

  try {
    // Handle CORS preflight quickly
    if (httpMethod === "OPTIONS") {
      return {
        statusCode: 200,
        headers: cors(),
        body: "",
      };
    }

    // ---------- Public destinations ----------

    // GET /destinations – list all destinations (public)
    if (httpMethod === "GET" && resource === "/destinations") {
      const res = await ddb.send(
        new ScanCommand({
          TableName: DEST_TABLE,
        })
      );

      const items = (res.Items || []).sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      );

      return ok(items);
    }

    // GET /destinations/{id} – single destination (public)
    if (httpMethod === "GET" && resource === "/destinations/{id}") {
      const id = pathParameters?.id;
      if (!id) return badRequest("Missing destination id");

      const res = await ddb.send(
        new GetCommand({
          TableName: DEST_TABLE,
          Key: { id },
        })
      );

      return res.Item ? ok(res.Item) : notFound("Destination");
    }

    // ---------- Admin destinations (same routes, admin only for write) ----------

    // POST /destinations – create destination (admin only)
    if (httpMethod === "POST" && resource === "/destinations") {
      const adminError = requireAdmin(event);
      if (adminError) return adminError;

      const data = safeJson(body);
      if (!data.title || !data.location || !data.summary || !data.description) {
        return badRequest(
          "title, location, summary and description are required"
        );
      }

      const now = new Date().toISOString();
      const item = {
        id: uuid(),
        title: data.title,
        location: data.location,
        summary: data.summary,
        description: data.description,
        imageUrl: data.imageUrl || null, // front-end will send S3 public URL
        category: data.category || "General",
        createdAt: now,
        updatedAt: now,
      };

      await ddb.send(
        new PutCommand({
          TableName: DEST_TABLE,
          Item: item,
        })
      );

      return created(item);
    }

    // PUT /destinations/{id} – update destination (admin only)
    if (httpMethod === "PUT" && resource === "/destinations/{id}") {
      const adminError = requireAdmin(event);
      if (adminError) return adminError;

      const id = pathParameters?.id;
      if (!id) return badRequest("Missing destination id");

      const data = safeJson(body);
      const allowedFields = [
        "title",
        "location",
        "summary",
        "description",
        "imageUrl",
        "category",
      ];

      const updates = {};
      for (const field of allowedFields) {
        if (data[field] !== undefined) {
          updates[field] = data[field];
        }
      }

      if (Object.keys(updates).length === 0) {
        return badRequest("No fields to update");
      }

      updates.updatedAt = new Date().toISOString();

      const {
        UpdateExpression,
        ExpressionAttributeNames,
        ExpressionAttributeValues,
      } = buildUpdateExpression(updates);

      const res = await ddb.send(
        new UpdateCommand({
          TableName: DEST_TABLE,
          Key: { id },
          UpdateExpression,
          ExpressionAttributeNames,
          ExpressionAttributeValues,
          ReturnValues: "ALL_NEW",
        })
      );

      return res.Attributes ? ok(res.Attributes) : notFound("Destination");
    }

    // DELETE /destinations/{id} – delete destination (admin only)
    if (httpMethod === "DELETE" && resource === "/destinations/{id}") {
      const adminError = requireAdmin(event);
      if (adminError) return adminError;

      const id = pathParameters?.id;
      if (!id) return badRequest("Missing destination id");

      await ddb.send(
        new DeleteCommand({
          TableName: DEST_TABLE,
          Key: { id },
        })
      );

      // (you could also delete comments for this destination here if you want)
      return noContent();
    }

    // ---------- Comments (public) ----------

    // GET /destinations/{id}/comments – list comments for destination
    if (httpMethod === "GET" && resource === "/destinations/{id}/comments") {
      const destinationId = pathParameters?.id;
      if (!destinationId) return badRequest("Missing destination id");

      const res = await ddb.send(
        new QueryCommand({
          TableName: COMMENT_TABLE,
          KeyConditionExpression: "destinationId = :id",
          ExpressionAttributeValues: { ":id": destinationId },
          ScanIndexForward: false, // newest first if commentId encodes time
        })
      );

      return ok(res.Items || []);
    }

    // POST /destinations/{id}/comments – add comment (public, no login)
    if (httpMethod === "POST" && resource === "/destinations/{id}/comments") {
      const destinationId = pathParameters?.id;
      if (!destinationId) return badRequest("Missing destination id");

      const data = safeJson(body);
      if (!data.text || typeof data.text !== "string" || !data.text.trim()) {
        return badRequest("Comment text is required");
      }

      const item = {
        destinationId,
        commentId: uuid(), // sort key
        authorName: data.authorName || "Guest",
        text: data.text.trim(),
        createdAt: new Date().toISOString(),
      };

      await ddb.send(
        new PutCommand({
          TableName: COMMENT_TABLE,
          Item: item,
        })
      );

      return created(item);
    }

    // ---------- Image upload (S3 pre-signed URL) ----------

    // POST /upload-url – get presigned URL for image upload (admin only)
    if (httpMethod === "POST" && resource === "/upload-url") {
      const adminError = requireAdmin(event);
      if (adminError) return adminError;

      if (!IMAGE_BUCKET) {
        console.error("IMAGE_BUCKET env var is not set");
        return internalError();
      }

      const data = safeJson(body);
      const contentType = data.contentType || "image/jpeg";
      const extensionRaw = data.extension || "jpg";
      const ext = String(extensionRaw).replace(/^\./, "");
      const key = `destinations/${uuid()}.${ext}`;

      const putCommand = new PutObjectCommand({
        Bucket: IMAGE_BUCKET,
        Key: key,
        ContentType: contentType,
      });

      const uploadUrl = await getSignedUrl(s3, putCommand, {
        expiresIn: 900, // 15 minutes
      });

      const publicUrl = `https://${IMAGE_BUCKET}.s3.amazonaws.com/${key}`;

      return ok({ uploadUrl, publicUrl });
    }

    // ---------- No matching route ----------
    return notFound("Route");
  } catch (err) {
    console.error("ERROR:", err);
    return internalError();
  }
};

// ---------- Auth helpers (single admin via Basic Auth) ----------

function isAdmin(event) {
  const headers = event.headers || {};
  const authHeader = headers.Authorization || headers.authorization;
  if (!authHeader || !authHeader.startsWith("Basic ")) return false;

  const base64 = authHeader.slice("Basic ".length);
  let decoded = "";
  try {
    decoded = Buffer.from(base64, "base64").toString("utf8");
  } catch (e) {
    return false;
  }

  const [user, pass] = decoded.split(":");
  return user === ADMIN_USER && pass === ADMIN_PASS;
}

function requireAdmin(event) {
  if (!isAdmin(event)) {
    return {
      statusCode: 401,
      headers: cors(),
      body: JSON.stringify({ message: "Admin auth required" }),
    };
  }
  return null; // OK
}

// ---------- Utility helpers ----------

function buildUpdateExpression(updates) {
  const ExpressionAttributeNames = {};
  const ExpressionAttributeValues = {};
  const parts = [];
  let i = 0;

  for (const [key, value] of Object.entries(updates)) {
    const nameKey = `#f${i}`;
    const valueKey = `:v${i}`;
    ExpressionAttributeNames[nameKey] = key;
    ExpressionAttributeValues[valueKey] = value;
    parts.push(`${nameKey} = ${valueKey}`);
    i++;
  }

  return {
    UpdateExpression: "SET " + parts.join(", "),
    ExpressionAttributeNames,
    ExpressionAttributeValues,
  };
}

function safeJson(text) {
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

// ---------- HTTP helpers ----------
function cors() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  };
}

function ok(body) {
  return { statusCode: 200, headers: cors(), body: JSON.stringify(body) };
}

function created(body) {
  return { statusCode: 201, headers: cors(), body: JSON.stringify(body) };
}

function noContent() {
  return { statusCode: 204, headers: cors(), body: "" };
}

function badRequest(message) {
  return {
    statusCode: 400,
    headers: cors(),
    body: JSON.stringify({ message: message || "Bad request" }),
  };
}

function notFound(resource) {
  return {
    statusCode: 404,
    headers: cors(),
    body: JSON.stringify({ message: `${resource} not found` }),
  };
}

function internalError() {
  return {
    statusCode: 500,
    headers: cors(),
    body: JSON.stringify({ message: "Internal error" }),
  };
}
