import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: [true, "Product must belong to a shop"],
      index: true,
    },
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
      index: true,
    },
    barcode: {
      type: String,
      trim: true,
      default: "",
    },
    sku: {
      type: String,
      trim: true,
      default: "",
    },
    hsn: {
      type: String,
      trim: true,
      default: "",
    },
    costPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    price: {
      type: Number,
      required: [true, "Selling price is required"],
      min: 0,
    },
    mrp: {
      type: Number,
      default: 0,
      min: 0,
    },
    gstRate: {
      type: Number,
      default: 0,
      enum: [0, 5, 12, 18, 28],
    },
    stock: {
      type: Number,
      default: 0,
    },
    minStockAlert: {
      type: Number,
      default: 10,
    },
    unit: {
      type: String,
      default: "Piece",
      trim: true,
    },
    // Category-Specific / Industry Adaptive Attributes
    brand: {
      type: String,
      trim: true,
      default: "",
    },
    // 1. Pharmacy / Medical / FMCG
    batchNumber: {
      type: String,
      trim: true,
      default: "",
    },
    expiryDate: {
      type: String,
      trim: true,
      default: "",
    },
    composition: {
      type: String,
      trim: true,
      default: "",
    },
    // 2. Electronics / Mobile
    imeiSerial: {
      type: String,
      trim: true,
      default: "",
    },
    modelNumber: {
      type: String,
      trim: true,
      default: "",
    },
    warrantyMonths: {
      type: Number,
      default: 0,
      min: 0,
    },
    // 3. Apparel / Garments / Footwear
    size: {
      type: String,
      trim: true,
      default: "",
    },
    color: {
      type: String,
      trim: true,
      default: "",
    },
    // 4. Hardware / Building / Sanitary
    dimensions: {
      type: String,
      trim: true,
      default: "",
    },
    // 5. Wholesale / Distribution & Multi-Tier Packaging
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
      min: 1,
    },
    secondaryPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    secondaryWholesalePrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    packSize: {
      type: Number,
      default: 1,
      min: 1,
    },
    wholesalePrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    minWholesaleQty: {
      type: Number,
      default: 1,
      min: 1,
    },
    wholesaleUnit: {
      type: String,
      default: "Box",
      trim: true,
    },
    // Product Offer & Promotion (Optional)
    discountType: {
      type: String,
      enum: ["none", "percentage", "flat"],
      default: "none",
    },
    discountValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    freeItemOffer: {
      type: String,
      trim: true,
      default: "", // e.g. "Buy 1 Get 1 Free", "Free 1x Glass Bowl", "Free Spoon"
    },
    invoiceUrl: {
      type: String,
      trim: true,
      default: "",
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

// Compound index for fast lookup within a shop
productSchema.index({ shop: 1, name: 1 });
productSchema.index({ shop: 1, barcode: 1 });
productSchema.index({ shop: 1, category: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;

