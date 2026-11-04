import Joi from "joi";

/**
 * Joi Schema for User / Shop Owner Registration
 */
export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(50).required().messages({
    "string.empty": "Name is required",
    "string.min": "Name must be at least 2 characters long",
  }),
  email: Joi.string().trim().email().required().messages({
    "string.empty": "Email is required",
    "string.email": "Please provide a valid email address",
  }),
  phone: Joi.string().trim().min(10).max(15).required().messages({
    "string.empty": "Phone number is required",
    "string.min": "Phone number must be at least 10 digits",
  }),
  password: Joi.string().min(4).required().messages({
    "string.empty": "Password is required",
    "string.min": "Password must be at least 4 characters long",
  }),
  role: Joi.string().valid("admin", "staff", "accountant").default("admin"),
  businessName: Joi.string().trim().max(100).allow(""),
  gstin: Joi.string().trim().alphanum().length(15).allow(""),
  shopId: Joi.string().trim().allow(""),
});

/**
 * Joi Schema for Shop Owner Login (accepts email, phone, or identifier + password)
 */
export const loginSchema = Joi.object({
  email: Joi.string().trim().allow(""),
  phone: Joi.string().trim().allow(""),
  identifier: Joi.string().trim().allow(""),
  password: Joi.string().required().messages({
    "string.empty": "Password is required",
  }),
}).or("email", "phone", "identifier");

/**
 * Joi Schema for Staff Login (SaaS ID/Phone/Email + Password)
 */
export const staffLoginSchema = Joi.object({
  identifier: Joi.string().trim().allow(""),
  email: Joi.string().trim().allow(""),
  phone: Joi.string().trim().allow(""),
  password: Joi.string().required().messages({
    "string.empty": "Password is required",
  }),
}).or("identifier", "email", "phone");
