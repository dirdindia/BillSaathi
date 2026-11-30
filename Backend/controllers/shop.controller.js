import Shop from "../models/Shop.js";

/**
 * @desc    Get Current Authenticated Shop's Full Settings
 * @route   GET /api/shops/current
 * @access  Private
 */
export const getShopSettings = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with this user account",
      });
    }

    let shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop settings not found",
      });
    }

    res.status(200).json({
      success: true,
      shop,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Current Authenticated Shop's Settings
 * @route   PUT /api/shops/current
 * @access  Private (Owner / Admin)
 */
export const updateShopSettings = async (req, res, next) => {
  try {
    const shopId = req.user.shop;
    if (!shopId) {
      return res.status(400).json({
        success: false,
        message: "No shop associated with this user account",
      });
    }

    // Allowed updatable fields
    const allowedUpdates = [
      "name",
      "tagline",
      "category",
      "ownerName",
      "phone",
      "altPhone",
      "email",
      "address",
      "city",
      "state",
      "stateCode",
      "pincode",
      "website",
      "gstType",
      "gstin",
      "pan",
      "defaultGstRate",
      "taxType",
      "showHsn",
      "fssaiNumber",
      "drugLicenseNumber",
      "defaultPrinterType",
      "thermalPaperWidth",
      "thermalShowLogo",
      "thermalShowQr",
      "thermalShowCustomer",
      "thermalCopies",
      "a4PageSize",
      "a4ColorTheme",
      "a4ShowBank",
      "a4ShowTaxBreakup",
      "a4ShowHsnSummary",
      "a4ShowSignature",
      "invoicePrefix",
      "invoiceStartingNumber",
      "headerNote",
      "footerNote",
      "termsAndConditions",
      "thermalTerms",
      "thermalFooterNote",
      "a4Terms",
      "a4FooterNote",
      "declaration",
      "defaultPaymentMode",
      "upiId",
      "upiName",
      "bankName",
      "bankAccountHolder",
      "bankAccountNumber",
      "bankIfsc",
      "bankBranch",
      "enableScannerSound",
      "allowCashierDiscount",
      "maxCashierDiscount",
      "roundOffTotal",
      "lowStockThreshold",
      "enableWholesale",
      "customUnits",
    ];

    const updateData = {};
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updateData[key] = req.body[key];
      }
    }

    // If GSTIN provided, automatically extract PAN (characters 3 to 12) if PAN not explicitly provided
    if (updateData.gstin && updateData.gstin.length === 15 && !updateData.pan) {
      updateData.pan = updateData.gstin.substring(2, 12).toUpperCase();
    }

    const updatedShop = await Shop.findByIdAndUpdate(
      shopId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: "Store & Printer Settings updated successfully",
      shop: updatedShop,
    });
  } catch (error) {
    next(error);
  }
};

