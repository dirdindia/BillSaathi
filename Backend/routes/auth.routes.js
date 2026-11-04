import { Router } from "express";
import { register, login, staffLogin, getStaffMembers, getMe } from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validate.js";
import { registerSchema, loginSchema, staffLoginSchema } from "../validations/auth.validation.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();

// Register a new user / shop owner or staff
router.post("/register", validate(registerSchema), register);

// Login shop owner
router.post("/login", validate(loginSchema), login);

// Login staff via ID + Password
router.post("/staff-login", validate(staffLoginSchema), staffLogin);

// Get staff members for the authenticated shop
router.get("/staff", protect, getStaffMembers);

// Get currently authenticated user profile
router.get("/me", protect, getMe);

export default router;
