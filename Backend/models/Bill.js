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
    min: [0.001, "Quantity must be greater than 0"],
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
  hsn: {
    type: String,
    default: "",
    trim: true,
  },
  barcode: {
    type: String,
    default: "",
    trim: true,
  },
  unit: {
    type: String,
    default: "Piece",
    trim: true,
  },
  // Category-specific snapshot fields
  brand: {
    type: String,
    default: "",
    trim: true,
  },
  batchNumber: {
    type: String,
    default: "",
    trim: true,
  },
  expiryDate: {
    type: String,
    default: "",
    trim: true,
  },
  imeiSerial: {
    type: String,
    default: "",
    trim: true,
  },
  modelNumber: {
    type: String,
    default: "",
    trim: true,
  },
  warrantyMonths: {
    type: Number,
    default: 0,
  },
  size: {
    type: String,
    default: "",
    trim: true,
  },
  color: {
    type: String,
    default: "",
    trim: true,
  },
  dimensions: {
    type: String,
    default: "",
    trim: true,
  },
  packSize: {
    type: Number,
    default: 1,
  },
  hasSecondaryUnit: {
    type: Boolean,
    default: false,
  },
  secondaryUnit: {
    type: String,
    default: "Strip",
    trim: true,
  },
  unitsPerSecondary: {
    type: Number,
    default: 1,
  },
  secondaryQuantity: {
    type: Number,
    default: 0,
  },
  selectedUnitType: {
    type: String,
    enum: ["base", "secondary", "box"],
    default: "base",
  },
  billingType: {
    type: String,
    enum: ["retail", "wholesale", "secondary", "box", "unit"],
    default: "retail",
  },
  boxQuantity: {
    type: Number,
    default: 0,
  },
  wholesaleUnit: {
    type: String,
    default: "Box",
    trim: true,
  },
  // Item Level Offer & Discount
  discountType: {
    type: String,
    enum: ["none", "percentage", "flat"],
    default: "none",
  },
  discountValue: {
    type: Number,
    default: 0,
  },
  itemDiscount: {
    type: Number,
    default: 0,
  },
  isFree: {
    type: Boolean,
    default: false,
  },
  freeGift: {
    type: String,
    default: "",
    trim: true,
  },
  total: {
    type: Number,
    required: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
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
    // Bill Type: GST Tax Invoice vs Non-GST Cash Memo
    billType: {
      type: String,
      enum: ["gst", "non-gst"],
      default: "gst",
    },
    // Billing Mode: Retail vs Wholesale (थोक)
    billingMode: {
      type: String,
      enum: ["retail", "wholesale"],
      default: "retail",
      index: true,
    },
    isGstBill: {
      type: Boolean,
      default: true,
    },
    // Multi-tenant SaaS linkage: Every bill belongs to a Shop
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      index: true,
    },
    // Permanent Snapshot of Owner Shop Profile at time of billing
    shopSnapshot: {
      name: { type: String, default: "" },
      tagline: { type: String, default: "" },
      category: { type: String, default: "" },
      phone: { type: String, default: "" },
      altPhone: { type: String, default: "" },
      email: { type: String, default: "" },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      stateCode: { type: String, default: "" },
      pincode: { type: String, default: "" },
      gstType: { type: String, default: "" },
      gstin: { type: String, default: "" },
      pan: { type: String, default: "" },
      fssaiNumber: { type: String, default: "" },
      drugLicenseNumber: { type: String, default: "" },
      bankName: { type: String, default: "" },
      bankAccountHolder: { type: String, default: "" },
      bankAccountNumber: { type: String, default: "" },
      bankIfsc: { type: String, default: "" },
      bankBranch: { type: String, default: "" },
      upiId: { type: String, default: "" },
      upiName: { type: String, default: "" },
      termsAndConditions: { type: String, default: "" },
      thermalTerms: { type: String, default: "" },
      a4Terms: { type: String, default: "" },
      declaration: { type: String, default: "" },
      footerNote: { type: String, default: "" },
      thermalFooterNote: { type: String, default: "" },
      a4FooterNote: { type: String, default: "" },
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
      companyName: {
        type: String,
        default: "",
        trim: true,
      },
      phone: {
        type: String,
        default: "",
        trim: true,
      },
      address: {
        type: String,
        default: "",
        trim: true,
      },
      stateCode: {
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
    // Wholesale & B2B Logistics / Transport Details
    transportDetails: {
      transporterName: { type: String, default: "", trim: true },
      vehicleNumber: { type: String, default: "", trim: true },
      lrBiltyNumber: { type: String, default: "", trim: true },
      ewayBillNumber: { type: String, default: "", trim: true },
      destination: { type: String, default: "", trim: true },
    },
    dueDate: {
      type: Date,
    },
    creditDays: {
      type: Number,
      default: 0,
    },
    poNumber: {
      type: String,
      default: "",
      trim: true,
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
    discountType: {
      type: String,
      enum: ["flat", "percentage"],
      default: "flat",
    },
    discountPercent: {
      type: Number,
      default: 0,
    },
    offerNote: {
      type: String,
      default: "",
      trim: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      default: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["UPI", "Cash", "Card", "Credit/Khata", "Udhar", "NetBanking"],
      default: "UPI",
    },
    paymentStatus: {
      type: String,
      enum: ["paid", "pending", "partially_paid"],
      default: "paid",
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    dueAmount: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      default: "Thank you for doing business with us!",
    },
    // Optional Category-Specific Bill Metadata
    doctorName: {
      type: String,
      default: "",
      trim: true,
    },
    patientName: {
      type: String,
      default: "",
      trim: true,
    },
    transporterName: {
      type: String,
      default: "",
      trim: true,
    },
    vehicleNumber: {
      type: String,
      default: "",
      trim: true,
    },
    lrNumber: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Bill = mongoose.model("Bill", billSchema);

export default Bill;

