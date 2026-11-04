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

