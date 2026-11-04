import User from "../models/User.js";
import Shop from "../models/Shop.js";
import jwt from "jsonwebtoken";

// Helper function to generate JWT Token
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || "billsaathi_super_secret_key_change_in_production_2026",
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

/**
 * @desc    Register a new Shop & Owner (Multi-tenant SaaS)
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, businessName, gstin, shopId } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { phone: phone.trim() }],
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "A user with this email or mobile number already exists",
      });
    }

    let targetShopId = null;
    let shopName = businessName || `${name}'s Store`;

    // If adding a staff member to an existing shop
    if (role === "staff" && (shopId || req.user?.shop)) {
      targetShopId = shopId || req.user.shop;
      const existingShop = await Shop.findById(targetShopId);
      if (existingShop) shopName = existingShop.name;
    } else {
      // Create new Shop Entity for Owner
      const shop = await Shop.create({
        name: shopName,
        phone: phone.trim(),
        email: email.toLowerCase(),
        gstin: gstin || "",
      });
      targetShopId = shop._id;
    }

    // Create the User with link to Shop ObjectId
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase(),
      phone: phone.trim(),
      password,
      role: role || "admin",
      shop: targetShopId,
      businessName: shopName,
      gstin: gstin || "",
    });

    // Link owner back to shop if not staff
    if (role !== "staff") {
      await Shop.findByIdAndUpdate(targetShopId, { owner: user._id });
    }

    // Generate JWT token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: `${role === "staff" ? "Staff" : "Shop Owner"} registered successfully`,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        shop: targetShopId,
        businessName: shopName,
        gstin: user.gstin || "",
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login Shop Owner (by email or phone + password)
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, phone, identifier, password } = req.body;
    const lookupValue = (identifier || phone || email || "").trim().toLowerCase();

    if (!lookupValue || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter your Mobile Number or Email and Password",
      });
    }

    // Find user by email or phone and explicitly select password field
    const user = await User.findOne({
      $or: [
        { phone: lookupValue },
        { email: lookupValue },
        { email: `${lookupValue}@billsaathi.local` },
      ],
    }).select("+password").populate("shop");

    console.log("LOGIN ATTEMPT DETAILS:", {
      lookupValue,
      bodyPasswordLength: password ? password.length : 0,
      userFound: !!user,
      dbUserPhone: user?.phone,
      dbUserEmail: user?.email,
      role: user?.role
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Account not found with this mobile number or email",
      });
    }

    // Check password match
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Please try again.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Please contact administrator.",
      });
    }

    // Ensure user has a shop linked
    let shopId = user.shop?._id || user.shop;
    let shopName = user.shop?.name || user.businessName;

    if (!shopId) {
      const newShop = await Shop.create({
        name: user.businessName || `${user.name}'s Shop`,
        phone: user.phone,
        owner: user._id,
      });
      user.shop = newShop._id;
      await user.save();
      shopId = newShop._id;
      shopName = newShop.name;
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        shop: shopId,
        businessName: shopName,
        gstin: user.gstin || "",
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login Staff via ID / Mobile / Email + Password (SaaS Standard)
 * @route   POST /api/auth/staff-login
 * @access  Public
 */
export const staffLogin = async (req, res, next) => {
  try {
    const { identifier, staffId, phone, email, password } = req.body;
    const lookupValue = (identifier || staffId || phone || email || "").trim().toLowerCase();

    if (!lookupValue || !password) {
      return res.status(400).json({
        success: false,
        message: "Please enter Staff Mobile Number or ID and Password",
      });
    }

    // Find staff user
    const staffUser = await User.findOne({
      $or: [
        { phone: lookupValue },
        { email: lookupValue },
        { email: `${lookupValue}@billsaathi.local` },
        { name: new RegExp(`^${lookupValue}$`, "i") },
      ],
    }).select("+password").populate("shop");

    if (!staffUser) {
      return res.status(401).json({
        success: false,
        message: "No staff account found with this ID or Mobile Number",
      });
    }

    const isMatch = await staffUser.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect staff password. Please check your credentials.",
      });
    }

    if (!staffUser.isActive) {
      return res.status(403).json({
        success: false,
        message: "This staff account is deactivated. Contact store owner.",
      });
    }

    const token = generateToken(staffUser._id);
    return res.status(200).json({
      success: true,
      message: "Staff Login successful",
      token,
      user: {
        id: staffUser._id,
        name: staffUser.name,
        email: staffUser.email,
        phone: staffUser.phone,
        role: "staff",
        staffRole: staffUser.staffRole || "Cashier",
        canDiscount: Boolean(staffUser.canDiscount),
        canDeleteBill: Boolean(staffUser.canDeleteBill),
        shop: staffUser.shop?._id || staffUser.shop,
        businessName: staffUser.shop?.name || staffUser.businessName,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all staff members of the currently authenticated shop
 * @route   GET /api/auth/staff
 * @access  Private
 */
export const getStaffMembers = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const staff = await User.find({ shop: shopId, role: "staff" }).select("-password");
    res.status(200).json({
      success: true,
      count: staff.length,
      staff,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged in user profile
 * @route   GET /api/auth/me
 * @access  Private (Requires token)
 */
export const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    next(error);
  }
};
