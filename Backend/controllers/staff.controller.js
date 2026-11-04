import User from "../models/User.js";

/**
 * @desc    Get all staff members belonging to the authenticated owner's shop
 * @route   GET /api/staff
 * @access  Private (Owner only)
 */
export const getStaff = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with user account.",
      });
    }

    const staff = await User.find({ shop: shopId, role: "staff" })
      .select("-password")
      .sort({ createdAt: -1 });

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
 * @desc    Create a new staff member account under authenticated owner's shop
 * @route   POST /api/staff
 * @access  Private (Owner only)
 */
export const createStaff = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with user account.",
      });
    }

    const { name, phone, email, password, staffRole, canDiscount, canDeleteBill } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter staff member's full name.",
      });
    }

    const cleanPhone = String(phone || "").replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit mobile number.",
      });
    }

    if (!password || String(password).length < 4) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 4 characters long.",
      });
    }

    // Check if user already exists with this phone number
    const existingPhone = await User.findOne({ phone: cleanPhone });
    if (existingPhone) {
      return res.status(400).json({
        success: false,
        message: `An account with mobile number ${cleanPhone} already exists.`,
      });
    }

    // Determine unique email
    let safeEmail = email && email.trim() ? email.trim().toLowerCase() : "";
    if (safeEmail) {
      const existingEmail = await User.findOne({ email: safeEmail });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: `An account with email ${safeEmail} already exists.`,
        });
      }
    } else {
      safeEmail = `${cleanPhone}@staff.local`;
      const existingAutoEmail = await User.findOne({ email: safeEmail });
      if (existingAutoEmail) {
        safeEmail = `${cleanPhone}_${Date.now()}@staff.local`;
      }
    }

    const newStaff = await User.create({
      name: name.trim(),
      phone: cleanPhone,
      email: safeEmail,
      password: String(password).trim(),
      plainPassword: String(password).trim(),
      role: "staff",
      staffRole: staffRole && String(staffRole).trim() ? String(staffRole).trim() : "Cashier",
      shop: shopId,
      businessName: req.user.businessName || "Store Staff",
      canDiscount: Boolean(canDiscount),
      canDeleteBill: Boolean(canDeleteBill),
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: `Staff account for "${newStaff.name}" created successfully! Login ID: ${newStaff.phone}`,
      staff: {
        id: newStaff._id,
        _id: newStaff._id,
        name: newStaff.name,
        phone: newStaff.phone,
        email: newStaff.email,
        role: newStaff.role,
        staffRole: newStaff.staffRole,
        plainPassword: newStaff.plainPassword,
        canDiscount: newStaff.canDiscount,
        canDeleteBill: newStaff.canDeleteBill,
        isActive: newStaff.isActive,
        createdAt: newStaff.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing staff member's details or credentials
 * @route   PUT /api/staff/:id
 * @access  Private (Owner only)
 */
export const updateStaff = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { id } = req.params;
    const { name, phone, email, password, staffRole, canDiscount, canDeleteBill, isActive } = req.body;

    const staff = await User.findOne({ _id: id, shop: shopId, role: "staff" });
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found or does not belong to your store.",
      });
    }

    if (name && name.trim()) {
      staff.name = name.trim();
    }

    if (phone) {
      const cleanPhone = String(phone).replace(/\D/g, "");
      if (cleanPhone.length >= 10 && cleanPhone !== staff.phone) {
        // Check uniqueness
        const conflict = await User.findOne({ phone: cleanPhone, _id: { $ne: id } });
        if (conflict) {
          return res.status(400).json({
            success: false,
            message: `Mobile number ${cleanPhone} is already in use by another user.`,
          });
        }
        staff.phone = cleanPhone;
      }
    }

    if (email && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail !== staff.email) {
        const conflictEmail = await User.findOne({ email: cleanEmail, _id: { $ne: id } });
        if (conflictEmail) {
          return res.status(400).json({
            success: false,
            message: `Email ${cleanEmail} is already in use by another user.`,
          });
        }
        staff.email = cleanEmail;
      }
    }

    if (staffRole !== undefined) {
      staff.staffRole = String(staffRole).trim() || "Cashier";
    }

    if (canDiscount !== undefined) {
      staff.canDiscount = Boolean(canDiscount);
    }

    if (canDeleteBill !== undefined) {
      staff.canDeleteBill = Boolean(canDeleteBill);
    }

    if (isActive !== undefined) {
      staff.isActive = Boolean(isActive);
    }

    // Password reset if provided
    if (password && String(password).trim().length >= 4) {
      staff.password = String(password).trim();
      staff.plainPassword = String(password).trim();
    }

    await staff.save();

    res.status(200).json({
      success: true,
      message: `Staff member "${staff.name}" updated successfully!`,
      staff: {
        id: staff._id,
        _id: staff._id,
        name: staff.name,
        phone: staff.phone,
        email: staff.email,
        role: staff.role,
        staffRole: staff.staffRole,
        plainPassword: staff.plainPassword,
        canDiscount: staff.canDiscount,
        canDeleteBill: staff.canDeleteBill,
        isActive: staff.isActive,
        updatedAt: staff.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle staff active status (Enable / Disable login access)
 * @route   PATCH /api/staff/:id/status
 * @access  Private (Owner only)
 */
export const toggleStaffStatus = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { id } = req.params;

    const staff = await User.findOne({ _id: id, shop: shopId, role: "staff" });
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found.",
      });
    }

    staff.isActive = !staff.isActive;
    await staff.save();

    res.status(200).json({
      success: true,
      message: `Login access for "${staff.name}" is now ${staff.isActive ? "Active" : "Disabled"}.`,
      isActive: staff.isActive,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Permanently delete a staff member account
 * @route   DELETE /api/staff/:id
 * @access  Private (Owner only)
 */
export const deleteStaff = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    const { id } = req.params;

    const staff = await User.findOneAndDelete({ _id: id, shop: shopId, role: "staff" });
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: "Staff member not found or already removed.",
      });
    }

    res.status(200).json({
      success: true,
      message: `Staff member "${staff.name}" was permanently removed.`,
    });
  } catch (error) {
    next(error);
  }
};

