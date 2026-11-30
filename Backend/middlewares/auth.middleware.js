import jwt from "jsonwebtoken";
import User from "../models/User.js";

/**
 * Authentication Middleware:
 * Verifies JWT token from Authorization header (Bearer <token>)
 */
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from "Bearer <token>"
      token = req.headers.authorization.split(" ")[1];

      // Verify token
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "billsaathi_super_secret_key_change_in_production_2026"
      );

      // Fetch user from DB (excluding password) and attach to req
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "User not found or account deactivated",
        });
      }

      // Attach tenant shopId for convenient cross-controller usage
      req.shopId = req.user.shop || null;
      if (!req.shopId) {
        const Shop = (await import("../models/Shop.js")).default;
        const shop = await Shop.findOne({ owner: req.user._id });
        if (shop) {
          req.shopId = shop._id;
          req.user.shop = shop._id;
        }
      }

      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, invalid or expired token",
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, no token provided",
    });
  }
};

/**
 * Role-Based Access Control Middleware:
 * e.g. authorizeRoles("admin") or authorizeRoles("admin", "staff")
 */
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role (${req.user?.role || "guest"}) is not authorized to access this resource`,
      });
    }
    next();
  };
};

