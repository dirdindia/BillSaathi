import mongoose from "mongoose";
import Loan from "../models/Loan.js";
import LoanTransaction from "../models/LoanTransaction.js";
import Shop from "../models/Shop.js";

/**
 * Helper to safely extract tenant shopId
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
 * Calculate live accrued interest & net payable for a loan up to a given date
 */
export const calculateLiveInterest = (loan, targetDate = new Date()) => {
  const start = new Date(loan.startDate || loan.createdAt);
  const now = new Date(targetDate);
  const diffTime = Math.max(0, now.getTime() - start.getTime());
  const elapsedDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const elapsedMonths = elapsedDays / 30; // 30-day commercial month standard in Indian moneylending

  let totalAccruedInterest = 0;
  const rate = Number(loan.monthlyRate || 2.0) / 100;
  const principal = Number(loan.remainingPrincipal || loan.principalAmount || 0);

  if (loan.status === "settled" || principal <= 0.01) {
    return {
      elapsedDays,
      elapsedMonths: Number(elapsedMonths.toFixed(1)),
      totalAccruedInterest: Number(loan.totalInterestPaid || 0),
      totalInterestPaid: Number(loan.totalInterestPaid || 0),
      unpaidInterest: 0,
      remainingPrincipal: 0,
      netPayable: 0,
    };
  }

  if (loan.interestType === "compound_monthly") {
    // A = P * (1 + r)^n, Interest = A - P
    totalAccruedInterest = principal * Math.pow(1 + rate, elapsedMonths) - principal;
  } else {
    // Simple monthly interest: (Principal * Rate * Months)
    totalAccruedInterest = principal * rate * elapsedMonths;
  }

  totalAccruedInterest = Number(totalAccruedInterest.toFixed(2));
  const totalInterestPaid = Number(loan.totalInterestPaid || 0);
  const unpaidInterest = Math.max(0, Number((totalAccruedInterest - totalInterestPaid).toFixed(2)));
  const netPayable = Number((principal + unpaidInterest).toFixed(2));

  return {
    elapsedDays,
    elapsedMonths: Number(elapsedMonths.toFixed(1)),
    totalAccruedInterest,
    totalInterestPaid,
    unpaidInterest,
    remainingPrincipal: principal,
    netPayable,
  };
};

/**
 * 1. GET ALL LOANS (With live interest calculation, search, filters & summary stats)
 */
export const getLoans = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { search = "", filter = "all", page = 1, limit = 15 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const baseQuery = { shop: shopId, isActive: true };

    if (search && search.trim()) {
      const s = search.trim();
      const cleanPhone = s.replace(/\D/g, "");
      baseQuery.$or = [
        { borrowerName: { $regex: s, $options: "i" } },
        { borrowerPhone: { $regex: cleanPhone || s, $options: "i" } },
      ];
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    if (filter === "active") {
      baseQuery.status = "active";
    } else if (filter === "settled") {
      baseQuery.status = "settled";
    } else if (filter === "today_due") {
      // Due today or promised today
      baseQuery.status = "active";
      baseQuery.$or = [
        {
          "lastFollowUp.promiseDate": {
            $gte: todayStart,
            $lte: todayEnd,
          },
        },
        {
          "lastFollowUp.promiseDate": {
            $lt: todayStart,
          },
        },
        {
          "lastFollowUp.callStatus": { $in: ["Call Not Picked", "Switched Off"] },
        },
      ];
    }

    const [loans, totalCount, allActiveLoans] = await Promise.all([
      Loan.find(baseQuery).sort({ updatedAt: -1, createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      Loan.countDocuments(baseQuery),
      Loan.find({ shop: shopId, isActive: true }).select("principalAmount remainingPrincipal totalInterestPaid status lastFollowUp").lean(),
    ]);

    // Compute live interest and net payable for every loan returned
    const loansWithInterest = loans.map((l) => {
      const calc = calculateLiveInterest(l);
      return {
        ...l,
        interestCalc: calc,
      };
    });

    // Compute Overview Statistics
    let totalPrincipalDisbursed = 0;
    let totalActivePrincipal = 0;
    let totalInterestCollected = 0;
    let activeLoansCount = 0;
    let settledLoansCount = 0;
    let todayFollowUpCount = 0;

    allActiveLoans.forEach((l) => {
      totalPrincipalDisbursed += Number(l.principalAmount || 0);
      totalInterestCollected += Number(l.totalInterestPaid || 0);

      if (l.status === "active") {
        activeLoansCount += 1;
        totalActivePrincipal += Number(l.remainingPrincipal || 0);

        if (l.lastFollowUp?.promiseDate) {
          const pDate = new Date(l.lastFollowUp.promiseDate);
          if (pDate <= todayEnd) todayFollowUpCount += 1;
        } else if (
          l.lastFollowUp?.callStatus === "Call Not Picked" ||
          l.lastFollowUp?.callStatus === "Switched Off"
        ) {
          todayFollowUpCount += 1;
        }
      } else if (l.status === "settled") {
        settledLoansCount += 1;
      }
    });

    res.status(200).json({
      success: true,
      loans: loansWithInterest,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitNum) || 1,
      },
      stats: {
        totalPrincipalDisbursed: Number(totalPrincipalDisbursed.toFixed(2)),
        totalActivePrincipal: Number(totalActivePrincipal.toFixed(2)),
        totalInterestCollected: Number(totalInterestCollected.toFixed(2)),
        activeLoansCount,
        settledLoansCount,
        todayFollowUpCount,
        totalBorrowers: allActiveLoans.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. GET SINGLE LOAN DETAILS & PAGINATED LEDGER TRANSACTIONS
 */
export const getLoanById = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const { page = 1, limit = 10, startDate, endDate, type } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const loan = await Loan.findOne({ _id: id, shop: shopId, isActive: true }).lean();
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan account not found" });
    }

    const txFilter = { shop: shopId, loan: loan._id };

    if (type && type !== "ALL") {
      txFilter.type = type;
    }

    if (startDate || endDate) {
      txFilter.date = {};
      if (startDate) {
        const s = new Date(startDate);
        s.setHours(0, 0, 0, 0);
        txFilter.date.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        e.setHours(23, 59, 59, 999);
        txFilter.date.$lte = e;
      }
    }

    const [transactions, totalTx] = await Promise.all([
      LoanTransaction.find(txFilter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      LoanTransaction.countDocuments(txFilter),
    ]);

    const interestCalc = calculateLiveInterest(loan);

    res.status(200).json({
      success: true,
      loan: {
        ...loan,
        interestCalc,
      },
      transactions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalTx,
        totalPages: Math.ceil(totalTx / limitNum) || 1,
        hasNext: pageNum * limitNum < totalTx,
        hasPrev: pageNum > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. CREATE NEW LOAN / MONEY DISBURSEMENT (नया लोन दें)
 */
export const createLoan = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const {
      borrowerName,
      borrowerPhone,
      borrowerEmail = "",
      borrowerAddress = "",
      borrowerAadhar = "",
      principalAmount,
      monthlyRate = 2.0,
      interestType = "simple",
      startDate = new Date(),
      securityItem = "",
      securityValue = 0,
      notes = "",
      paymentMethod = "Cash",
      referenceNumber = "",
    } = req.body;

    if (!borrowerName || !borrowerName.trim()) {
      return res.status(400).json({ success: false, message: "Borrower name is required" });
    }

    const cleanPhone = String(borrowerPhone || "").trim().replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      return res.status(400).json({ success: false, message: "Valid 10-digit mobile number is required" });
    }

    const principal = Number(principalAmount);
    if (!principal || principal <= 0) {
      return res.status(400).json({ success: false, message: "Principal amount must be greater than zero" });
    }

    const rate = Number(monthlyRate);
    if (!rate || rate <= 0) {
      return res.status(400).json({ success: false, message: "Monthly interest rate must be greater than zero" });
    }

    const newLoan = await Loan.create({
      shop: shopId,
      borrowerName: borrowerName.trim(),
      borrowerPhone: cleanPhone,
      borrowerEmail: borrowerEmail.trim(),
      borrowerAddress: borrowerAddress.trim(),
      borrowerAadhar: borrowerAadhar.trim(),
      principalAmount: principal,
      remainingPrincipal: principal,
      monthlyRate: rate,
      interestType,
      startDate: new Date(startDate || Date.now()),
      securityItem: securityItem.trim(),
      securityValue: Number(securityValue) || 0,
      notes: notes.trim(),
      status: "active",
    });

    // Create initial Disbursement Transaction
    await LoanTransaction.create({
      shop: shopId,
      loan: newLoan._id,
      type: "DISBURSEMENT",
      amount: principal,
      principalPortion: principal,
      interestPortion: 0,
      remainingPrincipalAfter: principal,
      unpaidInterestAfter: 0,
      totalOutstandingAfter: principal,
      paymentMethod,
      referenceNumber: referenceNumber ? referenceNumber.trim() : "",
      notes: `Loan disbursed: ₹${principal.toFixed(2)} at ${rate}% per month (${interestType})`,
      recordedBy: req.user?._id || null,
      date: newLoan.startDate,
    });

    const interestCalc = calculateLiveInterest(newLoan);

    res.status(201).json({
      success: true,
      message: `लोन ₹${principal.toLocaleString("en-IN")} सफलता से स्वीकृत हुआ!`,
      loan: {
        ...newLoan.toObject(),
        interestCalc,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. UPDATE LOAN PROFILE / TERMS
 */
export const updateLoan = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const {
      borrowerName,
      borrowerPhone,
      borrowerEmail,
      borrowerAddress,
      borrowerAadhar,
      monthlyRate,
      securityItem,
      securityValue,
      notes,
    } = req.body;

    const loan = await Loan.findOne({ _id: id, shop: shopId, isActive: true });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    if (borrowerName) loan.borrowerName = borrowerName.trim();
    if (borrowerPhone) {
      const clean = String(borrowerPhone).replace(/\D/g, "");
      if (clean.length >= 10) loan.borrowerPhone = clean;
    }
    if (borrowerEmail !== undefined) loan.borrowerEmail = borrowerEmail.trim();
    if (borrowerAddress !== undefined) loan.borrowerAddress = borrowerAddress.trim();
    if (borrowerAadhar !== undefined) loan.borrowerAadhar = borrowerAadhar.trim();
    if (monthlyRate !== undefined && Number(monthlyRate) > 0) loan.monthlyRate = Number(monthlyRate);
    if (securityItem !== undefined) loan.securityItem = securityItem.trim();
    if (securityValue !== undefined) loan.securityValue = Number(securityValue) || 0;
    if (notes !== undefined) loan.notes = notes.trim();

    await loan.save();

    res.status(200).json({
      success: true,
      message: "Loan details updated successfully",
      loan,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 5. RECORD REPAYMENT (ब्याज जमा या मूलधन वापसी)
 * Handles:
 * - INTEREST_ONLY: Repaying accumulated interest (Principal stays intact)
 * - PRINCIPAL_ONLY: Repaying principal portion (Reduces remainingPrincipal)
 * - CUSTOM / FULL_SETTLEMENT: Split between interest and principal
 */
export const recordLoanRepayment = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const {
      amount,
      repaymentType = "INTEREST_ONLY", // "INTEREST_ONLY" | "PRINCIPAL_ONLY" | "CUSTOM" | "FULL_SETTLEMENT"
      paymentMethod = "Cash",
      referenceNumber = "",
      notes = "",
      date = new Date(),
    } = req.body;

    const payAmount = Number(amount);
    if (!payAmount || payAmount <= 0) {
      return res.status(400).json({ success: false, message: "Repayment amount must be greater than zero" });
    }

    const loan = await Loan.findOne({ _id: id, shop: shopId, isActive: true });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan account not found" });
    }

    const currentCalc = calculateLiveInterest(loan, date);
    let interestPortion = 0;
    let principalPortion = 0;
    let txType = "INTEREST_PAYMENT";

    if (repaymentType === "INTEREST_ONLY") {
      interestPortion = payAmount;
      loan.totalInterestPaid = Number(((loan.totalInterestPaid || 0) + payAmount).toFixed(2));
      txType = "INTEREST_PAYMENT";
    } else if (repaymentType === "PRINCIPAL_ONLY") {
      principalPortion = payAmount;
      loan.remainingPrincipal = Math.max(0, Number(((loan.remainingPrincipal || 0) - payAmount).toFixed(2)));
      loan.totalPrincipalRepaid = Number(((loan.totalPrincipalRepaid || 0) + payAmount).toFixed(2));
      txType = "PRINCIPAL_REPAYMENT";
    } else if (repaymentType === "FULL_SETTLEMENT") {
      // First clear unpaid interest, remaining clears principal
      if (payAmount <= currentCalc.unpaidInterest) {
        interestPortion = payAmount;
        loan.totalInterestPaid = Number(((loan.totalInterestPaid || 0) + payAmount).toFixed(2));
      } else {
        interestPortion = currentCalc.unpaidInterest;
        principalPortion = payAmount - currentCalc.unpaidInterest;
        loan.totalInterestPaid = Number(((loan.totalInterestPaid || 0) + interestPortion).toFixed(2));
        loan.remainingPrincipal = Math.max(0, Number(((loan.remainingPrincipal || 0) - principalPortion).toFixed(2)));
        loan.totalPrincipalRepaid = Number(((loan.totalPrincipalRepaid || 0) + principalPortion).toFixed(2));
      }
      txType = "FULL_SETTLEMENT";
    } else {
      // CUSTOM split if provided in body or auto-split
      const reqInterest = Number(req.body.interestPortion || 0);
      const reqPrincipal = Number(req.body.principalPortion || 0);

      if (reqInterest > 0 || reqPrincipal > 0) {
        interestPortion = reqInterest;
        principalPortion = reqPrincipal;
      } else {
        // Auto: fill interest first, rest to principal
        interestPortion = Math.min(payAmount, currentCalc.unpaidInterest);
        principalPortion = payAmount - interestPortion;
      }

      loan.totalInterestPaid = Number(((loan.totalInterestPaid || 0) + interestPortion).toFixed(2));
      loan.remainingPrincipal = Math.max(0, Number(((loan.remainingPrincipal || 0) - principalPortion).toFixed(2)));
      loan.totalPrincipalRepaid = Number(((loan.totalPrincipalRepaid || 0) + principalPortion).toFixed(2));
      txType = principalPortion > 0 ? "PRINCIPAL_REPAYMENT" : "INTEREST_PAYMENT";
    }

    // Check if fully settled
    const updatedCalc = calculateLiveInterest(loan, date);
    if (loan.remainingPrincipal <= 0.01 && updatedCalc.unpaidInterest <= 0.01) {
      loan.status = "settled";
      loan.settledAt = new Date();
      txType = "FULL_SETTLEMENT";
    }

    await loan.save();

    // Create Transaction Entry
    const transaction = await LoanTransaction.create({
      shop: shopId,
      loan: loan._id,
      type: txType,
      amount: payAmount,
      principalPortion,
      interestPortion,
      remainingPrincipalAfter: loan.remainingPrincipal,
      unpaidInterestAfter: updatedCalc.unpaidInterest,
      totalOutstandingAfter: updatedCalc.netPayable,
      paymentMethod,
      referenceNumber: referenceNumber ? referenceNumber.trim() : "",
      notes: notes ? notes.trim() : `Repayment received via ${paymentMethod}`,
      recordedBy: req.user?._id || null,
      date: new Date(date || Date.now()),
    });

    res.status(200).json({
      success: true,
      message: `₹${payAmount.toFixed(2)} का भुगतान दर्ज हुआ! बकाया कुल: ₹${updatedCalc.netPayable.toFixed(2)}`,
      loan: {
        ...loan.toObject(),
        interestCalc: updatedCalc,
      },
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 6. RECORD FOLLOW-UP CALL NOTE
 */
export const recordLoanFollowUp = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const { callStatus, promiseDate, promisedAmount, notes } = req.body;

    const loan = await Loan.findOne({ _id: id, shop: shopId, isActive: true });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    const followUpEntry = {
      callStatus: callStatus || "Promised to Pay",
      promiseDate: promiseDate ? new Date(promiseDate) : null,
      promisedAmount: Number(promisedAmount) || 0,
      notes: notes ? notes.trim() : "",
      calledAt: new Date(),
      calledBy: req.user?._id || null,
    };

    if (!loan.followUps) loan.followUps = [];
    loan.followUps.push(followUpEntry);

    loan.lastFollowUp = {
      callStatus: followUpEntry.callStatus,
      promiseDate: followUpEntry.promiseDate,
      promisedAmount: followUpEntry.promisedAmount,
      notes: followUpEntry.notes,
      calledAt: followUpEntry.calledAt,
    };

    if (followUpEntry.notes) {
      loan.notes = `${followUpEntry.notes} (${followUpEntry.callStatus})`;
    }

    await loan.save();

    res.status(200).json({
      success: true,
      message: "Call follow-up note recorded successfully!",
      loan,
      followUp: followUpEntry,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 7. CLEAR LOAN LEDGER (Reset history when balance is ₹0)
 */
export const clearLoanLedger = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const loan = await Loan.findOne({ _id: id, shop: shopId, isActive: true });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    const calc = calculateLiveInterest(loan);
    if (calc.netPayable > 0.01) {
      return res.status(400).json({
        success: false,
        message: `खाता साफ करने के लिए कुल बकाया ₹0.00 होना चाहिए! वर्तमान बकाया: ₹${calc.netPayable.toFixed(2)}`,
      });
    }

    const result = await LoanTransaction.deleteMany({
      shop: shopId,
      loan: loan._id,
    });

    loan.lastFollowUp = {
      callStatus: "",
      promiseDate: null,
      promisedAmount: 0,
      notes: "Ledger cleared / Purana hisab saaf kiya gaya",
      calledAt: null,
    };
    await loan.save();

    res.status(200).json({
      success: true,
      message: `ग्राहक "${loan.borrowerName}" का पुराना ब्याज खाता साफ कर दिया गया (${result.deletedCount} रिकॉर्ड्स हटाए गए)।`,
      deletedCount: result.deletedCount,
      loan,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 8. DELETE LOAN (Safe soft delete - only if settled)
 */
export const deleteLoan = async (req, res, next) => {
  try {
    const shopId = await getShopId(req);
    if (!shopId) {
      return res.status(400).json({ success: false, message: "No shop associated with user" });
    }

    const { id } = req.params;
    const loan = await Loan.findOne({ _id: id, shop: shopId });
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    const calc = calculateLiveInterest(loan);
    if (calc.netPayable > 0.01) {
      return res.status(400).json({
        success: false,
        message: `बकाया लोन (₹${calc.netPayable.toFixed(2)}) रहते डिलीट नहीं किया जा सकता। पहले खाता चुकता करें।`,
      });
    }

    loan.isActive = false;
    await loan.save();

    res.status(200).json({
      success: true,
      message: `लोन खाता "${loan.borrowerName}" हटा दिया गया।`,
    });
  } catch (error) {
    next(error);
  }
};

