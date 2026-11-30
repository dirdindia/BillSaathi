import mongoose from "mongoose";

const shopSchema = new mongoose.Schema(
  {
    // 1. Business & Store Identity
    name: {
      type: String,
      required: [true, "Shop name is required"],
      trim: true,
    },
    tagline: {
      type: String,
      trim: true,
      default: "Aapki Apni Vishwasu Dukaan",
    },
    category: {
      type: String,
      trim: true,
      default: "Kirana & General Store",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    ownerName: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      required: [true, "Shop contact number is required"],
      trim: true,
    },
    altPhone: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    state: {
      type: String,
      trim: true,
      default: "Uttar Pradesh",
    },
    stateCode: {
      type: String,
      trim: true,
      default: "09",
    },
    pincode: {
      type: String,
      trim: true,
      default: "",
    },
    website: {
      type: String,
      trim: true,
      default: "",
    },

    // 2. GST & Tax Setup
    gstType: {
      type: String,
      enum: ["regular", "composition", "unregistered"],
      default: "regular",
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    pan: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    defaultGstRate: {
      type: Number,
      default: 18,
    },
    taxType: {
      type: String,
      enum: ["exclusive", "inclusive"],
      default: "inclusive",
    },
    showHsn: {
      type: Boolean,
      default: true,
    },
    fssaiNumber: {
      type: String,
      trim: true,
      default: "",
    },
    drugLicenseNumber: {
      type: String,
      trim: true,
      default: "",
    },

    // 3. Printer & Invoice Formats (Thermal + A4)
    defaultPrinterType: {
      type: String,
      enum: ["thermal", "a4"],
      default: "thermal",
    },
    thermalPaperWidth: {
      type: String,
      enum: ["80mm", "58mm"],
      default: "80mm",
    },
    thermalShowLogo: {
      type: Boolean,
      default: true,
    },
    thermalShowQr: {
      type: Boolean,
      default: true,
    },
    thermalShowCustomer: {
      type: Boolean,
      default: true,
    },
    thermalCopies: {
      type: Number,
      default: 1,
    },
    a4PageSize: {
      type: String,
      enum: ["A4", "A5"],
      default: "A4",
    },
    a4ColorTheme: {
      type: String,
      enum: ["emerald", "navy", "slate", "black"],
      default: "emerald",
    },
    a4ShowBank: {
      type: Boolean,
      default: true,
    },
    a4ShowTaxBreakup: {
      type: Boolean,
      default: true,
    },
    a4ShowHsnSummary: {
      type: Boolean,
      default: true,
    },
    a4ShowSignature: {
      type: Boolean,
      default: true,
    },
    invoicePrefix: {
      type: String,
      trim: true,
      default: "BS-",
    },
    invoiceStartingNumber: {
      type: Number,
      default: 1001,
    },
    headerNote: {
      type: String,
      trim: true,
      default: "",
    },
    footerNote: {
      type: String,
      trim: true,
      default: "Thank you for shopping with us! Visit again. 🙏",
    },
    termsAndConditions: {
      type: String,
      trim: true,
      default: "1. Goods once sold will not be taken back without bill.\n2. Interest @18% p.a. charged after due date.\n3. Subject to local jurisdiction.",
    },
    thermalTerms: {
      type: String,
      trim: true,
      default: "* Goods once sold will not be exchanged without original bill.\n* Items can be exchanged within 7 days.\n* No cash refund.",
    },
    thermalFooterNote: {
      type: String,
      trim: true,
      default: "Thank you! Please visit again. 🙏",
    },
    a4Terms: {
      type: String,
      trim: true,
      default: "1. Goods once sold will not be taken back or exchanged without original invoice.\n2. Interest @18% per annum will be charged if payment is not cleared on presentation.\n3. Our responsibility ceases as soon as goods leave our premises.\n4. All disputes are subject to local city jurisdiction only.",
    },
    a4FooterNote: {
      type: String,
      trim: true,
      default: "Thank you for your business! For any service or warranty assistance, please retain this invoice.",
    },
    declaration: {
      type: String,
      trim: true,
      default: "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
    },

    // 4. Digital Payments & Bank Account
    defaultPaymentMode: {
      type: String,
      enum: ["cash", "upi", "card", "credit"],
      default: "cash",
    },
    upiId: {
      type: String,
      trim: true,
      default: "",
    },
    upiName: {
      type: String,
      trim: true,
      default: "",
    },
    bankName: {
      type: String,
      trim: true,
      default: "",
    },
    bankAccountHolder: {
      type: String,
      trim: true,
      default: "",
    },
    bankAccountNumber: {
      type: String,
      trim: true,
      default: "",
    },
    bankIfsc: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    bankBranch: {
      type: String,
      trim: true,
      default: "",
    },

    // 5. POS Checkout Settings
    enableScannerSound: {
      type: Boolean,
      default: true,
    },
    allowCashierDiscount: {
      type: Boolean,
      default: true,
    },
    maxCashierDiscount: {
      type: Number,
      default: 10,
    },
    roundOffTotal: {
      type: Boolean,
      default: true,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
    },
    enableWholesale: {
      type: Boolean,
      default: false,
    },
    customUnits: {
      type: [String],
      default: [],
    },

    // 6. AI & Smart OCR Integrations
    geminiApiKey: {
      type: String,
      trim: true,
      default: "",
    },

    // SaaS Plan & Status
    plan: {
      type: String,
      enum: ["free_trial", "starter", "growth", "enterprise"],
      default: "free_trial",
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

const Shop = mongoose.model("Shop", shopSchema);

export default Shop;
