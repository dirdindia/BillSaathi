import Joi from "joi";

/**
 * Joi Schema for Individual Bill Item
 */
const billItemSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    "string.empty": "Item name is required",
  }),
  quantity: Joi.number().min(1).default(1),
  unitPrice: Joi.number().min(0).required().messages({
    "number.base": "Unit price must be a valid number",
    "any.required": "Unit price is required",
  }),
  gstRate: Joi.number().valid(0, 5, 12, 18, 28).default(18),
});

/**
 * Joi Schema for Bill Creation
 */
export const createBillSchema = Joi.object({
  customer: Joi.object({
    name: Joi.string().trim().default("Walk-in Customer"),
    phone: Joi.string().trim().allow(""),
    gstin: Joi.string().trim().alphanum().length(15).allow(""),
  }).default(),
  items: Joi.array().items(billItemSchema).min(1).required().messages({
    "array.min": "At least one item is required in the bill",
    "any.required": "Items list is required",
  }),
  discount: Joi.number().min(0).default(0),
  paymentMethod: Joi.string()
    .valid("UPI", "Cash", "Card", "Credit/Khata", "NetBanking")
    .default("UPI"),
  paymentStatus: Joi.string()
    .valid("paid", "pending", "partially_paid")
    .default("paid"),
  shop: Joi.string().trim().allow(""),
  shopId: Joi.string().trim().allow(""),
  notes: Joi.string().trim().allow(""),
});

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

