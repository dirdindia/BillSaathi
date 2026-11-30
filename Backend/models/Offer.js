import mongoose from "mongoose";

const offerSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Offer title is required"],
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: "", // e.g. "SAVE100", "FESTIVE10"
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    // Offer Type: flat cash discount, percentage discount, or free gift
    discountType: {
      type: String,
      enum: ["flat", "percentage", "free_gift"],
      default: "flat",
    },
    discountValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxDiscount: {
      type: Number,
      default: 0, // Cap for percentage discount, 0 means no cap
      min: 0,
    },
    minBillAmount: {
      type: Number,
      default: 0, // Minimum cart bill amount required to qualify
      min: 0,
    },
    freeGift: {
      type: String,
      trim: true,
      default: "", // e.g. "Free Stainless Steel Water Bottle"
    },
    validFrom: {
      type: Date,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      default: null, // Null means permanent/until turned off
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    usageCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

offerSchema.index({ shop: 1, isActive: 1, minBillAmount: 1 });

const Offer = mongoose.model("Offer", offerSchema);

export default Offer;

