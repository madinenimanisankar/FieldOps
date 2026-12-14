
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import crypto from "crypto";

import { connectDB } from "./config/database.js";

import authRoutes from "./routes/auth.routes.js";
import employeeRoutes from "./routes/employee.routes.js";
import jobRoutes from "./routes/job.routes.js";

import { StreamableHTTPServerTransport } from
  "@modelcontextprotocol/sdk/server/streamableHttp.js";

import { createFieldOpsMcpServer } from "./mcp/fieldopsMcp.js";

dotenv.config();

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "1mb" }));

// Existing FieldOps APIs
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/jobs", jobRoutes);

// MCP authentication for the assignment demo.
// This credential is restricted to one FieldOps business.
const authenticateMcp = (req, res, next) => {
  const apiKey = process.env.MCP_API_KEY;
  const userId = process.env.MCP_USER_ID;

  if (!apiKey || !userId) {
    return res.status(503).json({
      success: false,
      message: "MCP configuration is incomplete"
    });
  }

  const authorization = req.headers.authorization || "";
  const suppliedKey = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  const expectedBuffer = Buffer.from(apiKey);
  const suppliedBuffer = Buffer.from(suppliedKey);

  const valid =
    suppliedBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(suppliedBuffer, expectedBuffer);

  if (!valid) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized MCP request"
    });
  }

  req.mcpUserId = userId;
  next();
};

// MCP endpoint using stateless Streamable HTTP.
app.all("/mcp", authenticateMcp, async (req, res) => {
  let mcpServer;

  try {
    mcpServer = createFieldOpsMcpServer(req.mcpUserId);

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });

    await mcpServer.connect(transport);

    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "MCP request failed"
      });
    }
  }
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "FieldOps API is running",
    version: "1.0.0"
  });
});

// Health endpoint
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "FieldOps Backend",
    database: "connected",
    mcp: "available"
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FieldOps API running on port ${PORT}`);
    console.log("FieldOps MCP endpoint: /mcp");
  });
};

startServer();
