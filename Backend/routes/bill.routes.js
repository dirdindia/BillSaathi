import { Router } from "express";
import {
  createBill,
  getBills,
  getBillById,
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

// Create new invoice (Public for quick POS Counter, or optionally with auth)
router.post("/", validate(createBillSchema), createBill);

// Get list of invoices (Requires login)
router.get("/", protect, getBills);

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

