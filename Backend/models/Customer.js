import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "Customer phone number is required"],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    gstin: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },
    // Customer Type: Retail Customer vs Wholesale / Dealer Party
    customerType: {
      type: String,
      enum: ["retail", "wholesale"],
      default: "retail",
      index: true,
    },
    companyName: {
      type: String,
      default: "",
      trim: true,
    },
    // Credit Payment Terms (in days, e.g. 7, 15, 30 days)
    creditDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    shippingAddress: {
      type: String,
      default: "",
      trim: true,
    },
    // Credit Limit (0 means unlimited / no strict cap)
    creditLimit: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Current Outstanding Balance:
    // > 0 means Customer owes shop (Udhar Baaki)
    // = 0 means Nil (Clear)
    // < 0 means Customer has paid advance
    currentBalance: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    // Follow-up call logs & customer responses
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
        },
      },
    ],
    lastFollowUp: {
      callStatus: { type: String, default: "" },
      promiseDate: { type: Date },
      promisedAmount: { type: Number, default: 0 },
      notes: { type: String, default: "" },
      calledAt: { type: Date },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: Unique phone number per shop
customerSchema.index({ shop: 1, phone: 1 }, { unique: true });

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;

