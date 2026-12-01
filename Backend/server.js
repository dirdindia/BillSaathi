import express from "express";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import rateLimit from "express-rate-limit";
import morgan from "morgan";

import connectDB from "./config/db.js";
import apiRoutes from "./routes/index.js";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";

// Load environment variables from .env
dotenv.config();

// Initialize Express App
const app = express();

// ==========================================
// 1. SECURITY & PERFORMANCE MIDDLEWARES
// ==========================================

// Helmet sets secure HTTP response headers (allow cross-origin API reads from Vercel frontends)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Compression compresses API response bodies with gzip for ultra-fast transfers
app.use(compression());

// CORS configuration (Allows local dev, Vercel deployments, billsaathi domains, and CLIENT_URL env var)
const envClientUrls = (process.env.CLIENT_URL || "")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174",
  "http://127.0.0.1:5175",
  "https://bill-saathi-onje.vercel.app",
  "https://bill-saathi-2ixt.vercel.app",
  ...envClientUrls,
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like curl, postman, server-to-server)
    if (!origin) return callback(null, true);

    const isAllowed =
      allowedOrigins.includes(origin) ||
      /^http:\/\/localhost:\d+$/.test(origin) ||
      /^http:\/\/127\.0\.0\.1:\d+$/.test(origin) ||
      /^https:\/\/[a-zA-Z0-9-]+\.vercel\.app$/.test(origin) ||
      /^https:\/\/([a-zA-Z0-9-]+\.)?billsaathi\.(com|in)$/.test(origin);

    if (isAllowed) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// Rate Limiter: Protects API against brute-force (generous limit for development & high-speed POS)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Up to 1000 requests per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 15 minutes",
  },
});
app.use("/api", apiLimiter);

// Body Parsers with safe payload limits (supports base64 image uploads for OCR/inventory)
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// HTTP Request Logger for development
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// ==========================================
// 2. ROOT & API ROUTES
// ==========================================

// Welcome / Info Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "BillSaathi Billing & Fintech API Server is Running 🚀",
    version: "1.0.0",
    docs: "/api/health",
  });
});

// Main API Endpoints
app.use("/api", apiRoutes);

// ==========================================
// 3. ERROR HANDLING MIDDLEWARES
// ==========================================

// 404 handler for unknown routes
app.use(notFound);

// Global error handler
app.use(errorHandler);

// ==========================================
// 4. DATABASE & SERVER START
// ==========================================

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Start Listening
const server = app.listen(PORT, () => {
  console.log(`🚀 BillSaathi Backend Server running on http://localhost:${PORT}`);
  console.log(`🔒 Security active: Helmet, RateLimiter, CORS, Compression`);
});

// Handle unhandled promise rejections gracefully
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Error: ${err.message}`);
  server.close(() => process.exit(1));
});
