import { Router } from "express";
import {
  createBill,
  getBills,
  getBillById,
  getBillAnalytics,
  getGstReport,
  exportGstExcel,
  updateBillStatus,
  deleteBill,
} from "../controllers/bill.controller.js";
import { validate } from "../middlewares/validate.js";
import {
  createBillSchema,
  updateBillStatusSchema,
} from "../validations/bill.validation.js";
import { protect, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// Create new invoice (Protected for store owner / cashier)
router.post("/", protect, validate(createBillSchema), createBill);

// Get list of invoices (Requires login)
router.get("/", protect, getBills);

// Get revenue analytics for graph (Week, Month, Year)
router.get("/analytics", protect, getBillAnalytics);

// Get Comprehensive GST Returns & Tax Reports (GSTR-1, GSTR-3B, HSN, Slabs)
router.get("/gst-report", protect, getGstReport);
router.get("/gst-report/excel", protect, exportGstExcel);

// Get single invoice details
router.get("/:id", protect, getBillById);

// Update payment status of an invoice
router.patch(
  "/:id/status",
  protect,
  validate(updateBillStatusSchema),
  updateBillStatus
);

// Delete an invoice (Admin only)
router.delete("/:id", protect, authorizeRoles("admin"), deleteBill);

export default router;

