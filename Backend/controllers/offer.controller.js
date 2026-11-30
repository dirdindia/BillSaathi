import Offer from "../models/Offer.js";

/**
 * Get all offers for a shop
 * Supports query param: ?activeOnly=true (for POS counter)
 */
export const getOffers = async (req, res) => {
  try {
    const shopId = req.user?.shop || req.shopId;
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with this user account" });
    }

    const { activeOnly } = req.query;
    const filter = { shop: shopId };

    if (activeOnly === "true") {
      filter.isActive = true;
      // Filter out expired offers if validUntil is set
      filter.$or = [
        { validUntil: null },
        { validUntil: { $gte: new Date() } }
      ];
    }

    const offers = await Offer.find(filter).sort({ minBillAmount: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: offers.length,
      offers,
    });
  } catch (err) {
    console.error("Get offers error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch offers", error: err.message });
  }
};

/**
 * Create a new offer
 */
export const createOffer = async (req, res) => {
  try {
    const shopId = req.user?.shop || req.shopId;
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with this user account" });
    }

    const {
      title,
      code,
      description,
      discountType,
      discountValue,
      maxDiscount,
      minBillAmount,
      freeGift,
      validFrom,
      validUntil,
      isActive,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: "Offer title is required" });
    }

    const offer = await Offer.create({
      shop: shopId,
      title: title.trim(),
      code: code ? code.trim().toUpperCase() : "",
      description: description ? description.trim() : "",
      discountType: discountType || "flat",
      discountValue: Number(discountValue) || 0,
      maxDiscount: Number(maxDiscount) || 0,
      minBillAmount: Number(minBillAmount) || 0,
      freeGift: freeGift ? freeGift.trim() : "",
      validFrom: validFrom ? new Date(validFrom) : new Date(),
      validUntil: validUntil ? new Date(validUntil) : null,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    res.status(201).json({
      success: true,
      message: `Offer "${offer.title}" created successfully!`,
      offer,
    });
  } catch (err) {
    console.error("Create offer error:", err);
    res.status(500).json({ success: false, message: "Failed to create offer", error: err.message });
  }
};

/**
 * Update an existing offer
 */
export const updateOffer = async (req, res) => {
  try {
    const shopId = req.user?.shop || req.shopId;
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with this user account" });
    }
    const { id } = req.params;

    const offer = await Offer.findOne({ _id: id, shop: shopId });
    if (!offer) {
      return res.status(404).json({ success: false, message: "Offer not found" });
    }

    const {
      title,
      code,
      description,
      discountType,
      discountValue,
      maxDiscount,
      minBillAmount,
      freeGift,
      validFrom,
      validUntil,
      isActive,
    } = req.body;

    if (title !== undefined) offer.title = title.trim();
    if (code !== undefined) offer.code = code.trim().toUpperCase();
    if (description !== undefined) offer.description = description.trim();
    if (discountType !== undefined) offer.discountType = discountType;
    if (discountValue !== undefined) offer.discountValue = Number(discountValue) || 0;
    if (maxDiscount !== undefined) offer.maxDiscount = Number(maxDiscount) || 0;
    if (minBillAmount !== undefined) offer.minBillAmount = Number(minBillAmount) || 0;
    if (freeGift !== undefined) offer.freeGift = freeGift.trim();
    if (validFrom !== undefined) offer.validFrom = validFrom ? new Date(validFrom) : offer.validFrom;
    if (validUntil !== undefined) offer.validUntil = validUntil ? new Date(validUntil) : null;
    if (isActive !== undefined) offer.isActive = Boolean(isActive);

    await offer.save();

    res.status(200).json({
      success: true,
      message: `Offer "${offer.title}" updated successfully!`,
      offer,
    });
  } catch (err) {
    console.error("Update offer error:", err);
    res.status(500).json({ success: false, message: "Failed to update offer", error: err.message });
  }
};

/**
 * Toggle offer active / inactive status
 */
export const toggleOfferStatus = async (req, res) => {
  try {
    const shopId = req.user?.shop || req.shopId;
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with this user account" });
    }
    const { id } = req.params;

    const offer = await Offer.findOne({ _id: id, shop: shopId });
    if (!offer) {
      return res.status(404).json({ success: false, message: "Offer not found" });
    }

    offer.isActive = !offer.isActive;
    await offer.save();

    res.status(200).json({
      success: true,
      message: `Offer "${offer.title}" is now ${offer.isActive ? "Active" : "Inactive"}`,
      isActive: offer.isActive,
      offer,
    });
  } catch (err) {
    console.error("Toggle offer status error:", err);
    res.status(500).json({ success: false, message: "Failed to update offer status", error: err.message });
  }
};

/**
 * Delete an offer
 */
export const deleteOffer = async (req, res) => {
  try {
    const shopId = req.user?.shop || req.shopId;
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with this user account" });
    }
    const { id } = req.params;

    const offer = await Offer.findOneAndDelete({ _id: id, shop: shopId });
    if (!offer) {
      return res.status(404).json({ success: false, message: "Offer not found" });
    }

    res.status(200).json({
      success: true,
      message: `Offer "${offer.title}" deleted successfully`,
    });
  } catch (err) {
    console.error("Delete offer error:", err);
    res.status(500).json({ success: false, message: "Failed to delete offer", error: err.message });
  }
};

