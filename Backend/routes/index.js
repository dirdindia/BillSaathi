import { Router } from "express";
import mongoose from "mongoose";
import authRoutes from "./auth.routes.js";
import billRoutes from "./bill.routes.js";
import shopRoutes from "./shop.routes.js";
import inventoryRoutes from "./inventory.routes.js";
import staffRoutes from "./staff.routes.js";
import offerRoutes from "./offer.routes.js";
import customerRoutes from "./customer.routes.js";
import loanRoutes from "./loan.routes.js";

const router = Router();

// Health check endpoint (for uptime monitoring & DB status)
router.get("/health", (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = {
    0: "Disconnected",
    1: "Connected",
    2: "Connecting",
    3: "Disconnecting",
  };

  res.status(200).json({
    success: true,
    service: "BillSaathi API Server",
    status: "Healthy",
    timestamp: new Date().toISOString(),
    database: dbStatusMap[dbState] || "Unknown",
  });
});

// Mount modular sub-routes
router.use("/auth", authRoutes);
router.use("/bills", billRoutes);
router.use("/shops", shopRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/staff", staffRoutes);
router.use("/offers", offerRoutes);
router.use("/customers", customerRoutes);
router.use("/loans", loanRoutes);

export default router;

