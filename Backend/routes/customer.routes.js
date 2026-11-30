import { Router } from "express";
import {
  getCustomers,
  searchCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  recordPayment,
  recordFollowUp,
  clearCustomerLedger,
  deleteCustomer,
} from "../controllers/customer.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

// All customer Khata endpoints require authentication
router.use(protect);

// Fast search for POS auto-suggest
router.get("/search", searchCustomers);

// List all customers with filters (all, debtors, settled)
router.get("/", getCustomers);

// Get single customer and full ledger transactions
router.get("/:id", getCustomerById);

// Create new customer
router.post("/", createCustomer);

// Update customer profile
router.put("/:id", updateCustomer);

// Record payment (Jama entry)
router.post("/:id/payment", recordPayment);

// Record call follow-up & customer response
router.post("/:id/follow-up", recordFollowUp);

// Clear old ledger records (only if zero balance)
router.post("/:id/clear-ledger", clearCustomerLedger);

// Delete customer (only if zero balance)
router.delete("/:id", deleteCustomer);

export default router;

