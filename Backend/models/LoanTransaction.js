import mongoose from "mongoose";

const loanTransactionSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    loan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Loan",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "DISBURSEMENT", // मूलधन दिया (Loan Disbursed)
        "INTEREST_PAYMENT", // केवल ब्याज जमा (Interest Paid)
        "PRINCIPAL_REPAYMENT", // मूलधन वापसी (Principal Repaid)
        "FULL_SETTLEMENT", // पूर्ण चुकता (Both Settled)
      ],
      required: true,
    },
    amount: {
      type: Number,
      required: [true, "Transaction amount is required"],
      min: [0.01, "Amount must be greater than zero"],
    },
    principalPortion: {
      type: Number,
      default: 0,
    },
    interestPortion: {
      type: Number,
      default: 0,
    },
    // Snapshots of balances after this transaction
    remainingPrincipalAfter: {
      type: Number,
      required: true,
    },
    unpaidInterestAfter: {
      type: Number,
      default: 0,
    },
    totalOutstandingAfter: {
      type: Number,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Bank Transfer", "Cheque", "Other"],
      default: "Cash",
    },
    referenceNumber: {
      type: String,
      default: "",
      trim: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    date: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
loanTransactionSchema.index({ shop: 1, loan: 1, date: -1 });

const LoanTransaction = mongoose.model("LoanTransaction", loanTransactionSchema);

export default LoanTransaction;

