import mongoose from "mongoose";
import Bill from "../models/Bill.js";
import Product from "../models/Product.js";
import Shop from "../models/Shop.js";
import Customer from "../models/Customer.js";
import CustomerTransaction from "../models/CustomerTransaction.js";
import * as XLSX from "xlsx";
import ExcelJS from "exceljs";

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
    const {
      customer,
      items,
      discount = 0,
      paymentMethod,
      paymentStatus,
      notes,
      billType = "gst",
      isGstBill = true,
      billingMode = "retail",
      transportDetails,
      dueDate,
      creditDays,
      poNumber,
      doctorName,
      patientName,
      transporterName,
      vehicleNumber,
      lrNumber,
    } = req.body;

    // Multi-tenant SaaS: assign Shop ObjectId
    const shopId = req.user?.shop || req.body.shopId || req.body.shop || null;

    // Fetch Shop Profile to take all owner data and capture a permanent snapshot
    let shopSnapshot = null;
    let shopDoc = null;
    if (shopId) {
      shopDoc = await Shop.findById(shopId).lean();
      if (shopDoc) {
        shopSnapshot = {
          name: shopDoc.name || "",
          tagline: shopDoc.tagline || "",
          category: shopDoc.category || "",
          phone: shopDoc.phone || "",
          altPhone: shopDoc.altPhone || "",
          email: shopDoc.email || "",
          address: shopDoc.address || "",
          city: shopDoc.city || "",
          state: shopDoc.state || "Uttar Pradesh",
          stateCode: shopDoc.stateCode || "09",
          pincode: shopDoc.pincode || "",
          gstType: shopDoc.gstType || "regular",
          gstin: shopDoc.gstin || "",
          pan: shopDoc.pan || "",
          fssaiNumber: shopDoc.fssaiNumber || "",
          drugLicenseNumber: shopDoc.drugLicenseNumber || "",
          bankName: shopDoc.bankName || "",
          bankAccountHolder: shopDoc.bankAccountHolder || "",
          bankAccountNumber: shopDoc.bankAccountNumber || "",
          bankIfsc: shopDoc.bankIfsc || "",
          bankBranch: shopDoc.bankBranch || "",
          upiId: shopDoc.upiId || "",
          upiName: shopDoc.upiName || "",
          termsAndConditions: shopDoc.termsAndConditions || "",
          thermalTerms: shopDoc.thermalTerms || "",
          a4Terms: shopDoc.a4Terms || "",
          declaration: shopDoc.declaration || "",
          footerNote: shopDoc.footerNote || "",
          thermalFooterNote: shopDoc.thermalFooterNote || "",
          a4FooterNote: shopDoc.a4FooterNote || "",
        };
      }
    }

    // Determine if this is a Non-GST bill
    const isEffectiveNonGst =
      billType === "non-gst" ||
      isGstBill === false ||
      shopDoc?.gstType === "unregistered";

    const isInclusive = (shopDoc?.taxType || "inclusive") === "inclusive";

    // Calculate item totals, subtotal, and tax
    let subtotal = 0;
    let taxAmount = 0;
    let grossTotal = 0;

    const processedItems = items.map((item) => {
      const lineGrossBefore = item.quantity * item.unitPrice;
      const isFree = Boolean(item.isFree);
      const freeGift = item.freeGift ? String(item.freeGift).trim() : "";
      const discountType = item.discountType || "none";
      const discountValue = Number(item.discountValue) || 0;

      let itemDiscount = 0;
      if (isFree) {
        itemDiscount = lineGrossBefore;
      } else if (discountType === "percentage" && discountValue > 0) {
        itemDiscount = (lineGrossBefore * Math.min(100, discountValue)) / 100;
      } else if (discountType === "flat" && discountValue > 0) {
        itemDiscount = Math.min(lineGrossBefore, discountValue);
      }

      const lineGross = Math.max(0, lineGrossBefore - itemDiscount);
      grossTotal += lineGross;

      // If Non-GST bill: tax is strictly 0. If GST bill: use item's gstRate (or fallback to shop's defaultGstRate)
      const effectiveGstRate = isEffectiveNonGst
        ? 0
        : Number(item.gstRate ?? (shopDoc?.defaultGstRate || 0));

      let itemTaxable = lineGross;
      let itemTax = 0;
      let itemTotal = lineGross;

      if (!isEffectiveNonGst && effectiveGstRate > 0) {
        if (isInclusive) {
          // Tax Inclusive (MRP): Tax is extracted from inside the retail selling price
          itemTaxable = lineGross / (1 + effectiveGstRate / 100);
          itemTax = lineGross - itemTaxable;
          itemTotal = lineGross;
        } else {
          // Tax Exclusive: Tax is added on top of selling price
          itemTax = (lineGross * effectiveGstRate) / 100;
          itemTotal = lineGross + itemTax;
        }
      }

      subtotal += itemTaxable;
      taxAmount += itemTax;

      const pId = item.productId || item.id || null;

      return {
        productId: pId && mongoose.Types.ObjectId.isValid(pId) ? pId : null,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        gstRate: effectiveGstRate,
        hsn: item.hsn || "",
        barcode: item.barcode || "",
        unit: item.unit || "Piece",
        brand: item.brand || "",
        batchNumber: item.batchNumber || "",
        expiryDate: item.expiryDate || "",
        imeiSerial: item.imeiSerial || "",
        modelNumber: item.modelNumber || "",
        warrantyMonths: Number(item.warrantyMonths) || 0,
        size: item.size || "",
        color: item.color || "",
        dimensions: item.dimensions || "",
        packSize: Number(item.packSize) || 1,
        hasSecondaryUnit: Boolean(item.hasSecondaryUnit),
        secondaryUnit: item.secondaryUnit ? String(item.secondaryUnit).trim() : "Strip",
        unitsPerSecondary: Number(item.unitsPerSecondary) || 1,
        secondaryQuantity: Number(item.secondaryQuantity) || 0,
        selectedUnitType: item.selectedUnitType || "base",
        billingType: item.billingType || (billingMode === "wholesale" ? "wholesale" : "retail"),
        boxQuantity: Number(item.boxQuantity) || 0,
        wholesaleUnit: item.wholesaleUnit || "Box",
        isFree,
        freeGift,
        discountType,
        discountValue,
        itemDiscount: Math.round(itemDiscount * 100) / 100,
        total: Math.round(itemTotal * 100) / 100,
      };
    });

    // Final total calculation:
    // Inclusive: total is grossTotal - discount. subtotal is Taxable base.
    // Exclusive: total is subtotal + taxAmount - discount.
    const finalTaxAmount = isEffectiveNonGst ? 0 : Math.round(taxAmount * 100) / 100;
    const finalSubtotal = isEffectiveNonGst
      ? Math.round(grossTotal * 100) / 100
      : Math.round(subtotal * 100) / 100;
    const rawTotal = isInclusive
      ? grossTotal - Number(discount)
      : subtotal + finalTaxAmount - Number(discount);
    const totalAmount = Math.max(0, Math.round(rawTotal * 100) / 100);

    // Auto-generate invoice number
    const invoiceNumber = await generateInvoiceNumber();

    let bill = await Bill.create({
      invoiceNumber,
      billType: isEffectiveNonGst ? "non-gst" : "gst",
      billingMode: billingMode === "wholesale" ? "wholesale" : "retail",
      isGstBill: !isEffectiveNonGst,
      shop: shopId,
      shopSnapshot,
      createdBy: req.user ? req.user._id : null,
      customer: {
        name: customer?.name || "Walk-in Customer",
        companyName: customer?.companyName || "",
        phone: customer?.phone || "",
        address: customer?.address || "",
        stateCode: customer?.stateCode || "",
        gstin: customer?.gstin || "",
      },
      transportDetails: {
        transporterName: transportDetails?.transporterName || transporterName || "",
        vehicleNumber: transportDetails?.vehicleNumber || vehicleNumber || "",
        lrBiltyNumber: transportDetails?.lrBiltyNumber || lrNumber || "",
        ewayBillNumber: transportDetails?.ewayBillNumber || "",
        destination: transportDetails?.destination || "",
      },
      dueDate: dueDate || (creditDays > 0 ? new Date(Date.now() + creditDays * 24 * 60 * 60 * 1000) : null),
      creditDays: Number(creditDays) || 0,
      poNumber: poNumber ? poNumber.trim() : "",
      items: processedItems,
      subtotal: finalSubtotal,
      taxAmount: finalTaxAmount,
      discount: Number(discount) || 0,
      discountType: req.body.discountType || "flat",
      discountPercent: Number(req.body.discountPercent) || 0,
      offerNote: req.body.offerNote ? String(req.body.offerNote).trim() : "",
      totalAmount,
      paymentMethod: paymentMethod || "UPI",
      paymentStatus: paymentStatus || "paid",
      paidAmount:
        paymentStatus === "pending"
          ? 0
          : Number(req.body.paidAmount !== undefined ? req.body.paidAmount : totalAmount),
      dueAmount:
        paymentStatus === "pending"
          ? totalAmount
          : Number(req.body.dueAmount !== undefined ? req.body.dueAmount : 0),
      notes: notes || "Thank you for doing business with us!",
      doctorName: doctorName ? doctorName.trim() : "",
      patientName: patientName ? patientName.trim() : "",
      transporterName: transporterName ? transporterName.trim() : "",
      vehicleNumber: vehicleNumber ? vehicleNumber.trim() : "",
      lrNumber: lrNumber ? lrNumber.trim() : "",
    });

    // Auto-deduct stock for inventory products
    for (const item of items) {
      const pId = item.productId || item.id;
      if (pId && mongoose.Types.ObjectId.isValid(pId)) {
        await Product.updateOne(
          { _id: pId },
          { $inc: { stock: -Math.abs(item.quantity) } }
        ).catch(() => {});
      }
    }

    // Automatic Credit / Khata Book Sync: If bill is on Udhar / Credit or has dueAmount
    const billDue =
      bill.dueAmount !== undefined
        ? bill.dueAmount
        : bill.paymentStatus === "pending"
        ? bill.totalAmount
        : 0;
    const custPhone = String(customer?.phone || "").trim().replace(/\D/g, "");
    let linkedCustomer = null;
    let prevCustBalance = 0;

    if (billDue > 0 && custPhone && custPhone.length >= 10) {
      try {
        let cust = await Customer.findOne({
          shop: req.shopId,
          phone: custPhone,
          isActive: true,
        });

        prevCustBalance = cust ? Number(cust.currentBalance || 0) : 0;

        if (!cust) {
          cust = await Customer.create({
            shop: req.shopId,
            name: (customer?.name || "Customer").trim(),
            phone: custPhone,
            gstin: customer?.gstin ? String(customer.gstin).trim().toUpperCase() : "",
            currentBalance: billDue,
          });
        } else {
          cust.currentBalance = Number((cust.currentBalance + billDue).toFixed(2));
          if (customer?.name && cust.name === "Walk-in Customer") {
            cust.name = customer.name.trim();
          }
          await cust.save();
        }

        linkedCustomer = cust;

        await CustomerTransaction.create({
          shop: req.shopId,
          customer: cust._id,
          bill: bill._id,
          type: "DEBIT",
          amount: billDue,
          balanceAfter: cust.currentBalance,
          paymentMethod: "Bill Credit",
          notes: `Bill #${bill.invoiceNumber} (Udhar / Credit Sale)`,
          recordedBy: req.user?._id || null,
          date: bill.createdAt || new Date(),
        });
      } catch (custErr) {
        console.error("Auto customer credit sync error:", custErr);
      }
    }

    bill = await Bill.findById(bill._id).populate("shop").populate("createdBy", "name email");

    const billObj = bill.toObject();
    if (linkedCustomer) {
      billObj.customerKhata = {
        customerId: linkedCustomer._id,
        name: linkedCustomer.name,
        phone: linkedCustomer.phone,
        creditLimit: Number(linkedCustomer.creditLimit || 0),
        previousBalance: Number(prevCustBalance.toFixed(2)),
        currentBalance: Number(linkedCustomer.currentBalance.toFixed(2)),
        billDue: Number(billDue.toFixed(2)),
      };
    }

    res.status(201).json({
      success: true,
      message: `${isEffectiveNonGst ? "Non-GST Retail" : "GST Tax"} Invoice created successfully`,
      bill: billObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bills (with search, filter & server-side pagination)
 * @route   GET /api/bills
 * @access  Private
 */
export const getBills = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const andConditions = [];

    // Multi-tenant SaaS isolation: filter by tenant's shop
    if (req.user?.shop) {
      const shopObj = mongoose.Types.ObjectId.isValid(req.user.shop)
        ? new mongoose.Types.ObjectId(req.user.shop)
        : req.user.shop;
      andConditions.push({ shop: shopObj });
    }

    // Search keyword (invoice number, customer name, customer phone)
    if (req.query.search && req.query.search.trim()) {
      const s = req.query.search.trim();
      andConditions.push({
        $or: [
          { invoiceNumber: { $regex: s, $options: "i" } },
          { "customer.name": { $regex: s, $options: "i" } },
          { "customer.phone": { $regex: s, $options: "i" } },
        ],
      });
    }

    // Bill Type Filter: GST vs Non-GST
    if (req.query.billType && req.query.billType !== "All") {
      if (req.query.billType === "gst") {
        andConditions.push({
          $or: [
            { billType: "gst" },
            { isGstBill: true },
            { taxAmount: { $gt: 0 } },
          ],
        });
      } else if (req.query.billType === "non-gst") {
        andConditions.push({
          $or: [
            { billType: "non-gst" },
            { isGstBill: false },
          ],
        });
      }
    }

    // Payment Method Filter: Cash, UPI, Card, Udhar (Khata), Settled
    if (req.query.paymentMethod && req.query.paymentMethod !== "All") {
      const pm = req.query.paymentMethod;
      if (pm === "Udhar") {
        andConditions.push({
          paymentStatus: { $in: ["pending", "partially_paid"] },
        });
      } else if (pm === "Settled" || pm === "UdharPaid") {
        andConditions.push({
          paymentStatus: "paid",
          $or: [
            { paymentMethod: "Udhar" },
            { paymentMethod: "Credit/Khata" },
          ],
        });
      } else if (pm === "Credit/Khata") {
        andConditions.push({
          $or: [
            { paymentMethod: "Udhar" },
            { paymentMethod: "Credit/Khata" },
          ],
        });
      } else {
        andConditions.push({ paymentMethod: pm });
      }
    }

    // Specific Date Range Filter (startDate & endDate)
    if (req.query.startDate || req.query.endDate) {
      const dateCondition = {};
      if (req.query.startDate) {
        const start = new Date(req.query.startDate);
        start.setHours(0, 0, 0, 0);
        dateCondition.$gte = start;
      }
      if (req.query.endDate) {
        const end = new Date(req.query.endDate);
        end.setHours(23, 59, 59, 999);
        dateCondition.$lte = end;
      }
      andConditions.push({ createdAt: dateCondition });
    }

    // Specific Month & Year Filter
    if ((req.query.year && req.query.year !== "All") || (req.query.month && req.query.month !== "All")) {
      const y = Number(req.query.year) || new Date().getFullYear();
      if (req.query.month && req.query.month !== "All") {
        const m = Number(req.query.month) - 1; // 0-indexed month
        const start = new Date(y, m, 1, 0, 0, 0);
        const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
        andConditions.push({ createdAt: { $gte: start, $lte: end } });
      } else if (req.query.year && req.query.year !== "All") {
        const start = new Date(y, 0, 1, 0, 0, 0);
        const end = new Date(y, 11, 31, 23, 59, 59, 999);
        andConditions.push({ createdAt: { $gte: start, $lte: end } });
      }
    }

    // Backwards compatibility for status
    if (req.query.status && req.query.status !== "All") {
      andConditions.push({ paymentStatus: req.query.status });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};

    // Dynamic Sorting (newest, oldest, highest amount, lowest amount)
    let sort = { createdAt: -1 };
    if (req.query.sortBy === "oldest") sort = { createdAt: 1 };
    else if (req.query.sortBy === "amount_high") sort = { totalAmount: -1 };
    else if (req.query.sortBy === "amount_low") sort = { totalAmount: 1 };

    const total = await Bill.countDocuments(filter);
    const bills = await Bill.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("shop")
      .populate("createdBy", "name email");

    // Filter-aware aggregate statistics (Gross Revenue, Total Invoices, Pending Udhar)
    // Matches the current filtered query so stats dynamically update whenever filters are changed!
    const statsAgg = await Bill.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalBills: { $sum: 1 },
          totalTax: { $sum: "$taxAmount" },
          pendingUdhar: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["pending", "partially_paid"]] },
                {
                  $cond: [
                    { $gt: ["$dueAmount", 0] },
                    "$dueAmount",
                    "$totalAmount",
                  ],
                },
                0,
              ],
            },
          },
          cashRevenue: {
            $sum: {
              $cond: [{ $eq: ["$paymentMethod", "Cash"] }, "$totalAmount", 0],
            },
          },
          upiRevenue: {
            $sum: {
              $cond: [
                { $in: ["$paymentMethod", ["UPI", "Card"]] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
    ]);

    const stats = statsAgg[0] || {
      totalRevenue: 0,
      totalBills: 0,
      totalTax: 0,
      pendingUdhar: 0,
      cashRevenue: 0,
      upiRevenue: 0,
    };

    // Overall all-time store stats for baseline reference
    const shopObj = req.user?.shop
      ? (mongoose.Types.ObjectId.isValid(req.user.shop)
          ? new mongoose.Types.ObjectId(req.user.shop)
          : req.user.shop)
      : null;
    const overallShopMatch = shopObj ? { shop: shopObj } : {};

    const overallAgg = await Bill.aggregate([
      { $match: overallShopMatch },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
          totalBills: { $sum: 1 },
          totalTax: { $sum: "$taxAmount" },
          pendingUdhar: {
            $sum: {
              $cond: [
                { $in: ["$paymentStatus", ["pending", "partially_paid"]] },
                {
                  $cond: [
                    { $gt: ["$dueAmount", 0] },
                    "$dueAmount",
                    "$totalAmount",
                  ],
                },
                0,
              ],
            },
          },
        },
      },
    ]);

    const overallStats = overallAgg[0] || {
      totalRevenue: 0,
      totalBills: 0,
      totalTax: 0,
      pendingUdhar: 0,
    };

    res.status(200).json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      limit,
      count: bills.length,
      bills,
      stats,
      overallStats,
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
    const bill = await Bill.findById(req.params.id)
      .populate("shop")
      .populate("createdBy", "name email");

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

    if (paymentStatus) {
      const wasPending =
        bill.paymentStatus === "pending" || bill.paymentStatus === "partially_paid";
      bill.paymentStatus = paymentStatus;

      if (paymentStatus === "paid" && wasPending) {
        const settledAmount =
          bill.dueAmount !== undefined && bill.dueAmount > 0
            ? bill.dueAmount
            : bill.totalAmount;
        bill.paidAmount = bill.totalAmount;
        bill.dueAmount = 0;

        // Auto-credit customer's khata ledger
        const custPhone = String(bill.customer?.phone || "").trim().replace(/\D/g, "");
        if (custPhone && custPhone.length >= 10) {
          try {
            const cust = await Customer.findOne({
              shop: req.shopId,
              phone: custPhone,
              isActive: true,
            });
            if (cust) {
              const newBal = Number((cust.currentBalance - settledAmount).toFixed(2));
              cust.currentBalance = newBal;
              await cust.save();

              await CustomerTransaction.create({
                shop: req.shopId,
                customer: cust._id,
                bill: bill._id,
                type: "CREDIT",
                amount: settledAmount,
                balanceAfter: newBal,
                paymentMethod: paymentMethod || "Cash",
                notes: `Invoice #${bill.invoiceNumber} Settled & Marked as Paid`,
                recordedBy: req.user?._id || null,
                date: new Date(),
              });
            }
          } catch (custErr) {
            console.error("Auto customer settlement sync error:", custErr);
          }
        }
      }
    }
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

/**
 * @desc    Get Revenue Analytics for Graph (Week, Month, Year)
 * @route   GET /api/bills/analytics
 * @access  Private
 */
export const getBillAnalytics = async (req, res, next) => {
  try {
    const { period = "week" } = req.query; // 'week' | 'month' | 'year'
    const shopId = req.user?.shop;
    const shopObj = shopId && mongoose.Types.ObjectId.isValid(shopId)
      ? new mongoose.Types.ObjectId(shopId)
      : shopId;
    const shopMatch = shopObj ? { shop: shopObj } : {};

    const now = new Date();

    // -------------------------------------------------------------
    // Real Store KPI Calculations: Today, Yesterday, Month, All-Time
    // -------------------------------------------------------------
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    const endOfYesterday = new Date(startOfToday);
    endOfYesterday.setMilliseconds(-1);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const kpiAgg = await Bill.aggregate([
      { $match: shopMatch },
      {
        $facet: {
          today: [
            { $match: { createdAt: { $gte: startOfToday, $lte: endOfToday } } },
            {
              $group: {
                _id: null,
                revenue: { $sum: "$totalAmount" },
                billsCount: { $sum: 1 },
                cash: {
                  $sum: {
                    $cond: [{ $eq: ["$paymentMethod", "Cash"] }, "$totalAmount", 0],
                  },
                },
                upi: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentMethod", ["UPI", "Card"]] },
                      "$totalAmount",
                      0,
                    ],
                  },
                },
                udhar: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentStatus", ["pending", "partially_paid"]] },
                      {
                        $cond: [
                          { $gt: ["$dueAmount", 0] },
                          "$dueAmount",
                          "$totalAmount",
                        ],
                      },
                      0,
                    ],
                  },
                },
              },
            },
          ],
          yesterday: [
            { $match: { createdAt: { $gte: startOfYesterday, $lte: endOfYesterday } } },
            {
              $group: {
                _id: null,
                revenue: { $sum: "$totalAmount" },
                billsCount: { $sum: 1 },
                cash: {
                  $sum: {
                    $cond: [{ $eq: ["$paymentMethod", "Cash"] }, "$totalAmount", 0],
                  },
                },
                upi: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentMethod", ["UPI", "Card"]] },
                      "$totalAmount",
                      0,
                    ],
                  },
                },
                udhar: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentStatus", ["pending", "partially_paid"]] },
                      {
                        $cond: [
                          { $gt: ["$dueAmount", 0] },
                          "$dueAmount",
                          "$totalAmount",
                        ],
                      },
                      0,
                    ],
                  },
                },
              },
            },
          ],
          thisMonth: [
            { $match: { createdAt: { $gte: startOfMonth, $lte: endOfMonth } } },
            {
              $group: {
                _id: null,
                revenue: { $sum: "$totalAmount" },
                billsCount: { $sum: 1 },
                cash: {
                  $sum: {
                    $cond: [{ $eq: ["$paymentMethod", "Cash"] }, "$totalAmount", 0],
                  },
                },
                upi: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentMethod", ["UPI", "Card"]] },
                      "$totalAmount",
                      0,
                    ],
                  },
                },
                udhar: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentStatus", ["pending", "partially_paid"]] },
                      {
                        $cond: [
                          { $gt: ["$dueAmount", 0] },
                          "$dueAmount",
                          "$totalAmount",
                        ],
                      },
                      0,
                    ],
                  },
                },
              },
            },
          ],
          allTime: [
            {
              $group: {
                _id: null,
                revenue: { $sum: "$totalAmount" },
                billsCount: { $sum: 1 },
                cash: {
                  $sum: {
                    $cond: [{ $eq: ["$paymentMethod", "Cash"] }, "$totalAmount", 0],
                  },
                },
                upi: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentMethod", ["UPI", "Card"]] },
                      "$totalAmount",
                      0,
                    ],
                  },
                },
                udhar: {
                  $sum: {
                    $cond: [
                      { $in: ["$paymentStatus", ["pending", "partially_paid"]] },
                      {
                        $cond: [
                          { $gt: ["$dueAmount", 0] },
                          "$dueAmount",
                          "$totalAmount",
                        ],
                      },
                      0,
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    ]);

    const kpiSummary = {
      today: kpiAgg[0]?.today[0] || { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
      yesterday: kpiAgg[0]?.yesterday[0] || { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
      month: kpiAgg[0]?.thisMonth[0] || { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
      allTime: kpiAgg[0]?.allTime[0] || { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
    };

    // -------------------------------------------------------------
    // Graph Analytics Data Points (Week, Month, Year)
    // -------------------------------------------------------------
    let startDate;
    let dataPoints = [];

    if (period === "week") {
      // Last 7 days (rolling)
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);

      const dailyAgg = await Bill.aggregate([
        {
          $match: {
            ...shopMatch,
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
              day: { $dayOfMonth: "$createdAt" },
            },
            revenue: { $sum: "$totalAmount" },
            billsCount: { $sum: 1 },
          },
        },
      ]);

      const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      for (let i = 0; i < 7; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        const dayNum = d.getDate();
        const dayName = daysOfWeek[d.getDay()];

        const found = dailyAgg.find(
          (a) => a._id.year === y && a._id.month === m && a._id.day === dayNum
        );

        dataPoints.push({
          label: `${dayName}, ${dayNum} ${months[d.getMonth()]}`,
          shortLabel: `${dayName} ${dayNum}`,
          dateStr: `${dayNum} ${months[d.getMonth()]}`,
          revenue: found ? Math.round(found.revenue) : 0,
          billsCount: found ? found.billsCount : 0,
        });
      }
    } else if (period === "month") {
      // Current month broken down into 4 weeks
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      startDate = new Date(currentYear, currentMonth, 1, 0, 0, 0);

      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      const monthAgg = await Bill.aggregate([
        {
          $match: {
            ...shopMatch,
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: { $dayOfMonth: "$createdAt" },
            revenue: { $sum: "$totalAmount" },
            billsCount: { $sum: 1 },
          },
        },
      ]);

      const weeks = [
        { label: "Week 1 (1-7)", shortLabel: "W1 (1-7)", min: 1, max: 7 },
        { label: "Week 2 (8-14)", shortLabel: "W2 (8-14)", min: 8, max: 14 },
        { label: "Week 3 (15-21)", shortLabel: "W3 (15-21)", min: 15, max: 21 },
        { label: `Week 4 (22-${daysInMonth})`, shortLabel: `W4 (22-${daysInMonth})`, min: 22, max: daysInMonth },
      ];

      dataPoints = weeks.map((w) => {
        let rev = 0;
        let count = 0;
        monthAgg.forEach((item) => {
          if (item._id >= w.min && item._id <= w.max) {
            rev += item.revenue;
            count += item.billsCount;
          }
        });
        return {
          label: `${w.label} ${months[currentMonth]}`,
          shortLabel: w.shortLabel,
          dateStr: w.shortLabel,
          revenue: Math.round(rev),
          billsCount: count,
        };
      });
    } else if (period === "year") {
      // 12 months of current year
      const currentYear = now.getFullYear();
      startDate = new Date(currentYear, 0, 1, 0, 0, 0);

      const yearAgg = await Bill.aggregate([
        {
          $match: {
            ...shopMatch,
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: { $month: "$createdAt" },
            revenue: { $sum: "$totalAmount" },
            billsCount: { $sum: 1 },
          },
        },
      ]);

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      dataPoints = months.map((mName, idx) => {
        const mNum = idx + 1;
        const found = yearAgg.find((y) => y._id === mNum);
        return {
          label: `${mName} ${currentYear}`,
          shortLabel: mName,
          dateStr: mName,
          revenue: found ? Math.round(found.revenue) : 0,
          billsCount: found ? found.billsCount : 0,
        };
      });
    }

    const totalPeriodRevenue = dataPoints.reduce((acc, p) => acc + p.revenue, 0);
    const totalPeriodBills = dataPoints.reduce((acc, p) => acc + p.billsCount, 0);
    const maxRevenue = Math.max(...dataPoints.map((p) => p.revenue), 0);
    const avgDailyRevenue =
      dataPoints.length > 0 ? Math.round(totalPeriodRevenue / dataPoints.length) : 0;

    res.status(200).json({
      success: true,
      period,
      totalPeriodRevenue,
      totalPeriodBills,
      maxRevenue,
      avgDailyRevenue,
      dataPoints,
      kpiSummary,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Helper to calculate comprehensive Indian GST Reports (GSTR-1, GSTR-3B, HSN & Slab Summaries)
 */
export const calculateGstReportData = async (shopId, query = {}) => {
  const shopObj = shopId && mongoose.Types.ObjectId.isValid(shopId)
    ? new mongoose.Types.ObjectId(shopId)
    : shopId;
  const shopMatch = shopObj ? { shop: shopObj } : {};

  const now = new Date();
  const {
    year = now.getFullYear(),
    month = "All", // "All" or "1" to "12"
    quarter = "All", // "All" or "Q1" | "Q2" | "Q3" | "Q4"
    startDate,
    endDate,
  } = query;

  const y = Number(year) || now.getFullYear();
  let filterStart;
  let filterEnd;
  let periodLabel = "";

  if (startDate && endDate) {
    filterStart = new Date(startDate);
    filterStart.setHours(0, 0, 0, 0);
    filterEnd = new Date(endDate);
    filterEnd.setHours(23, 59, 59, 999);
    periodLabel = `Custom: ${startDate} to ${endDate}`;
  } else if (quarter !== "All") {
    // Indian Financial Year quarters (e.g. FY 2025-26)
    // Q1: Apr-Jun | Q2: Jul-Sep | Q3: Oct-Dec | Q4: Jan-Mar
    if (quarter === "Q1") {
      filterStart = new Date(y, 3, 1, 0, 0, 0, 0);
      filterEnd = new Date(y, 5, 30, 23, 59, 59, 999);
      periodLabel = `Q1 (April - June ${y})`;
    } else if (quarter === "Q2") {
      filterStart = new Date(y, 6, 1, 0, 0, 0, 0);
      filterEnd = new Date(y, 8, 30, 23, 59, 59, 999);
      periodLabel = `Q2 (July - September ${y})`;
    } else if (quarter === "Q3") {
      filterStart = new Date(y, 9, 1, 0, 0, 0, 0);
      filterEnd = new Date(y, 11, 31, 23, 59, 59, 999);
      periodLabel = `Q3 (October - December ${y})`;
    } else if (quarter === "Q4") {
      filterStart = new Date(y + 1, 0, 1, 0, 0, 0, 0);
      filterEnd = new Date(y + 1, 2, 31, 23, 59, 59, 999);
      periodLabel = `Q4 (January - March ${y + 1})`;
    }
  } else if (month !== "All") {
    const mIdx = Number(month) - 1;
    filterStart = new Date(y, mIdx, 1, 0, 0, 0, 0);
    filterEnd = new Date(y, mIdx + 1, 0, 23, 59, 59, 999);
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    periodLabel = `${monthNames[mIdx]} ${y}`;
  } else {
    // Full Year
    filterStart = new Date(y, 0, 1, 0, 0, 0, 0);
    filterEnd = new Date(y, 11, 31, 23, 59, 59, 999);
    periodLabel = `Full Year ${y}`;
  }

  // Fetch all bills for the shop within selected period
  const bills = await Bill.find({
    ...shopMatch,
    createdAt: { $gte: filterStart, $lte: filterEnd },
  })
    .sort({ createdAt: 1 })
    .lean();

  // Fetch shop settings snapshot for header info
  const shopDoc = await Shop.findById(shopObj).lean();
  const isInclusive = (shopDoc?.taxType || "inclusive") === "inclusive";

  // -------------------------------------------------------------
  // 1. Core Summary Metrics
  // -------------------------------------------------------------
  let totalGrossSales = 0;
  let totalTaxableValue = 0;
  let totalTaxCollected = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  let b2bCount = 0;
  let b2bTaxable = 0;
  let b2bTax = 0;

  let b2cCount = 0;
  let b2cTaxable = 0;
  let b2cTax = 0;

  let nonGstCount = 0;
  let nonGstSales = 0;

  // Detailed collections for tabular views
  const b2bInvoices = [];
  const hsnMap = new Map(); // hsn -> aggregated item details
  const slabMap = {
    0: { rate: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, itemsCount: 0 },
    5: { rate: 5, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, itemsCount: 0 },
    12: { rate: 12, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, itemsCount: 0 },
    18: { rate: 18, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, itemsCount: 0 },
    28: { rate: 28, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, itemsCount: 0 },
  };

  bills.forEach((b) => {
    const billTotal = Number(b.totalAmount || 0);
    const billTax = Number(b.taxAmount || 0);
    const billSubtotal = Number(b.subtotal ?? (billTotal - billTax));
    const isBillGst = b.isGstBill !== false && b.billType !== "non-gst";

    totalGrossSales += billTotal;
    totalTaxCollected += billTax;

    const customerGstin = (b.customer?.gstin || "").trim().toUpperCase();
    const isB2B = Boolean(customerGstin && customerGstin.length >= 15);

    // Intra-state retail: CGST = 50%, SGST = 50%
    const isInterState = false;

    let billCgst = 0;
    let billSgst = 0;
    let billIgst = 0;

    if (isInterState) {
      billIgst = billTax;
      totalIgst += billTax;
    } else {
      billCgst = billTax / 2;
      billSgst = billTax / 2;
      totalCgst += billCgst;
      totalSgst += billSgst;
    }

    if (!isBillGst || billTax === 0) {
      nonGstCount++;
      nonGstSales += billTotal;
    }

    if (isB2B) {
      b2bCount++;
      b2bTaxable += billSubtotal;
      b2bTax += billTax;

      b2bInvoices.push({
        id: b._id,
        invoiceNumber: b.invoiceNumber,
        date: b.createdAt,
        customerName: b.customer?.name || "B2B Client",
        customerGstin,
        customerPhone: b.customer?.phone || "",
        placeOfSupply: b.shopSnapshot?.state || shopDoc?.state || "State Supply",
        taxableValue: billSubtotal,
        cgst: billCgst,
        sgst: billSgst,
        igst: billIgst,
        totalTax: billTax,
        totalAmount: billTotal,
        itemsCount: b.items?.length || 0,
      });
    } else {
      b2cCount++;
      b2cTaxable += billSubtotal;
      b2cTax += billTax;
    }

    // Process individual items with exact inclusive/exclusive logic matching createBill
    (b.items || []).forEach((item) => {
      const qty = Number(item.quantity || 1);
      const rate = Number(item.unitPrice || 0);
      const itemDisc = Number(item.itemDiscount || 0);
      const lineGross = Math.max(0, qty * rate - itemDisc);
      const gstRate = isBillGst ? Number(item.gstRate || 0) : 0;

      let itemTaxable = lineGross;
      let itemTax = 0;
      let itemTotal = lineGross;

      if (isBillGst && gstRate > 0) {
        if (isInclusive) {
          // Tax Inclusive: Extract tax from MRP retail price
          itemTaxable = lineGross / (1 + gstRate / 100);
          itemTax = lineGross - itemTaxable;
          itemTotal = lineGross;
        } else {
          // Tax Exclusive: Tax is added on top
          itemTaxable = lineGross;
          itemTax = (lineGross * gstRate) / 100;
          itemTotal = lineGross + itemTax;
        }
      }

      const itemCgst = isInterState ? 0 : itemTax / 2;
      const itemSgst = isInterState ? 0 : itemTax / 2;
      const itemIgst = isInterState ? itemTax : 0;

      totalTaxableValue += itemTaxable;

      // 1. Tax Slab Aggregation
      const slabKey = [0, 5, 12, 18, 28].includes(gstRate) ? gstRate : 18;
      if (!slabMap[slabKey]) {
        slabMap[slabKey] = { rate: slabKey, taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0, itemsCount: 0 };
      }
      slabMap[slabKey].taxable += itemTaxable;
      slabMap[slabKey].cgst += itemCgst;
      slabMap[slabKey].sgst += itemSgst;
      slabMap[slabKey].igst += itemIgst;
      slabMap[slabKey].totalTax += itemTax;
      slabMap[slabKey].itemsCount += 1;

      // 2. HSN Aggregation
      const hsnCode = (item.hsn || "UNCLASSIFIED").trim();
      const existingHsn = hsnMap.get(hsnCode) || {
        hsn: hsnCode,
        description: item.name || "Goods",
        namesSet: new Set([item.name || "Goods"]),
        uqc: item.unit || "PCS",
        totalQuantity: 0,
        totalValue: 0,
        taxableValue: 0,
        gstRate,
        cgst: 0,
        sgst: 0,
        igst: 0,
        totalTax: 0,
      };

      if (item.name) {
        existingHsn.namesSet.add(item.name);
        existingHsn.description = Array.from(existingHsn.namesSet).join(" / ");
      }

      existingHsn.totalQuantity += qty;
      existingHsn.taxableValue += itemTaxable;
      existingHsn.cgst += itemCgst;
      existingHsn.sgst += itemSgst;
      existingHsn.igst += itemIgst;
      existingHsn.totalTax += itemTax;
      existingHsn.totalValue += itemTotal;
      hsnMap.set(hsnCode, existingHsn);
    });
  });

  const taxSlabs = Object.values(slabMap)
    .sort((a, b) => a.rate - b.rate)
    .map((s) => ({
      ...s,
      taxable: Math.round(s.taxable * 100) / 100,
      cgst: Math.round(s.cgst * 100) / 100,
      sgst: Math.round(s.sgst * 100) / 100,
      igst: Math.round(s.igst * 100) / 100,
      totalTax: Math.round(s.totalTax * 100) / 100,
    }));

  const hsnSummary = Array.from(hsnMap.values())
    .sort((a, b) => b.taxableValue - a.taxableValue)
    .map((h) => {
      const { namesSet, ...rest } = h;
      return {
        ...rest,
        totalValue: Math.round(rest.totalValue * 100) / 100,
        taxableValue: Math.round(rest.taxableValue * 100) / 100,
        cgst: Math.round(rest.cgst * 100) / 100,
        sgst: Math.round(rest.sgst * 100) / 100,
        igst: Math.round(rest.igst * 100) / 100,
        totalTax: Math.round(rest.totalTax * 100) / 100,
      };
    });

  // GSTR-3B Section 3.1 Outward Taxable Supplies Summary
  const gstr3b = {
    outwardTaxable: {
      description: "3.1 (a) Outward taxable supplies (other than zero rated, nil rated & exempted)",
      taxableValue: Math.max(0, Math.round((totalTaxableValue - (slabMap[0]?.taxable || 0)) * 100) / 100),
      igst: Math.round(totalIgst * 100) / 100,
      cgst: Math.round(totalCgst * 100) / 100,
      sgst: Math.round(totalSgst * 100) / 100,
      cess: 0,
    },
    zeroRated: {
      description: "3.1 (b) Outward taxable supplies (zero rated)",
      taxableValue: 0,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    nilExempt: {
      description: "3.1 (c) Other outward supplies (nil rated, exempted)",
      taxableValue: Math.round((slabMap[0]?.taxable || 0) * 100) / 100,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    nonGst: {
      description: "3.1 (e) Non-GST outward supplies (Retail Cash Memos)",
      taxableValue: Math.round(nonGstSales * 100) / 100,
      igst: 0,
      cgst: 0,
      sgst: 0,
      cess: 0,
    },
    totalTaxLiability: Math.round(totalTaxCollected * 100) / 100,
  };

  return {
    periodLabel,
    periodInfo: {
      startDate: filterStart,
      endDate: filterEnd,
      year: y,
      month,
      quarter,
    },
    shopInfo: {
      name: shopDoc?.name || "BillSaathi Store",
      gstin: shopDoc?.gstin || "NOT PROVIDED",
      pan: shopDoc?.pan || "",
      state: shopDoc?.state || "State",
      stateCode: shopDoc?.stateCode || "",
      phone: shopDoc?.phone || "",
      address: shopDoc?.address || "",
    },
    summary: {
      totalInvoices: bills.length,
      totalGrossSales: Math.round(totalGrossSales * 100) / 100,
      totalTaxableValue: Math.round(totalTaxableValue * 100) / 100,
      totalTaxCollected: Math.round(totalTaxCollected * 100) / 100,
      totalCgst: Math.round(totalCgst * 100) / 100,
      totalSgst: Math.round(totalSgst * 100) / 100,
      totalIgst: Math.round(totalIgst * 100) / 100,
      b2bCount,
      b2bTaxable: Math.round(b2bTaxable * 100) / 100,
      b2bTax: Math.round(b2bTax * 100) / 100,
      b2cCount,
      b2cTaxable: Math.round(b2cTaxable * 100) / 100,
      b2cTax: Math.round(b2cTax * 100) / 100,
      nonGstCount,
      nonGstSales: Math.round(nonGstSales * 100) / 100,
    },
    taxSlabs,
    hsnSummary,
    b2bInvoices,
    bills,
    gstr3b,
  };
};

/**
 * @desc    Get Comprehensive Indian GST Reports (GSTR-1, GSTR-3B, HSN & Slab Summaries)
 * @route   GET /api/bills/gst-report
 * @access  Private (Store Owner / Admin)
 */
export const getGstReport = async (req, res, next) => {
  try {
    const data = await calculateGstReportData(req.user?.shop, req.query);
    res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export Official Multi-Sheet Excel Workbook (.xlsx) with Premium Styling for CA / Tax Audit
 * @route   GET /api/bills/gst-report/excel
 * @access  Private (Store Owner / Admin)
 */
export const exportGstExcel = async (req, res, next) => {
  try {
    const data = await calculateGstReportData(req.user?.shop, req.query);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "BillSaathi GST Compliance Engine";
    workbook.lastModifiedBy = data.shopInfo.name || "BillSaathi Store";
    workbook.created = new Date();
    workbook.modified = new Date();

    const FONT_NAME = "Segoe UI";
    const BORDER_THIN = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
    const BORDER_TOTAL = {
      top: { style: "thin", color: { argb: "FF0F172A" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "double", color: { argb: "FF0F172A" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };

    const applyHeaderBanner = (ws, title, lastColLetter, headerFillArgb) => {
      // Row 1: Brand & Main Title
      ws.mergeCells(`A1:${lastColLetter}1`);
      const r1 = ws.getCell("A1");
      r1.value = `BILLSAATHI • ${title.toUpperCase()}`;
      r1.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: "FFFFFFFF" } };
      r1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerFillArgb } };
      r1.alignment = { vertical: "middle", horizontal: "center" };
      ws.getRow(1).height = 36;

      // Row 2: Store Information & Filing Period
      ws.mergeCells(`A2:${lastColLetter}2`);
      const r2 = ws.getCell("A2");
      r2.value = `STORE: ${data.shopInfo.name || "N/A"}  |  GSTIN: ${data.shopInfo.gstin || "NOT PROVIDED"}  |  STATE: ${data.shopInfo.state || ""} (${data.shopInfo.stateCode || ""})  |  PERIOD: ${data.periodLabel}  |  STATUS: AUDIT READY`;
      r2.font = { name: FONT_NAME, size: 9.5, italic: true, bold: true, color: { argb: "FFE2E8F0" } };
      r2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
      r2.alignment = { vertical: "middle", horizontal: "center" };
      ws.getRow(2).height = 22;

      // Row 3: Blank spacing row
      ws.getRow(3).height = 10;
    };

    const applyTableHeader = (row, headerFillArgb) => {
      row.height = 28;
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: headerFillArgb } };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.border = BORDER_THIN;
      });
    };

    const applyDataRow = (row, isEven, colFormats = []) => {
      row.height = 22;
      const fillArgb = isEven ? "FFFFFFFF" : "FFF8FAFC";
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const fmt = colFormats[colNumber - 1] || {};
        cell.font = {
          name: FONT_NAME,
          size: 9.5,
          bold: fmt.bold || false,
          color: { argb: fmt.textColor || "FF1E293B" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: fmt.fillColor || fillArgb },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: fmt.align || "left",
        };
        if (fmt.numFmt) {
          cell.numFmt = fmt.numFmt;
        }
        cell.border = BORDER_THIN;
      });
    };

    const applyTotalRow = (row, totalFillArgb, colFormats = []) => {
      row.height = 26;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const fmt = colFormats[colNumber - 1] || {};
        cell.font = {
          name: FONT_NAME,
          size: 10.5,
          bold: true,
          color: { argb: fmt.textColor || "FF0F172A" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: totalFillArgb },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: fmt.align || "left",
        };
        if (fmt.numFmt) {
          cell.numFmt = fmt.numFmt;
        }
        cell.border = BORDER_TOTAL;
      });
    };

    // =============================================================
    // SHEET 1: Summary_GSTR3B (Emerald Theme)
    // =============================================================
    const ws1 = workbook.addWorksheet("Summary_GSTR3B", {
      properties: { tabColor: { argb: "FF059669" } },
      views: [{ showGridLines: true }],
    });
    ws1.columns = [
      { key: "sec", width: 12 },
      { key: "desc", width: 48 },
      { key: "taxable", width: 24 },
      { key: "igst", width: 20 },
      { key: "cgst", width: 20 },
      { key: "sgst", width: 20 },
      { key: "totalTax", width: 22 },
    ];
    applyHeaderBanner(ws1, "GSTR-3B Tax Return & Outward Supplies Summary", "G", "FF065F46");

    // Section 3.1 Title
    ws1.mergeCells("A4:G4");
    const s1SecA = ws1.getCell("A4");
    s1SecA.value = "TABLE 3.1: DETAILS OF OUTWARD SUPPLIES & TAX LIABILITY ON OUTWARD SUPPLIES";
    s1SecA.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF065F46" } };
    s1SecA.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFECFDF5" } };
    s1SecA.alignment = { vertical: "middle", horizontal: "left" };
    s1SecA.border = BORDER_THIN;
    ws1.getRow(4).height = 24;

    // Headers
    ws1.getRow(5).values = [
      "Section",
      "Nature of Outward Supplies",
      "Taxable Value (INR)",
      "Integrated Tax - IGST",
      "Central Tax - CGST",
      "State Tax - SGST",
      "Total Tax Liability",
    ];
    applyTableHeader(ws1.getRow(5), "FF065F46");

    const s1Formats = [
      { align: "center", bold: true },
      { align: "left" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00", bold: true },
    ];

    const s1RowsData = [
      [
        "3.1 (a)",
        data.gstr3b.outwardTaxable.description,
        data.gstr3b.outwardTaxable.taxableValue,
        data.gstr3b.outwardTaxable.igst,
        data.gstr3b.outwardTaxable.cgst,
        data.gstr3b.outwardTaxable.sgst,
        data.gstr3b.outwardTaxable.cgst + data.gstr3b.outwardTaxable.sgst + data.gstr3b.outwardTaxable.igst,
      ],
      [
        "3.1 (b)",
        data.gstr3b.zeroRated.description,
        0,
        0,
        0,
        0,
        0,
      ],
      [
        "3.1 (c)",
        data.gstr3b.nilExempt.description,
        data.gstr3b.nilExempt.taxableValue,
        0,
        0,
        0,
        0,
      ],
      [
        "3.1 (e)",
        data.gstr3b.nonGst.description,
        data.gstr3b.nonGst.taxableValue,
        0,
        0,
        0,
        0,
      ],
    ];

    s1RowsData.forEach((rowVals, idx) => {
      const rowNum = 6 + idx;
      ws1.getRow(rowNum).values = rowVals;
      applyDataRow(ws1.getRow(rowNum), idx % 2 === 0, s1Formats);
    });

    // Total Row
    ws1.getRow(10).values = [
      "TOTAL",
      "Consolidated Outward Supply Tax Liability",
      data.summary.totalTaxableValue,
      data.summary.totalIgst,
      data.summary.totalCgst,
      data.summary.totalSgst,
      data.summary.totalTaxCollected,
    ];
    applyTotalRow(ws1.getRow(10), "FFD1FAE5", s1Formats);

    // Section B: Executive Turnover
    ws1.getRow(11).height = 12;
    ws1.mergeCells("A12:G12");
    const s1SecB = ws1.getCell("A12");
    s1SecB.value = "EXECUTIVE TURNOVER & COMPLIANCE SUMMARY";
    s1SecB.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF1E3A8A" } };
    s1SecB.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
    s1SecB.alignment = { vertical: "middle", horizontal: "left" };
    s1SecB.border = BORDER_THIN;
    ws1.getRow(12).height = 24;

    ws1.getRow(13).values = [
      "Sl No",
      "Compliance Turnover Metric",
      "Value (INR)",
      "Classification",
      "Statutory Notes & Scope",
      "",
      "",
    ];
    ws1.mergeCells("E13:G13");
    applyTableHeader(ws1.getRow(13), "FF1E3A8A");

    const execMetrics = [
      ["1", "Total Invoices Generated", `${data.summary.totalInvoices} Invoices`, "Sales Invoices", "Valid bills logged during reporting period"],
      ["2", "Gross Billing Volume (Customer Paid)", data.summary.totalGrossSales, "MRP Sales", "Inclusive of all taxes & customer discounts"],
      ["3", "Net Taxable Turnover (Excluding GST)", data.summary.totalTaxableValue, "Tax Base", "Net base amount subject to GST assessment"],
      ["4", "Total Tax Liability (CGST + SGST + IGST)", data.summary.totalTaxCollected, "Tax Due", "Total tax collected payable to Government"],
      ["5", "B2B Registered Taxable Supplies", data.summary.b2bTaxable, `Count: ${data.summary.b2bCount}`, "Invoices with validated purchaser GSTIN"],
      ["6", "B2C Consumer Retail Supplies", data.summary.b2cTaxable, `Count: ${data.summary.b2cCount}`, "Walk-in end consumer sales (Unregistered)"],
      ["7", "Non-GST / Exempt Turnover", data.summary.nonGstSales, `Count: ${data.summary.nonGstCount}`, "Cash memos / Exempt zero-rate commodities"],
    ];

    execMetrics.forEach((m, idx) => {
      const rowNum = 14 + idx;
      ws1.getRow(rowNum).values = [m[0], m[1], m[2], m[3], m[4], "", ""];
      ws1.mergeCells(`E${rowNum}:G${rowNum}`);
      const isNum = typeof m[2] === "number";
      applyDataRow(ws1.getRow(rowNum), idx % 2 === 0, [
        { align: "center", bold: true },
        { align: "left" },
        { align: isNum ? "right" : "center", bold: true, numFmt: isNum ? "₹#,##0.00" : undefined },
        { align: "center", bold: true },
        { align: "left" },
        {},
        {},
      ]);
    });

    // =============================================================
    // SHEET 2: Tax_Slabs_Breakdown (Royal Blue Theme)
    // =============================================================
    const ws2 = workbook.addWorksheet("Tax_Slabs_Breakdown", {
      properties: { tabColor: { argb: "FF2563EB" } },
      views: [{ showGridLines: true }],
    });
    ws2.columns = [
      { key: "rate", width: 22 },
      { key: "taxable", width: 24 },
      { key: "cgst", width: 22 },
      { key: "sgst", width: 22 },
      { key: "igst", width: 22 },
      { key: "totalTax", width: 22 },
      { key: "count", width: 16 },
    ];
    applyHeaderBanner(ws2, "Rate-Wise Tax Slab Breakdown (0%, 5%, 12%, 18%, 28%)", "G", "FF1E3A8A");

    ws2.getRow(4).values = [
      "GST Rate Slab",
      "Taxable Value (INR)",
      "Central Tax - CGST (INR)",
      "State Tax - SGST (INR)",
      "Integrated Tax - IGST (INR)",
      "Total Tax Liability (INR)",
      "Line Items Count",
    ];
    applyTableHeader(ws2.getRow(4), "FF1E3A8A");

    const s2Formats = [
      { align: "center", bold: true },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00", bold: true },
      { align: "center" },
    ];

    data.taxSlabs.forEach((s, idx) => {
      const rowNum = 5 + idx;
      ws2.getRow(rowNum).values = [
        `${s.rate}% GST`,
        s.taxable,
        s.cgst,
        s.sgst,
        s.igst,
        s.totalTax,
        s.itemsCount,
      ];
      applyDataRow(ws2.getRow(rowNum), idx % 2 === 0, s2Formats);

      // Color accent badge on Rate Slab
      const slabCell = ws2.getCell(`A${rowNum}`);
      if (s.rate === 0) {
        slabCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
        slabCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF475569" } };
      } else if (s.rate === 5) {
        slabCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
        slabCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FFB45309" } };
      } else if (s.rate === 12) {
        slabCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
        slabCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF1D4ED8" } };
      } else if (s.rate === 18) {
        slabCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
        slabCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF047857" } };
      } else if (s.rate === 28) {
        slabCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE9D5FF" } };
        slabCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF7C3AED" } };
      }
    });

    // Total Row
    const totalSlabRowNum = 5 + data.taxSlabs.length;
    ws2.getRow(totalSlabRowNum).values = [
      "TOTAL CONSOLIDATED",
      data.summary.totalTaxableValue,
      data.summary.totalCgst,
      data.summary.totalSgst,
      data.summary.totalIgst,
      data.summary.totalTaxCollected,
      "-",
    ];
    applyTotalRow(ws2.getRow(totalSlabRowNum), "FFDBEAFE", s2Formats);

    // =============================================================
    // SHEET 3: HSN_Summary_Sec12 (Amber Bronze Theme)
    // =============================================================
    const ws3 = workbook.addWorksheet("HSN_Summary_Sec12", {
      properties: { tabColor: { argb: "FFD97706" } },
      views: [{ showGridLines: true }],
    });
    ws3.columns = [
      { key: "hsn", width: 16 },
      { key: "desc", width: 38 },
      { key: "uqc", width: 12 },
      { key: "qty", width: 15 },
      { key: "totalVal", width: 22 },
      { key: "taxableVal", width: 22 },
      { key: "rate", width: 14 },
      { key: "cgst", width: 18 },
      { key: "sgst", width: 18 },
      { key: "igst", width: 18 },
      { key: "totalTax", width: 22 },
    ];
    applyHeaderBanner(ws3, "Section 12: HSN-Wise Summary of Outward Supplies", "K", "FF92400E");

    ws3.getRow(4).values = [
      "HSN Code",
      "Description of Goods / Services",
      "UQC",
      "Total Quantity",
      "Total Value (Gross INR)",
      "Taxable Value (Base INR)",
      "GST Rate (%)",
      "Central Tax CGST",
      "State Tax SGST",
      "Integrated Tax IGST",
      "Total Tax Amount",
    ];
    applyTableHeader(ws3.getRow(4), "FF92400E");

    const s3Formats = [
      { align: "center", bold: true },
      { align: "left" },
      { align: "center" },
      { align: "right", numFmt: "#,##0" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "center", bold: true },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00", bold: true },
    ];

    let hsnTotalQty = 0;
    let hsnTotalGross = 0;
    let hsnTotalTaxable = 0;
    let hsnTotalCgst = 0;
    let hsnTotalSgst = 0;
    let hsnTotalIgst = 0;
    let hsnTotalTax = 0;

    data.hsnSummary.forEach((h, idx) => {
      const rowNum = 5 + idx;
      hsnTotalQty += h.totalQuantity;
      hsnTotalGross += h.totalValue;
      hsnTotalTaxable += h.taxableValue;
      hsnTotalCgst += h.cgst;
      hsnTotalSgst += h.sgst;
      hsnTotalIgst += h.igst;
      hsnTotalTax += h.totalTax;

      ws3.getRow(rowNum).values = [
        h.hsn,
        h.description,
        h.uqc || "PCS",
        h.totalQuantity,
        h.totalValue,
        h.taxableValue,
        `${h.gstRate}%`,
        h.cgst,
        h.sgst,
        h.igst,
        h.totalTax,
      ];
      applyDataRow(ws3.getRow(rowNum), idx % 2 === 0, s3Formats);
    });

    const totalHsnRowNum = 5 + data.hsnSummary.length;
    ws3.getRow(totalHsnRowNum).values = [
      "TOTAL",
      "Consolidated HSN Supplies",
      "",
      hsnTotalQty,
      Math.round(hsnTotalGross * 100) / 100,
      Math.round(hsnTotalTaxable * 100) / 100,
      "",
      Math.round(hsnTotalCgst * 100) / 100,
      Math.round(hsnTotalSgst * 100) / 100,
      Math.round(hsnTotalIgst * 100) / 100,
      Math.round(hsnTotalTax * 100) / 100,
    ];
    applyTotalRow(ws3.getRow(totalHsnRowNum), "FFFEF3C7", s3Formats);

    // =============================================================
    // SHEET 4: B2B_Invoices_Sec4 (Indigo Theme)
    // =============================================================
    const ws4 = workbook.addWorksheet("B2B_Invoices_Sec4", {
      properties: { tabColor: { argb: "FF4F46E5" } },
      views: [{ showGridLines: true }],
    });
    ws4.columns = [
      { key: "invNo", width: 18 },
      { key: "date", width: 14 },
      { key: "custName", width: 28 },
      { key: "gstin", width: 20 },
      { key: "pos", width: 18 },
      { key: "taxable", width: 22 },
      { key: "cgst", width: 18 },
      { key: "sgst", width: 18 },
      { key: "igst", width: 18 },
      { key: "totalTax", width: 20 },
      { key: "totalAmt", width: 22 },
      { key: "items", width: 14 },
    ];
    applyHeaderBanner(ws4, "Section 4: B2B Registered Invoices (Table 4A, 4B, 4C)", "L", "FF4338CA");

    ws4.getRow(4).values = [
      "Invoice No",
      "Invoice Date",
      "Customer / Firm Name",
      "Customer GSTIN",
      "Place of Supply",
      "Taxable Value (INR)",
      "CGST (INR)",
      "SGST (INR)",
      "IGST (INR)",
      "Total Tax (INR)",
      "Invoice Total (INR)",
      "Items Qty",
    ];
    applyTableHeader(ws4.getRow(4), "FF4338CA");

    const s4Formats = [
      { align: "center", bold: true },
      { align: "center" },
      { align: "left" },
      { align: "center", bold: true },
      { align: "center" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00", bold: true },
      { align: "center" },
    ];

    if (data.b2bInvoices.length === 0) {
      ws4.mergeCells("A5:L5");
      const emptyCell = ws4.getCell("A5");
      emptyCell.value = "ℹ️ No B2B registered invoices found during this reporting period. All retail transactions were B2C consumer cash memos.";
      emptyCell.font = { name: FONT_NAME, size: 10, italic: true, color: { argb: "FF475569" } };
      emptyCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      emptyCell.alignment = { vertical: "middle", horizontal: "center" };
      emptyCell.border = BORDER_THIN;
      ws4.getRow(5).height = 30;
    } else {
      let b2bTotalTaxable = 0;
      let b2bTotalCgst = 0;
      let b2bTotalSgst = 0;
      let b2bTotalIgst = 0;
      let b2bTotalTax = 0;
      let b2bTotalAmt = 0;

      data.b2bInvoices.forEach((b, idx) => {
        const rowNum = 5 + idx;
        b2bTotalTaxable += b.taxableValue;
        b2bTotalCgst += b.cgst;
        b2bTotalSgst += b.sgst;
        b2bTotalIgst += b.igst;
        b2bTotalTax += b.totalTax;
        b2bTotalAmt += b.totalAmount;

        ws4.getRow(rowNum).values = [
          b.invoiceNumber,
          new Date(b.date).toLocaleDateString("en-IN"),
          b.customerName,
          b.customerGstin,
          b.placeOfSupply,
          b.taxableValue,
          b.cgst,
          b.sgst,
          b.igst,
          b.totalTax,
          b.totalAmount,
          b.itemsCount,
        ];
        applyDataRow(ws4.getRow(rowNum), idx % 2 === 0, s4Formats);
      });

      const totalB2bRowNum = 5 + data.b2bInvoices.length;
      ws4.getRow(totalB2bRowNum).values = [
        "TOTAL",
        "",
        `Count: ${data.b2bInvoices.length} Bills`,
        "",
        "",
        Math.round(b2bTotalTaxable * 100) / 100,
        Math.round(b2bTotalCgst * 100) / 100,
        Math.round(b2bTotalSgst * 100) / 100,
        Math.round(b2bTotalIgst * 100) / 100,
        Math.round(b2bTotalTax * 100) / 100,
        Math.round(b2bTotalAmt * 100) / 100,
        "-",
      ];
      applyTotalRow(ws4.getRow(totalB2bRowNum), "FFE0E7FF", s4Formats);
    }

    // =============================================================
    // SHEET 5: Sales_Register (Dark Slate Theme)
    // =============================================================
    const ws5 = workbook.addWorksheet("Sales_Register", {
      properties: { tabColor: { argb: "FF475569" } },
      views: [{ showGridLines: true }],
    });
    ws5.columns = [
      { key: "invNo", width: 18 },
      { key: "date", width: 14 },
      { key: "type", width: 16 },
      { key: "custName", width: 24 },
      { key: "phone", width: 16 },
      { key: "method", width: 16 },
      { key: "status", width: 14 },
      { key: "items", width: 12 },
      { key: "taxable", width: 20 },
      { key: "tax", width: 18 },
      { key: "totalAmt", width: 22 },
    ];
    applyHeaderBanner(ws5, "Complete Sales Register & Cash Memo Log", "K", "FF1E293B");

    ws5.getRow(4).values = [
      "Invoice No",
      "Date",
      "Invoice Type",
      "Customer Name",
      "Customer Phone",
      "Payment Mode",
      "Payment Status",
      "Items Qty",
      "Taxable Base (INR)",
      "GST Amount (INR)",
      "Gross Total (INR)",
    ];
    applyTableHeader(ws5.getRow(4), "FF1E293B");

    const s5Formats = [
      { align: "center", bold: true },
      { align: "center" },
      { align: "center" },
      { align: "left" },
      { align: "center" },
      { align: "center", bold: true },
      { align: "center", bold: true },
      { align: "center" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00" },
      { align: "right", numFmt: "₹#,##0.00", bold: true },
    ];

    let totalRegTaxable = 0;
    let totalRegTax = 0;
    let totalRegAmt = 0;

    data.bills.forEach((b, idx) => {
      const rowNum = 5 + idx;
      const itemsCount = (b.items || []).reduce((acc, it) => acc + (Number(it.quantity) || 1), 0);
      const isGst = b.billType !== "non-gst" && b.isGstBill !== false;
      const taxable = Number(b.subtotal ?? (b.totalAmount - b.taxAmount));
      const tax = Number(b.taxAmount || 0);
      const total = Number(b.totalAmount || 0);

      totalRegTaxable += taxable;
      totalRegTax += tax;
      totalRegAmt += total;

      ws5.getRow(rowNum).values = [
        b.invoiceNumber,
        new Date(b.createdAt).toLocaleDateString("en-IN"),
        isGst ? "GST Tax Invoice" : "Non-GST Memo",
        b.customer?.name || "Walk-in Customer",
        b.customer?.phone || "-",
        b.paymentMethod || "UPI",
        (b.paymentStatus || "PAID").toUpperCase(),
        itemsCount,
        taxable,
        tax,
        total,
      ];
      applyDataRow(ws5.getRow(rowNum), idx % 2 === 0, s5Formats);

      // Status pill coloring
      const statusCell = ws5.getCell(`G${rowNum}`);
      if (b.paymentStatus === "paid") {
        statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
        statusCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FF15803D" } };
      } else {
        statusCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
        statusCell.font = { name: FONT_NAME, size: 9.5, bold: true, color: { argb: "FFB45309" } };
      }
    });

    const totalRegRowNum = 5 + data.bills.length;
    ws5.getRow(totalRegRowNum).values = [
      "TOTAL CONSOLIDATED",
      "",
      `Bills: ${data.bills.length}`,
      "",
      "",
      "",
      "",
      "-",
      Math.round(totalRegTaxable * 100) / 100,
      Math.round(totalRegTax * 100) / 100,
      Math.round(totalRegAmt * 100) / 100,
    ];
    applyTotalRow(ws5.getRow(totalRegRowNum), "FFE2E8F0", s5Formats);

    const buffer = await workbook.xlsx.writeBuffer();
    const safePeriod = (data.periodLabel || "Report").replace(/[^a-zA-Z0-9_-]/g, "_");

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="GST_Report_${safePeriod}.xlsx"`
    );
    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    next(error);
  }
};

