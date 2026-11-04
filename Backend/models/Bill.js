import mongoose from "mongoose";

// Sub-schema for individual bill items
const billItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Item name is required"],
    trim: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"],
    default: 1,
  },
  unitPrice: {
    type: Number,
    required: true,
    min: [0, "Unit price cannot be negative"],
  },
  gstRate: {
    type: Number,
    default: 18, // 0%, 5%, 12%, 18%, 28%
  },
  total: {
    type: Number,
    required: true,
  },
});

const billSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    // Multi-tenant SaaS linkage: Every bill belongs to a Shop
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    customer: {
      name: {
        type: String,
        default: "Walk-in Customer",
        trim: true,
      },
      phone: {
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
    },
    items: [billItemSchema],
    subtotal: {
      type: Number,
      required: true,
      default: 0,
    },
    taxAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["UPI", "Cash", "Card", "Credit/Khata", "NetBanking"],
      default: "UPI",
    },
    paymentStatus: {
      type: String,
      enum: ["paid", "pending", "partially_paid"],
      default: "paid",
    },
    notes: {
      type: String,
      default: "Thank you for doing business with us!",
    },
  },
  {
    timestamps: true,
  }
);

const Bill = mongoose.model("Bill", billSchema);

export default Bill;

