import Bill from "../models/Bill.js";

/**
 * Helper: Generate unique invoice number (e.g. BS-2026-10482)
 */
const generateInvoiceNumber = async () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `BS-${dateStr}-${randomSuffix}`;
};

/**
 * @desc    Create a new Bill / Invoice
 * @route   POST /api/bills
 * @access  Private / Public (Counter POS)
 */
export const createBill = async (req, res, next) => {
  try {
    const { customer, items, discount = 0, paymentMethod, paymentStatus, notes } = req.body;

    // Calculate item totals, subtotal, and tax
    let subtotal = 0;
    let taxAmount = 0;

    const processedItems = items.map((item) => {
      const itemSubtotal = item.quantity * item.unitPrice;
      const itemTax = (itemSubtotal * (item.gstRate || 0)) / 100;
      const itemTotal = itemSubtotal + itemTax;

      subtotal += itemSubtotal;
      taxAmount += itemTax;

      return {
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        gstRate: item.gstRate || 0,
        total: Math.round(itemTotal * 100) / 100,
      };
    });

    // Final total calculation: (subtotal + tax) - discount
    const rawTotal = subtotal + taxAmount - Number(discount);
    const totalAmount = Math.max(0, Math.round(rawTotal * 100) / 100);

    // Auto-generate invoice number
    const invoiceNumber = await generateInvoiceNumber();

    // Multi-tenant SaaS: assign Shop ObjectId
    const shopId = req.user?.shop || req.body.shopId || req.body.shop || null;

    const bill = await Bill.create({
      invoiceNumber,
      shop: shopId,
      createdBy: req.user ? req.user._id : null,
      customer: customer || { name: "Walk-in Customer" },
      items: processedItems,
      subtotal: Math.round(subtotal * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      discount: Number(discount) || 0,
      totalAmount,
      paymentMethod: paymentMethod || "UPI",
      paymentStatus: paymentStatus || "paid",
      notes: notes || "Thank you for doing business with us!",
    });

    res.status(201).json({
      success: true,
      message: "Invoice created successfully",
      bill,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bills (with search & pagination)
 * @route   GET /api/bills
 * @access  Private
 */
export const getBills = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Filter by search keyword (invoice number or customer name)
    const filter = {};

    // Multi-tenant SaaS isolation: filter by tenant's shop
    if (req.user?.shop) {
      filter.shop = req.user.shop;
    }

    if (req.query.search) {
      filter.$or = [
        { invoiceNumber: { $regex: req.query.search, $options: "i" } },
        { "customer.name": { $regex: req.query.search, $options: "i" } },
        { "customer.phone": { $regex: req.query.search, $options: "i" } },
      ];
    }

    // Filter by payment status if provided
    if (req.query.status) {
      filter.paymentStatus = req.query.status;
    }

    const total = await Bill.countDocuments(filter);
    const bills = await Bill.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email");

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      count: bills.length,
      bills,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single bill by ID
 * @route   GET /api/bills/:id
 * @access  Private
 */
export const getBillById = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id).populate("createdBy", "name email");

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    res.status(200).json({
      success: true,
      bill,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update bill payment status
 * @route   PATCH /api/bills/:id/status
 * @access  Private
 */
export const updateBillStatus = async (req, res, next) => {
  try {
    const { paymentStatus, paymentMethod, notes } = req.body;

    const bill = await Bill.findById(req.params.id);
    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    if (paymentStatus) bill.paymentStatus = paymentStatus;
    if (paymentMethod) bill.paymentMethod = paymentMethod;
    if (notes) bill.notes = notes;

    await bill.save();

    res.status(200).json({
      success: true,
      message: "Invoice status updated successfully",
      bill,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a bill
 * @route   DELETE /api/bills/:id
 * @access  Private (Admin only)
 */
export const deleteBill = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found",
      });
    }

    await bill.deleteOne();

    res.status(200).json({
      success: true,
      message: "Invoice deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

