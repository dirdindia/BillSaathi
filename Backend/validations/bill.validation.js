import Joi from "joi";

/**
 * Joi Schema for Individual Bill Item
 */
const billItemSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    "string.empty": "Item name is required",
  }),
  quantity: Joi.number().min(0.001).default(1),
  unitPrice: Joi.number().min(0).required().messages({
    "number.base": "Unit price must be a valid number",
    "any.required": "Unit price is required",
  }),
  gstRate: Joi.number().min(0).max(100).default(0),
  productId: Joi.string().trim().allow("", null),
  id: Joi.string().trim().allow("", null),
  barcode: Joi.string().trim().allow("", null),
  hsn: Joi.string().trim().allow("", null),
  unit: Joi.string().trim().allow("", null),
  total: Joi.number().allow(null),
}).unknown(true);

/**
 * Joi Schema for Bill Creation
 */
export const createBillSchema = Joi.object({
  customer: Joi.object({
    name: Joi.string().trim().default("Walk-in Customer"),
    phone: Joi.string().trim().allow(""),
    gstin: Joi.string().trim().alphanum().length(15).allow(""),
  }).default(),
  billType: Joi.string().valid("gst", "non-gst").default("gst"),
  isGstBill: Joi.boolean().default(true),
  items: Joi.array().items(billItemSchema).min(1).required().messages({
    "array.min": "At least one item is required in the bill",
    "any.required": "Items list is required",
  }),
  discount: Joi.number().min(0).default(0),
  paymentMethod: Joi.string()
    .valid("UPI", "Cash", "Card", "Credit/Khata", "Udhar", "NetBanking")
    .default("UPI"),
  paymentStatus: Joi.string()
    .valid("paid", "pending", "partially_paid")
    .default("paid"),
  shop: Joi.string().trim().allow(""),
  shopId: Joi.string().trim().allow(""),
  notes: Joi.string().trim().allow(""),
}).unknown(true);

/**
 * Joi Schema for Updating Bill Status
 */
export const updateBillStatusSchema = Joi.object({
  paymentStatus: Joi.string()
    .valid("paid", "pending", "partially_paid")
    .required(),
  paymentMethod: Joi.string()
    .valid("UPI", "Cash", "Card", "Credit/Khata", "NetBanking"),
  notes: Joi.string().trim().allow(""),
});

