import mongoose from "mongoose";
import Customer from "../models/Customer.js";
import CustomerTransaction from "../models/CustomerTransaction.js";
import Bill from "../models/Bill.js";
import Shop from "../models/Shop.js";

/**
 * Helper to safely extract tenant shopId across owners and staff
 */
const getShopId = async (req) => {
  if (req.shopId) return req.shopId;
  if (req.user?.shop) return req.user.shop;
  if (req.user?._id) {
    const s = await Shop.findOne({ owner: req.user._id }).select("_id").lean();
    if (s) return s._id;
  }
  return null;
};

/**
 * 1. GET ALL CUSTOMERS (With Search, Filters, and Khata Summary Stats)
 */
export const getCustomers = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { search = "", filter = "all", page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const conditions = [{ shop: shopId, isActive: true }];

    // Search by name or phone
    if (search.trim()) {
      const s = search.trim();
      conditions.push({
        $or: [
          { name: { $regex: s, $options: "i" } },
          { phone: { $regex: s, $options: "i" } },
        ],
      });
    }

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // Filter by balance status or follow-up status
    if (filter === "debtors") {
      conditions.push({ currentBalance: { $gt: 0 } });
    } else if (filter === "settled") {
      conditions.push({ currentBalance: { $lte: 0 } });
    } else if (filter === "today_due" || filter === "followup") {
      // 1. Must have pending udhar
      // 2. Either promiseDate <= endOfToday (due today or overdue) OR callStatus in ["Call Not Picked", "Switched Off"] (baat nahi hui)
      conditions.push({ currentBalance: { $gt: 0 } });
      conditions.push({
        $or: [
          { "lastFollowUp.promiseDate": { $type: "date", $lte: endOfToday } },
          { "lastFollowUp.callStatus": { $in: ["Call Not Picked", "Switched Off"] } },
        ],
      });
    }

    const query = conditions.length === 1 ? conditions[0] : { $and: conditions };

    // Sort order: If viewing today's due / follow-ups, show overdue/today promises first
    const sortOrder =
      filter === "today_due" || filter === "followup"
        ? { "lastFollowUp.promiseDate": 1, currentBalance: -1, updatedAt: -1 }
        : { currentBalance: -1, updatedAt: -1 };

    // Fetch paginated customers
    const [customers, totalCount] = await Promise.all([
      Customer.find(query)
        .sort(sortOrder)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Customer.countDocuments(query),
    ]);

    // Calculate Shop Khata Overview Stats
    const statsAgg = await Customer.aggregate([
      { $match: { shop: new mongoose.Types.ObjectId(shopId), isActive: true } },
      {
        $group: {
          _id: null,
          totalCustomers: { $sum: 1 },
          totalOutstandingUdhar: {
            $sum: { $cond: [{ $gt: ["$currentBalance", 0] }, "$currentBalance", 0] },
          },
          debtorsCount: {
            $sum: { $cond: [{ $gt: ["$currentBalance", 0] }, 1, 0] },
          },
          todayFollowUpCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ["$currentBalance", 0] },
                    {
                      $or: [
                        {
                          $and: [
                            { $eq: [{ $type: "$lastFollowUp.promiseDate" }, "date"] },
                            { $lte: ["$lastFollowUp.promiseDate", endOfToday] },
                          ],
                        },
                        {
                          $in: [
                            "$lastFollowUp.callStatus",
                            ["Call Not Picked", "Switched Off"],
                          ],
                        },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const stats = statsAgg[0] || {
      totalCustomers: 0,
      totalOutstandingUdhar: 0,
      debtorsCount: 0,
      todayFollowUpCount: 0,
    };
    if (!stats.todayFollowUpCount) stats.todayFollowUpCount = 0;

    res.status(200).json({
      success: true,
      customers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitNum) || 1,
      },
      stats: {
        totalCustomers: stats.totalCustomers,
        totalOutstandingUdhar: Number((stats.totalOutstandingUdhar || 0).toFixed(2)),
        debtorsCount: stats.debtorsCount,
        todayFollowUpCount: stats.todayFollowUpCount || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. FAST SEARCH CUSTOMERS (For POS Auto-suggest / Phone lookup)
 */
export const searchCustomers = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(200).json({ success: true, customers: [] });
    }

    const { q = "" } = req.query;
    if (!q || !q.trim()) {
      return res.status(200).json({ success: true, customers: [] });
    }

    const s = q.trim();
    const customers = await Customer.find({
      shop: shopId,
      isActive: true,
      $or: [
        { phone: { $regex: `^${s}`, $options: "i" } },
        { phone: { $regex: s, $options: "i" } },
        { name: { $regex: s, $options: "i" } },
        { companyName: { $regex: s, $options: "i" } },
      ],
    })
      .select("name phone address gstin creditLimit currentBalance customerType companyName creditDays shippingAddress")
      .limit(8)
      .lean();

    res.status(200).json({
      success: true,
      customers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. GET SINGLE CUSTOMER DETAILS & FULL LEDGER (Passbook with Safe Server Pagination & Filters)
 */
export const getCustomerById = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const { startDate, endDate, type } = req.query;

    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const reqLimit = parseInt(req.query.limit, 10);
    // Safe Capped Limit: Default 10, max capped at 50 to guarantee low server load
    const limitNum = Math.min(Math.max(1, reqLimit || 10), 50);
    const skip = (pageNum - 1) * limitNum;

    const customer = await Customer.findOne({
      _id: id,
      shop: shopId,
      isActive: true,
    }).lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // Build filtered transaction query (by date range and type)
    const txQuery = {
      shop: shopId,
      customer: id,
    };

    if (startDate || endDate) {
      txQuery.date = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        txQuery.date.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        txQuery.date.$lte = end;
      }
    }

    if (type && type !== "ALL") {
      txQuery.type = type.toUpperCase();
    }

    // Summary totals for filtered range (Debit / Credit)
    const summaryMatch = {
      shop: new mongoose.Types.ObjectId(shopId),
      customer: new mongoose.Types.ObjectId(id),
    };
    if (txQuery.date) summaryMatch.date = txQuery.date;
    if (txQuery.type) summaryMatch.type = txQuery.type;

    const [transactions, totalTransactions, summaryAgg] = await Promise.all([
      CustomerTransaction.find(txQuery)
        .populate("bill", "invoiceNumber totalAmount paymentStatus createdAt")
        .populate("recordedBy", "name")
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CustomerTransaction.countDocuments(txQuery),
      CustomerTransaction.aggregate([
        { $match: summaryMatch },
        {
          $group: {
            _id: null,
            totalDebit: {
              $sum: { $cond: [{ $eq: ["$type", "DEBIT"] }, "$amount", 0] },
            },
            totalCredit: {
              $sum: { $cond: [{ $eq: ["$type", "CREDIT"] }, "$amount", 0] },
            },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || { totalDebit: 0, totalCredit: 0 };
    const totalPages = Math.ceil(totalTransactions / limitNum) || 1;

    res.status(200).json({
      success: true,
      customer,
      transactions,
      summary: {
        totalDebit: Number((summary.totalDebit || 0).toFixed(2)),
        totalCredit: Number((summary.totalCredit || 0).toFixed(2)),
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalTransactions,
        totalPages,
        hasNext: pageNum < totalPages,
        hasPrev: pageNum > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. CREATE NEW CUSTOMER
 */
export const createCustomer = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user account" });
    }

    const {
      name,
      phone,
      email = "",
      address = "",
      gstin = "",
      customerType = "retail",
      companyName = "",
      creditDays = 0,
      shippingAddress = "",
      creditLimit = 0,
      openingBalance = 0,
      notes = "",
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: "Customer name is required" });
    }

    const cleanPhone = String(phone || "").trim().replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number is required",
      });
    }

    // Check if customer with same phone already exists in this shop
    const existing = await Customer.findOne({ shop: shopId, phone: cleanPhone, isActive: true });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Customer with phone ${cleanPhone} already exists (${existing.name})`,
      });
    }

    const initialBalance = Number(openingBalance) || 0;

    const newCustomer = await Customer.create({
      shop: shopId,
      name: name.trim(),
      phone: cleanPhone,
      email: email.trim(),
      address: address.trim(),
      gstin: gstin.trim().toUpperCase(),
      customerType: customerType === "wholesale" ? "wholesale" : "retail",
      companyName: companyName ? companyName.trim() : "",
      creditDays: Number(creditDays) || 0,
      shippingAddress: shippingAddress ? shippingAddress.trim() : "",
      creditLimit: Number(creditLimit) || 0,
      currentBalance: initialBalance,
      notes: notes.trim(),
    });

    // If opening balance > 0, record opening DEBIT transaction
    if (initialBalance > 0) {
      await CustomerTransaction.create({
        shop: shopId,
        customer: newCustomer._id,
        type: "DEBIT",
        amount: initialBalance,
        balanceAfter: initialBalance,
        paymentMethod: "Other",
        notes: "Opening Balance (Purana Udhar)",
        recordedBy: req.user?._id || null,
        date: new Date(),
      });
    }

    res.status(201).json({
      success: true,
      message: `Customer "${newCustomer.name}" created successfully!`,
      customer: newCustomer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 5. UPDATE CUSTOMER PROFILE
 */
export const updateCustomer = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const {
      name,
      phone,
      email,
      address,
      gstin,
      customerType,
      companyName,
      creditDays,
      shippingAddress,
      creditLimit,
      notes,
    } = req.body;

    const customer = await Customer.findOne({ _id: id, shop: shopId });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    if (name) customer.name = name.trim();
    if (phone) {
      const cleanPhone = String(phone).trim().replace(/\D/g, "");
      if (cleanPhone.length >= 10) customer.phone = cleanPhone;
    }
    if (email !== undefined) customer.email = email.trim();
    if (address !== undefined) customer.address = address.trim();
    if (gstin !== undefined) customer.gstin = gstin.trim().toUpperCase();
    if (customerType !== undefined) customer.customerType = customerType === "wholesale" ? "wholesale" : "retail";
    if (companyName !== undefined) customer.companyName = companyName.trim();
    if (creditDays !== undefined) customer.creditDays = Number(creditDays) || 0;
    if (shippingAddress !== undefined) customer.shippingAddress = shippingAddress.trim();
    if (creditLimit !== undefined) customer.creditLimit = Number(creditLimit) || 0;
    if (notes !== undefined) customer.notes = notes.trim();

    await customer.save();

    res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 6. RECORD PAYMENT (Jama Entry / Receive Payment)
 * Decreases Customer's Outstanding Balance and records a CREDIT transaction.
 */
export const recordPayment = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const {
      amount,
      paymentMethod = "Cash",
      referenceNumber = "",
      notes = "",
      date = new Date(),
    } = req.body;

    const payAmount = Number(amount);
    if (!payAmount || payAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Payment amount must be greater than zero",
      });
    }

    const customer = await Customer.findOne({ _id: id, shop: shopId });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    // New balance after payment
    const newBalance = Number((customer.currentBalance - payAmount).toFixed(2));
    customer.currentBalance = newBalance;
    await customer.save();

    // Create Credit Transaction
    const transaction = await CustomerTransaction.create({
      shop: shopId,
      customer: customer._id,
      type: "CREDIT",
      amount: payAmount,
      balanceAfter: newBalance,
      paymentMethod,
      referenceNumber: referenceNumber ? referenceNumber.trim() : "",
      notes: notes ? notes.trim() : `Payment received via ${paymentMethod}`,
      recordedBy: req.user?._id || null,
      date: new Date(date || Date.now()),
    });

    // Auto-settle oldest pending bills if any
    let remainingPay = payAmount;
    const cleanPhone = String(customer.phone || "").trim().replace(/\D/g, "");
    const pendingBills = await Bill.find({
      shop: shopId,
      $or: [
        { "customer.phone": customer.phone },
        { "customer.phone": cleanPhone },
        { "customer.phone": { $regex: cleanPhone, $options: "i" } },
      ],
      paymentStatus: { $in: ["pending", "partially_paid"] },
    }).sort({ createdAt: 1 });

    for (const b of pendingBills) {
      if (remainingPay <= 0) break;

      const currentDue =
        b.dueAmount !== undefined && b.dueAmount > 0 ? b.dueAmount : b.totalAmount;
      if (currentDue <= remainingPay) {
        // Full settle this bill
        remainingPay -= currentDue;
        b.paidAmount = b.totalAmount;
        b.dueAmount = 0;
        b.paymentStatus = "paid";
        b.notes = `${b.notes || ""} • Settled ₹${currentDue} via ${paymentMethod} on ${new Date().toLocaleDateString("en-IN")}`.trim();
        await b.save();
      } else {
        // Partial settle this bill
        b.dueAmount = currentDue - remainingPay;
        b.paidAmount = (b.paidAmount || 0) + remainingPay;
        b.paymentStatus = "partially_paid";
        remainingPay = 0;
        await b.save();
      }
    }

    res.status(200).json({
      success: true,
      message: `Payment of ₹${payAmount.toFixed(2)} recorded successfully! Remaining Balance: ₹${newBalance.toFixed(2)}`,
      customer,
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 7. DELETE CUSTOMER (Safe delete - only if zero balance)
 */
export const deleteCustomer = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;

    const customer = await Customer.findOne({ _id: id, shop: shopId });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    if (customer.currentBalance > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete customer with pending Udhar balance of ₹${customer.currentBalance.toFixed(2)}. Settle payment first.`,
      });
    }

    customer.isActive = false;
    await customer.save();

    res.status(200).json({
      success: true,
      message: `Customer "${customer.name}" removed from active Khata`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 8. RECORD CALL FOLLOW-UP & CUSTOMER RESPONSE
 */
export const recordFollowUp = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const { callStatus, promiseDate, promisedAmount, notes } = req.body;

    const customer = await Customer.findOne({ _id: id, shop: shopId });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const followUpEntry = {
      callStatus: callStatus || "Promised to Pay",
      promiseDate: promiseDate ? new Date(promiseDate) : null,
      promisedAmount: Number(promisedAmount) || 0,
      notes: notes ? notes.trim() : "",
      calledAt: new Date(),
      calledBy: req.user?._id || null,
    };

    if (!customer.followUps) customer.followUps = [];
    customer.followUps.push(followUpEntry);

    customer.lastFollowUp = {
      callStatus: followUpEntry.callStatus,
      promiseDate: followUpEntry.promiseDate,
      promisedAmount: followUpEntry.promisedAmount,
      notes: followUpEntry.notes,
      calledAt: followUpEntry.calledAt,
    };

    if (followUpEntry.notes) {
      customer.notes = `${followUpEntry.notes} (${followUpEntry.callStatus})`;
    }

    await customer.save();

    res.status(200).json({
      success: true,
      message: "Follow-up note recorded successfully!",
      customer,
      followUp: followUpEntry,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 9. CLEAR CUSTOMER LEDGER (Reset/Wipe old transaction history when balance is ₹0)
 * Allows shopkeepers to delete old settled records so the passbook is fresh and clean.
 * Requires customer balance to be strictly ₹0. Customer profile remains intact.
 */
export const clearCustomerLedger = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;

    const customer = await Customer.findOne({ _id: id, shop: shopId, isActive: true });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    if (Math.abs(Number(customer.currentBalance || 0)) > 0.01) {
      return res.status(400).json({
        success: false,
        message: `खाता साफ करने के लिए बकाया राशि ₹0.00 होनी चाहिए! वर्तमान बकाया राशि: ₹${Number(customer.currentBalance || 0).toFixed(2)}`,
      });
    }

    // Delete all ledger transactions for this customer
    const result = await CustomerTransaction.deleteMany({
      shop: shopId,
      customer: customer._id,
    });

    // Reset customer balance to strictly 0 and clear follow-up promises
    customer.currentBalance = 0;
    customer.lastFollowUp = {
      callStatus: "",
      promiseDate: null,
      promisedAmount: 0,
      notes: "Ledger cleared / Purana hisab saaf kiya gaya",
      calledAt: null,
    };
    await customer.save();

    res.status(200).json({
      success: true,
      message: `ग्राहक "${customer.name}" का पुराना हिसाब-किताब साफ कर दिया गया (${result.deletedCount} रिकॉर्ड्स हटाए गए)। अब पासबुक फ्रेश है।`,
      deletedCount: result.deletedCount,
      customer,
    });
  } catch (error) {
    next(error);
  }
};

