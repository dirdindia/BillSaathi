import mongoose from "mongoose";

const loanSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    borrowerName: {
      type: String,
      required: [true, "Borrower name is required"],
      trim: true,
    },
    borrowerPhone: {
      type: String,
      required: [true, "Borrower phone number is required"],
      trim: true,
      index: true,
    },
    borrowerEmail: {
      type: String,
      default: "",
      trim: true,
    },
    borrowerAddress: {
      type: String,
      default: "",
      trim: true,
    },
    borrowerAadhar: {
      type: String,
      default: "",
      trim: true,
    },
    // Loan Financials
    principalAmount: {
      type: Number,
      required: [true, "Principal loan amount is required"],
      min: [1, "Principal must be at least ₹1"],
    },
    // Remaining Principal (decreases when borrower repays principal)
    remainingPrincipal: {
      type: Number,
      required: true,
      default: function () {
        return this.principalAmount;
      },
    },
    // Monthly Interest Rate (e.g. 2 means 2% per month / ₹2 सैकड़ा)
    monthlyRate: {
      type: Number,
      required: [true, "Monthly interest rate is required"],
      min: [0.01, "Interest rate must be greater than zero"],
      default: 2.0,
    },
    // Calculation model: simple (साधारण ब्याज) or compound_monthly (मासिक चक्रवृद्धि)
    interestType: {
      type: String,
      enum: ["simple", "compound_monthly"],
      default: "simple",
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    // Security / Collateral (गिरवी/जमानत सामान - optional)
    securityItem: {
      type: String,
      default: "",
      trim: true,
    },
    securityValue: {
      type: Number,
      default: 0,
    },
    // Cumulative Repayments
    totalInterestPaid: {
      type: Number,
      default: 0,
    },
    totalPrincipalRepaid: {
      type: Number,
      default: 0,
    },
    // Status
    status: {
      type: String,
      enum: ["active", "settled", "overdue"],
      default: "active",
      index: true,
    },
    settledAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    // Follow-up Call Logs & Payment Promises
    followUps: [
      {
        callStatus: {
          type: String,
          default: "Promised to Pay",
        },
        promiseDate: {
          type: Date,
        },
        promisedAmount: {
          type: Number,
          default: 0,
        },
        notes: {
          type: String,
          default: "",
          trim: true,
        },
        calledAt: {
          type: Date,
          default: Date.now,
        },
        calledBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },
      },
    ],
    lastFollowUp: {
      callStatus: { type: String, default: "" },
      promiseDate: { type: Date, default: null },
      promisedAmount: { type: Number, default: 0 },
      notes: { type: String, default: "" },
      calledAt: { type: Date, default: null },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound Index for fast search and shop isolation
loanSchema.index({ shop: 1, borrowerPhone: 1, status: 1 });
loanSchema.index({ shop: 1, borrowerName: "text", borrowerPhone: "text" });

const Loan = mongoose.model("Loan", loanSchema);

export default Loan;

