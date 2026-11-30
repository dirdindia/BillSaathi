import { Router } from "express";
import {
  getLoans,
  getLoanById,
  createLoan,
  updateLoan,
  recordLoanRepayment,
  recordLoanFollowUp,
  clearLoanLedger,
  deleteLoan,
} from "../controllers/loan.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

// All Byaj/Loan Khata endpoints require authentication
router.use(protect);

// List all loans with filters and stats
router.get("/", getLoans);

// Single loan details & transactions
router.get("/:id", getLoanById);

// Create new loan (Disbursement)
router.post("/", createLoan);

// Update loan profile
router.put("/:id", updateLoan);

// Record repayment (Interest or Principal)
router.post("/:id/repayment", recordLoanRepayment);

// Record call follow-up
router.post("/:id/follow-up", recordLoanFollowUp);

// Clear old ledger records (if balance is 0)
router.post("/:id/clear-ledger", clearLoanLedger);

// Delete loan (only if balance is 0)
router.delete("/:id", deleteLoan);

export default router;

