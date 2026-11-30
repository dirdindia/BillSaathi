import React, { useRef, useState } from "react";
import {
  Printer,
  X,
  Share2,
  CheckCircle2,
  FileText,
  Receipt,
  Building2,
  Phone,
  Mail,
  MapPin,
  Check,
  CreditCard,
  ShieldCheck,
  Clock,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  numberToWordsIndian,
  formatINR,
  BarcodeSvg,
} from "../utils/billHelpers";
import { getItemAttributeTag } from "../utils/categoryHelpers";

export const BillReceiptModal = ({ invoice, onClose }) => {
  const { shopSettings } = useAuth();
  const receiptRef = useRef(null);

  // Default active tab comes from shopSettings.defaultPrinterType or 'thermal'
  const initialFormat =
    shopSettings?.defaultPrinterType === "a4"
      ? "a4"
      : shopSettings?.thermalPaperWidth === "58mm"
      ? "thermal-58"
      : "thermal-80";

  const [printFormat, setPrintFormat] = useState(initialFormat);

  if (!invoice) return null;

  // Resolve Complete Owner / Store Profile Data from shopSettings or invoice snapshot/shop
  const shop = invoice.shopSnapshot || invoice.shop || {};
  const shopInfo = {
    storeName: shopSettings?.storeName || shop.name || "BillSaathi Store",
    tagline: shopSettings?.tagline || shop.tagline || "",
    category: shopSettings?.category || shop.category || "General Store",
    address: shopSettings?.address || shop.address || "",
    city: shopSettings?.city || shop.city || "",
    state: shopSettings?.state || shop.state || "Uttar Pradesh",
    stateCode: shopSettings?.stateCode || shop.stateCode || "09",
    pincode: shopSettings?.pincode || shop.pincode || "",
    phone: shopSettings?.phone || shop.phone || "",
    altPhone: shopSettings?.altPhone || shop.altPhone || "",
    email: shopSettings?.email || shop.email || "",
    gstType: shopSettings?.gstType || shop.gstType || "regular",
    gstin: shopSettings?.gstin || shop.gstin || "",
    pan: shopSettings?.pan || shop.pan || "",
    fssaiNumber: shopSettings?.fssaiNumber || shop.fssaiNumber || "",
    drugLicenseNumber:
      shopSettings?.drugLicenseNumber || shop.drugLicenseNumber || "",
    bankName: shopSettings?.bankName || shop.bankName || "",
    bankAccountHolder:
      shopSettings?.bankAccountHolder ||
      shop.bankAccountHolder ||
      shopSettings?.storeName ||
      "",
    bankAccountNumber:
      shopSettings?.bankAccountNumber || shop.bankAccountNumber || "",
    bankIfsc: shopSettings?.bankIfsc || shop.bankIfsc || "",
    bankBranch: shopSettings?.bankBranch || shop.bankBranch || "",
    upiId: shopSettings?.upiId || shop.upiId || "",
    upiName:
      shopSettings?.upiName ||
      shop.upiName ||
      shopSettings?.storeName ||
      "",
    termsAndConditions:
      shopSettings?.termsAndConditions ||
      shop.termsAndConditions ||
      "1. Goods once sold will not be taken back without bill.\n2. Subject to local jurisdiction.",
    thermalTerms:
      shopSettings?.thermalTerms ||
      shopSettings?.termsAndConditions ||
      shop.thermalTerms ||
      "* Goods once sold will not be exchanged without bill.\n* Return / Exchange within 7 days.",
    thermalFooterNote:
      shopSettings?.thermalFooterNote ||
      shopSettings?.footerNote ||
      shop.thermalFooterNote ||
      shop.footerNote ||
      "Thank you! Please visit again. 🙏",
    a4Terms:
      shopSettings?.a4Terms ||
      shopSettings?.termsAndConditions ||
      shop.a4Terms ||
      "1. Goods once sold will not be taken back or exchanged without original invoice.\n2. Interest @18% per annum will be charged if payment is not cleared on presentation.\n3. All disputes are subject to local city jurisdiction only.",
    a4FooterNote:
      shopSettings?.a4FooterNote ||
      shopSettings?.footerNote ||
      shop.a4FooterNote ||
      shop.footerNote ||
      "Thank you for your business! For any service or warranty assistance, please retain this invoice.",
    declaration:
      shopSettings?.declaration ||
      shop.declaration ||
      "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",
    thermalShowQr: shopSettings?.thermalShowQr !== false,
  };

  // Build full store address string
  const fullAddress = [
    shopInfo.address,
    shopInfo.city,
    shopInfo.state,
    shopInfo.pincode ? `PIN - ${shopInfo.pincode}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  // Determine whether this bill is GST or Non-GST
  const isGst =
    invoice.billType === "gst" ||
    invoice.isGstBill === true ||
    (invoice.billType !== "non-gst" && Number(invoice.taxAmount || 0) > 0);

  // Determine whether this bill is Wholesale or Retail
  const isWholesale = invoice.billingMode === "wholesale";

  const billHeading = isWholesale
    ? isGst
      ? "WHOLESALE TAX INVOICE"
      : "WHOLESALE BILL"
    : isGst
    ? "TAX INVOICE"
    : "RETAIL CASH MEMO";

  const subHeading = isWholesale
    ? "B2B WHOLESALE TRADE COPY"
    : isGst
    ? "ORIGINAL FOR RECIPIENT"
    : "CUSTOMER COPY";

  // Financial calculations
  const totalTax = Number(invoice.taxAmount || 0);
  const halfTax = totalTax / 2;
  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discount || 0);
  const grandTotal = Number(invoice.totalAmount || 0);
  const amountInWords = numberToWordsIndian(grandTotal);

  // Group items by HSN / GST Rate for Indian GST statutory analysis table
  const itemsList = invoice.items || [];
  const totalItemCount = itemsList.length;
  const totalQtyCount = itemsList.reduce(
    (sum, item) => sum + (parseFloat(item.quantity) || 1),
    0
  );

  const hsnSummaryMap = itemsList.reduce((acc, item) => {
    const hsnKey = item.hsn ? String(item.hsn).trim() : "NA";
    const qty = parseFloat(item.quantity) || 1;
    const rate = Number(
      item.gstRate ?? (isGst ? shopSettings?.defaultGstRate || 18 : 0)
    );
    const itemTot = Number(
      item.total || qty * (item.unitPrice || item.price || 0)
    );

    // Calculate item taxable value
    let taxable = itemTot;
    let tax = 0;
    if (isGst && rate > 0) {
      taxable = itemTot / (1 + rate / 100);
      tax = itemTot - taxable;
    }

    if (!acc[hsnKey]) {
      acc[hsnKey] = {
        hsn: hsnKey,
        gstRate: rate,
        taxableValue: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        totalTax: 0,
      };
    }
    acc[hsnKey].taxableValue += taxable;
    acc[hsnKey].cgstAmount += tax / 2;
    acc[hsnKey].sgstAmount += tax / 2;
    acc[hsnKey].totalTax += tax;
    return acc;
  }, {});

  const hsnSummaryList = Object.values(hsnSummaryMap);

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const customerPhone = invoice.customer?.phone;
    if (!customerPhone) {
      alert("Customer mobile number is not available for this bill.");
      return;
    }

    const billTypeLabel = isGst ? "Tax Invoice (GST)" : "Retail Cash Memo";
    const khataSnippet = invoice.customerKhata
      ? `\n*Udhar Khata Status:*\n` +
        (invoice.customerKhata.previousBalance > 0
          ? `• Purana Udhar: ₹${Number(invoice.customerKhata.previousBalance).toFixed(2)}\n`
          : "") +
        `• Is Bill Ka Udhar: ₹${grandTotal.toFixed(2)}\n` +
        `• Kul Baaki (Total Balance): *₹${Number(invoice.customerKhata.currentBalance).toFixed(2)}*\n`
      : "";

    const message =
      `Namaste ${invoice.customer?.name || "Customer"} Ji! 🧾\n` +
      `Thank you for shopping at *${shopInfo.storeName}*.\n\n` +
      `Bill Type: *${billTypeLabel}*\n` +
      `Invoice No: *${invoice.invoiceNumber}*\n` +
      (invoice.offerNote ? `Offer / Gift: *🎁 ${invoice.offerNote}*\n` : "") +
      `Total Amount: *₹${grandTotal.toFixed(2)}*\n` +
      `Payment Mode: *${(invoice.paymentMethod || "CASH").toUpperCase()}*` +
      (invoice.paymentStatus === "pending" ? " *(UNPAID / UDHAR)*" : "") +
      `\n` +
      khataSnippet +
      `\n` +
      (shopInfo.phone ? `Store Contact: ${shopInfo.phone}\n` : "") +
      `Have a wonderful day! Please visit again.`;

    const encodedMsg = encodeURIComponent(message);
    const cleanPhone = customerPhone.replace(/\D/g, "");
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    window.open(`https://wa.me/${fullPhone}?text=${encodedMsg}`, "_blank");
  };

  // Generate dynamic UPI QR link
  const upiQrData = shopInfo.upiId
    ? `upi://pay?pa=${shopInfo.upiId}&pn=${encodeURIComponent(
        shopInfo.upiName || shopInfo.storeName
      )}&am=${grandTotal.toFixed(2)}&cu=INR&tn=Invoice-${invoice.invoiceNumber}`
    : "";
  const upiQrUrl = upiQrData
    ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=3&data=${encodeURIComponent(
        upiQrData
      )}`
    : "";

  const isA4 = printFormat === "a4";
  const isThermal58 = printFormat === "thermal-58";
  const isThermal80 = printFormat === "thermal-80";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1 sm:p-2 bg-obsidian-950/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
      {/* Modal Container */}
      <div
        className={`bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl sm:rounded-3xl w-full shadow-2xl overflow-hidden my-auto mx-auto transition-all ${
          isA4 ? "max-w-6xl" : isThermal58 ? "max-w-sm" : "max-w-md"
        }`}
      >
        {/* ========================================================================= */}
        {/* Top Control Bar / Format Switcher                                        */}
        {/* ========================================================================= */}
        <div className="no-print flex flex-wrap items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-100 dark:border-white/5 bg-slate-50/90 dark:bg-white/[0.02] gap-2.5">
          {/* Format Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 dark:bg-white/10 rounded-2xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPrintFormat("thermal-80")}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition ${
                isThermal80
                  ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Receipt size={14} />
              <span>Thermal 80mm</span>
            </button>

            <button
              type="button"
              onClick={() => setPrintFormat("thermal-58")}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition ${
                isThermal58
                  ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Receipt size={14} />
              <span>Thermal 58mm</span>
            </button>

            <button
              type="button"
              onClick={() => setPrintFormat("a4")}
              className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition ${
                isA4
                  ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileText size={14} />
              <span>A4 Invoice</span>
            </button>
          </div>

          {/* Badges & Close */}
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xl border flex items-center gap-1 ${
                isGst
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
                  : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20"
              }`}
            >
              {isGst ? "🧾 GST Tax Invoice" : "📄 Retail Memo"}
            </span>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 transition"
              title="Close Preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* Scrollable Receipt Body (Preview Screen)                                 */}
        {/* ========================================================================= */}
        <div
          className={`overflow-y-auto overflow-x-auto bg-slate-100/80 dark:bg-black/60 flex flex-col items-center ${
            isA4 ? "p-1 sm:p-2 max-h-[80vh]" : "p-3 sm:p-6 max-h-[75vh]"
          }`}
        >
          {/* ===================================================================== */}
          {/* OPTION 1 & 2: THERMAL POS RECEIPT (80mm & 58mm)                       */}
          {/* ===================================================================== */}
          {!isA4 ? (
            <div
              ref={receiptRef}
              id="printable-receipt"
              className={`print-receipt ${
                isThermal58 ? "thermal-58mm" : "thermal-80mm"
              } w-full ${
                isThermal58 ? "max-w-[270px] text-[10px]" : "max-w-[340px] text-[11px]"
              } mx-auto shrink-0 bg-[#fffdfa] text-slate-900 p-4 sm:p-5 rounded-2xl shadow-lg border border-amber-200/70 font-mono leading-tight select-text my-2`}
              style={{
                fontFamily:
                  "'SF Mono', Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
              }}
            >
              {/* Decorative Receipt Header Border */}
              <div className="text-center pb-2 mb-2 border-b-2 border-dashed border-slate-800">
                {/* Store Name */}
                <h2 className="text-base font-black uppercase tracking-tight text-slate-950 font-sans">
                  {shopInfo.storeName}
                </h2>

                {shopInfo.tagline && (
                  <p className="text-[10px] text-slate-600 font-sans italic mt-0.5">
                    {shopInfo.tagline}
                  </p>
                )}

                {shopInfo.category && (
                  <div className="mt-1">
                    <span className="inline-block text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded text-slate-700 font-sans">
                      {shopInfo.category}
                    </span>
                  </div>
                )}

                {/* Slip Type Header */}
                <div className="my-1.5">
                  <span className="inline-block px-2.5 py-0.5 text-[10px] font-black bg-slate-900 text-white rounded uppercase tracking-wider font-sans">
                    {billHeading}
                  </span>
                  <div className="text-[8px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5">
                    {subHeading}
                  </div>
                </div>

                {/* Store Address & Contact */}
                {fullAddress && (
                  <p className="text-[10px] text-slate-700 leading-tight mt-1">
                    {fullAddress}
                  </p>
                )}
                {shopInfo.phone && (
                  <p className="text-[10px] text-slate-800 font-bold mt-0.5">
                    Ph: {shopInfo.phone}
                    {shopInfo.altPhone ? ` / ${shopInfo.altPhone}` : ""}
                  </p>
                )}
                {isGst && shopInfo.gstin && (
                  <p className="text-[10px] font-extrabold text-slate-950 mt-0.5">
                    GSTIN: {shopInfo.gstin}
                  </p>
                )}
                {shopInfo.fssaiNumber && (
                  <p className="text-[9px] text-slate-600">
                    FSSAI: {shopInfo.fssaiNumber}
                  </p>
                )}
              </div>

              {/* Invoice Meta Information */}
              <div className="pb-2 mb-2 border-b border-dashed border-slate-400 text-[10px] space-y-0.5">
                <div className="flex justify-between items-center">
                  <span>
                    Inv No: <strong>{invoice.invoiceNumber}</strong>
                  </span>
                  <span>{invoice.createdAt || "Today"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Cashier: {invoice.billedBy || "Counter POS"}</span>
                  <span>
                    Mode:{" "}
                    <strong className="uppercase">
                      {invoice.paymentMethod || "CASH"}
                    </strong>
                  </span>
                </div>
                {invoice.customer?.name && (
                  <div className="flex justify-between items-center text-slate-800 pt-1 border-t border-dotted border-slate-300">
                    <span className="truncate max-w-[140px]">
                      Cust: {invoice.customer.name}
                    </span>
                    <span>{invoice.customer.phone || ""}</span>
                  </div>
                )}
                {isGst && invoice.customer?.gstin && (
                  <div className="text-[9px] font-bold text-slate-900">
                    Cust GSTIN: {invoice.customer.gstin}
                  </div>
                )}
              </div>

              {/* Items Section */}
              <div className="pb-2 mb-2 border-b-2 border-dashed border-slate-800">
                {/* Column Headers for 80mm */}
                {!isThermal58 ? (
                  <div className="flex justify-between font-bold border-b border-slate-800 pb-1 mb-1 text-[10px] uppercase">
                    <span className="w-5/12">ITEM</span>
                    <span className="w-2/12 text-center">QTY</span>
                    <span className="w-2/12 text-right">RATE</span>
                    <span className="w-3/12 text-right">AMOUNT</span>
                  </div>
                ) : (
                  <div className="flex justify-between font-bold border-b border-slate-800 pb-1 mb-1 text-[9px] uppercase">
                    <span>ITEM / QTY x RATE</span>
                    <span>AMOUNT</span>
                  </div>
                )}

                {/* Items Listing */}
                <div className="space-y-1.5">
                  {itemsList.map((item, idx) => {
                    const qty = parseFloat(item.quantity) || 1;
                    const unitPrice = Number(item.unitPrice || item.price || 0);
                    const itemTot = Number(item.total || qty * unitPrice);
                    const unitLabel =
                      item.unit && item.unit !== "Piece" ? ` ${item.unit}` : "";

                    return !isThermal58 ? (
                      /* 80mm Item Row */
                      <div key={idx} className="text-[10px] leading-tight">
                        <div className="flex justify-between items-start">
                          <span className="w-5/12 font-sans font-semibold text-slate-950 pr-1 break-words">
                            {item.name}
                          </span>
                          <span className="w-2/12 text-center font-bold">
                            {qty}
                            {unitLabel}
                          </span>
                          <span className="w-2/12 text-right">
                            ₹{unitPrice.toFixed(1)}
                          </span>
                          <span className="w-3/12 text-right font-extrabold text-slate-950">
                            ₹{itemTot.toFixed(2)}
                          </span>
                        </div>
                        {getItemAttributeTag(item) && (
                          <div className="text-[8px] font-mono font-semibold text-slate-700 pl-0.5">
                            [{getItemAttributeTag(item)}]
                          </div>
                        )}
                        {item.secondaryQuantity > 0 && (
                          <div className="text-[8px] font-semibold text-teal-800 pl-0.5">
                            📋 {item.secondaryQuantity} {item.secondaryUnit || "Strip"}{item.secondaryQuantity > 1 ? "s" : ""} ({qty} {item.unit || "Tabs"})
                          </div>
                        )}
                        {item.boxQuantity > 0 && (
                          <div className="text-[8px] font-semibold text-purple-800 pl-0.5">
                            📦 {item.boxQuantity} {item.wholesaleUnit || "Box"}{item.boxQuantity > 1 ? "es" : ""} ({qty} {item.unit || "Pcs"})
                          </div>
                        )}
                        {item.isFree && (
                          <div className="text-[8px] font-extrabold text-emerald-700 pl-0.5">
                            🎁 100% FREE ITEM
                          </div>
                        )}
                        {!item.isFree && item.itemDiscount > 0 && (
                          <div className="text-[8px] font-medium text-emerald-700 pl-0.5">
                            🏷️ Disc: -₹{Number(item.itemDiscount).toFixed(1)}
                          </div>
                        )}
                        {item.freeGift && (
                          <div className="text-[8px] font-semibold text-amber-700 pl-0.5">
                            🎁 Gift: {item.freeGift}
                          </div>
                        )}
                        {isGst && (item.hsn || item.gstRate !== undefined) && (
                          <div className="text-[8px] text-slate-500 pl-0.5">
                            {item.hsn ? `HSN:${item.hsn}` : ""}
                            {item.gstRate !== undefined
                              ? ` | GST:${item.gstRate}%`
                              : ""}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* 58mm Compact Two-Row Item */
                      <div key={idx} className="text-[9px] leading-tight">
                        <div className="font-sans font-semibold text-slate-950 truncate">
                          {item.name}
                        </div>
                        {getItemAttributeTag(item) && (
                          <div className="text-[8px] font-mono text-slate-600 truncate">
                            [{getItemAttributeTag(item)}]
                          </div>
                        )}
                        {item.secondaryQuantity > 0 && (
                          <div className="text-[7.5px] font-semibold text-teal-800 truncate">
                            📋 {item.secondaryQuantity} {item.secondaryUnit || "Strip"} ({qty} {item.unit || "Tabs"})
                          </div>
                        )}
                        {item.boxQuantity > 0 && (
                          <div className="text-[7.5px] font-semibold text-purple-800 truncate">
                            📦 {item.boxQuantity} {item.wholesaleUnit || "Box"} ({qty} {item.unit || "Pcs"})
                          </div>
                        )}
                        {item.isFree && (
                          <div className="text-[7.5px] font-extrabold text-emerald-700 truncate">
                            🎁 100% FREE
                          </div>
                        )}
                        {!item.isFree && item.itemDiscount > 0 && (
                          <div className="text-[7.5px] font-medium text-emerald-700 truncate">
                            🏷️ Disc: -₹{Number(item.itemDiscount).toFixed(1)}
                          </div>
                        )}
                        {item.freeGift && (
                          <div className="text-[7.5px] font-semibold text-amber-700 truncate">
                            🎁 Gift: {item.freeGift}
                          </div>
                        )}
                        <div className="flex justify-between text-slate-700">
                          <span>
                            {qty}
                            {unitLabel} x ₹{unitPrice.toFixed(1)}
                            {isGst && item.gstRate ? ` (${item.gstRate}%)` : ""}
                          </span>
                          <span className="font-extrabold text-slate-950">
                            ₹{itemTot.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Totals & Calculations Breakdown */}
              <div className="pb-2 mb-2 border-b-2 border-dashed border-slate-800 space-y-1 text-[10px]">
                <div className="flex justify-between text-slate-600 text-[9px]">
                  <span>Total Items / Qty:</span>
                  <span>
                    {totalItemCount} items / {totalQtyCount.toFixed(2)} qty
                  </span>
                </div>

                <div className="flex justify-between text-slate-800">
                  <span>{isGst ? "Taxable Subtotal:" : "Subtotal:"}</span>
                  <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
                </div>

                {isGst && totalTax > 0 ? (
                  <>
                    <div className="flex justify-between text-slate-600 text-[9px]">
                      <span>CGST (Central Tax):</span>
                      <span>₹{halfTax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 text-[9px]">
                      <span>SGST (State Tax):</span>
                      <span>₹{halfTax.toFixed(2)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-slate-500 text-[9px]">
                    <span>GST Tax (Non-GST Memo):</span>
                    <span>₹0.00</span>
                  </div>
                )}

                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount Applied:</span>
                    <span>-₹{discount.toFixed(2)}</span>
                  </div>
                )}

                {invoice.offerNote && (
                  <div className="p-1 rounded bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[8.5px] text-center my-0.5">
                    🎁 Offer / Gift: {invoice.offerNote}
                  </div>
                )}

                {/* Big Net Amount Bar */}
                <div className="pt-1 mt-1 border-t-2 border-slate-900 flex justify-between items-center text-xs font-black text-slate-950 font-sans">
                  <span>NET AMOUNT:</span>
                  <span className="text-sm">₹{grandTotal.toFixed(2)}</span>
                </div>

                {/* Amount in words */}
                <div className="text-[8px] text-slate-600 italic leading-tight pt-0.5">
                  ({amountInWords})
                </div>

                <div className="text-[9px] font-bold text-slate-800 pt-0.5 flex justify-between">
                  <span>Payment Status:</span>
                  <span
                    className={`uppercase font-black ${
                      invoice.paymentStatus === "pending"
                        ? "text-rose-700 bg-rose-50 px-1 border border-rose-300"
                        : "text-emerald-800"
                    }`}
                  >
                    ● {invoice.paymentStatus === "pending" ? "UNPAID (UDHAR)" : invoice.paymentStatus || "PAID"} (
                    {invoice.paymentMethod || "CASH"})
                  </span>
                </div>

                {/* Udhar Khata Balance in Thermal Receipt */}
                {invoice.customerKhata && (
                  <div className="mt-1.5 pt-1 border-t border-dotted border-slate-400 text-[8.5px] font-mono space-y-0.5 text-slate-800">
                    {invoice.customerKhata.previousBalance > 0 && (
                      <div className="flex justify-between">
                        <span>Purana Baaki (Old Dues):</span>
                        <span>₹{Number(invoice.customerKhata.previousBalance).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-black text-rose-800">
                      <span>Kul Baaki (Total Udhar):</span>
                      <span>₹{Number(invoice.customerKhata.currentBalance).toFixed(2)}</span>
                    </div>
                    {invoice.customerKhata.creditLimit > 0 && (
                      <div className="flex justify-between text-slate-500 text-[8px]">
                        <span>Credit Limit:</span>
                        <span>₹{Number(invoice.customerKhata.creditLimit).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* UPI Dynamic QR Code */}
              {shopInfo.thermalShowQr !== false && upiQrUrl && (
                <div className="text-center py-2 border-b border-dashed border-slate-400">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-700 mb-1 font-sans">
                    Scan UPI QR to Pay / Verify
                  </p>
                  <img
                    src={upiQrUrl}
                    alt="UPI Payment QR Code"
                    className="w-24 h-24 mx-auto rounded-lg border border-slate-400 p-1 bg-white shadow-sm"
                  />
                  {shopInfo.upiId && (
                    <p className="text-[8px] font-mono text-slate-600 mt-1 font-bold">
                      UPI ID: {shopInfo.upiId}
                    </p>
                  )}
                </div>
              )}

              {/* Thermal Terms & Return Policy */}
              {shopInfo.thermalTerms && (
                <div className="pt-2 pb-1 text-[8px] text-left text-slate-600 font-sans">
                  <p className="font-bold uppercase text-[8px] text-slate-900 tracking-wider mb-0.5">
                    Terms & Return Policy:
                  </p>
                  <p className="whitespace-pre-line leading-tight">
                    {shopInfo.thermalTerms}
                  </p>
                </div>
              )}

              {/* Real Vector Barcode */}
              <div className="py-2 flex justify-center">
                <BarcodeSvg
                  value={invoice.invoiceNumber}
                  height={26}
                  showLabel={true}
                />
              </div>

              {/* Thermal Footer Greeting */}
              <div className="text-center pt-2 border-t border-dashed border-slate-400 space-y-1">
                <p className="text-[10px] text-slate-900 font-bold font-sans">
                  {shopInfo.thermalFooterNote}
                </p>
                <p className="text-[8px] font-mono tracking-widest text-slate-400 uppercase pt-0.5">
                  ★ POWERED BY BILLSAATHI POS ★
                </p>
              </div>
            </div>
          ) : (
            /* ===================================================================== */
            /* OPTION 3: FULL A4 TAX INVOICE / RETAIL CASH MEMO                      */
            /* ===================================================================== */
            <div
              ref={receiptRef}
              id="printable-receipt"
              className="print-receipt a4-invoice w-full max-w-[99.5%] sm:max-w-[1100px] mx-auto shrink-0 bg-white text-slate-900 p-3 sm:p-5 rounded-2xl shadow-xl font-sans text-xs border border-slate-200 relative overflow-hidden select-text space-y-4 my-1"
            >
              {/* Premium Top Emerald Brand Accent Bar */}
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-700" />

              {/* Top Header: Store Branding & Invoice Title */}
              <div className="flex items-start justify-between pb-5 border-b border-slate-200/90 gap-4 pt-1">
                {/* Left: Store Branding */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">
                      {shopInfo.storeName}
                    </h1>
                  </div>

                  {shopInfo.tagline && (
                    <p className="text-xs text-slate-500 font-medium italic">
                      {shopInfo.tagline}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {shopInfo.category && (
                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                        {shopInfo.category}
                      </span>
                    )}

                    {isGst && shopInfo.gstin && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono">
                        GSTIN: {shopInfo.gstin}
                      </span>
                    )}

                    {shopInfo.pan && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200 font-mono">
                        PAN: {shopInfo.pan}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Invoice Type & Meta Pill */}
                <div className="text-right space-y-1">
                  <div className="inline-block">
                    <h2 className="text-2xl font-black uppercase tracking-tight text-slate-900">
                      {billHeading}
                    </h2>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                      {subHeading}
                    </span>
                  </div>

                  {/* Clean Invoice Meta Box */}
                  <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 text-[11px] space-y-0.5 text-left inline-block min-w-[210px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Invoice No:</span>
                      <strong className="font-mono text-slate-900">
                        {invoice.invoiceNumber}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Date:</span>
                      <span className="font-medium text-slate-800">
                        {invoice.createdAt || "Today"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Place of Supply:</span>
                      <span className="font-semibold text-slate-800">
                        {shopInfo.state} ({shopInfo.stateCode})
                      </span>
                    </div>
                    {isGst && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">Reverse Charge:</span>
                        <span className="font-semibold text-slate-700">No</span>
                      </div>
                    )}
                    {invoice.poNumber && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">P.O. / Order #:</span>
                        <strong className="font-mono text-slate-800">{invoice.poNumber}</strong>
                      </div>
                    )}
                    {invoice.creditDays > 0 && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">Payment Terms:</span>
                        <span className="font-semibold text-purple-700">Net {invoice.creditDays} Days</span>
                      </div>
                    )}
                    {invoice.dueDate && (
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-500">Payment Due:</span>
                        <strong className="font-mono text-rose-700">
                          {new Date(invoice.dueDate).toLocaleDateString("en-IN")}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Seller & Buyer 2-Column Info Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* 1. Billed By (Supplier / Store Details) */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2 text-[11px]">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-extrabold uppercase tracking-wider text-[10px] border-b border-slate-200 pb-1.5">
                    <Building2 size={13} className="text-emerald-600" />
                    <span>Billed By (Supplier)</span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-950 text-sm">
                      {shopInfo.storeName}
                    </h3>
                    {fullAddress && (
                      <p className="text-slate-600 leading-snug mt-0.5">
                        {fullAddress}
                      </p>
                    )}
                  </div>

                  <div className="space-y-0.5 text-slate-700 pt-1">
                    {shopInfo.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone size={12} className="text-slate-400" />
                        <span>
                          {shopInfo.phone}
                          {shopInfo.altPhone ? ` / ${shopInfo.altPhone}` : ""}
                        </span>
                      </div>
                    )}
                    {shopInfo.email && (
                      <div className="flex items-center gap-1.5">
                        <Mail size={12} className="text-slate-400" />
                        <span>{shopInfo.email}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-slate-200/70 text-[10px] space-y-0.5">
                    {isGst && shopInfo.gstin && (
                      <div>
                        <span className="text-slate-500">GSTIN: </span>
                        <strong className="font-mono text-emerald-800">
                          {shopInfo.gstin}
                        </strong>{" "}
                        <span className="text-slate-500">
                          (State Code: {shopInfo.stateCode})
                        </span>
                      </div>
                    )}
                    {shopInfo.pan && (
                      <div>
                        <span className="text-slate-500">PAN: </span>
                        <strong className="font-mono text-slate-800">
                          {shopInfo.pan}
                        </strong>
                      </div>
                    )}
                    {shopInfo.fssaiNumber && (
                      <div>
                        <span className="text-slate-500">FSSAI Lic: </span>
                        <strong className="font-mono text-slate-700">
                          {shopInfo.fssaiNumber}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Billed To (Customer / Buyer Details) */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-2 text-[11px] flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                      <div className="flex items-center gap-1.5 text-slate-700 font-extrabold uppercase tracking-wider text-[10px]">
                        <MapPin size={13} className="text-slate-500" />
                        <span>Billed To (Buyer / Customer)</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase border ${
                          invoice.paymentStatus === "pending"
                            ? "text-amber-800 bg-amber-100/90 border-amber-300"
                            : "text-emerald-700 bg-emerald-100/70 border-emerald-300"
                        }`}
                      >
                        {invoice.paymentStatus === "pending" ? "⏳ UNPAID (UDHAR)" : invoice.paymentStatus || "PAID"}
                      </span>
                    </div>

                    <div className="mt-2">
                      {invoice.customer?.companyName && (
                        <h3 className="font-extrabold text-slate-950 text-sm flex items-center gap-1.5">
                          <span>M/s {invoice.customer.companyName}</span>
                          {isWholesale && (
                            <span className="text-[9px] bg-purple-100 text-purple-800 font-bold px-1.5 py-0.2 rounded border border-purple-300">
                              Wholesale Party
                            </span>
                          )}
                        </h3>
                      )}
                      <h4
                        className={`font-bold text-slate-900 ${
                          invoice.customer?.companyName ? "text-xs text-slate-700 mt-0.5" : "text-sm"
                        }`}
                      >
                        {invoice.customer?.name
                          ? invoice.customer.companyName
                            ? `Attn: ${invoice.customer.name}`
                            : invoice.customer.name
                          : "Cash Customer / Walk-in"}
                      </h4>
                      <p className="text-slate-600 mt-0.5">
                        Phone:{" "}
                        <strong className="text-slate-800">
                          {invoice.customer?.phone || "N/A"}
                        </strong>
                      </p>
                      {invoice.customer?.address && (
                        <p className="text-slate-600 leading-snug mt-0.5">
                          Address: {invoice.customer.address}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 text-[10px] space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Payment Mode:</span>
                      <strong className="font-bold uppercase text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {invoice.paymentMethod || "CASH"}
                      </strong>
                    </div>

                    {isGst && invoice.customer?.gstin && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Customer GSTIN:</span>
                        <strong className="font-mono text-emerald-800">
                          {invoice.customer.gstin}
                        </strong>
                      </div>
                    )}

                    {invoice.doctorName && (
                      <div className="flex justify-between items-center text-rose-800 bg-rose-50/50 px-1.5 py-0.5 rounded">
                        <span className="font-medium">Prescribing Doctor:</span>
                        <strong className="font-bold">{invoice.doctorName}</strong>
                      </div>
                    )}

                    {/* Transport & Bilty Details */}
                    {(invoice.transportDetails?.transporterName ||
                      invoice.transporterName ||
                      invoice.transportDetails?.lrBiltyNumber ||
                      invoice.transportDetails?.ewayBillNumber) && (
                      <div className="text-[10px] bg-amber-50/70 border border-amber-200/80 p-2 rounded-lg space-y-0.5">
                        <div className="font-bold text-amber-900 uppercase text-[9px]">
                          🚚 Transport & Dispatch Details:
                        </div>
                        {(invoice.transportDetails?.transporterName || invoice.transporterName) && (
                          <div className="flex justify-between">
                            <span className="text-slate-600">Transporter:</span>
                            <strong className="text-slate-900">
                              {invoice.transportDetails?.transporterName || invoice.transporterName}
                            </strong>
                          </div>
                        )}
                        {(invoice.transportDetails?.vehicleNumber || invoice.vehicleNumber) && (
                          <div className="flex justify-between">
                            <span className="text-slate-600">Vehicle #:</span>
                            <strong className="font-mono text-slate-900">
                              {invoice.transportDetails?.vehicleNumber || invoice.vehicleNumber}
                            </strong>
                          </div>
                        )}
                        {(invoice.transportDetails?.lrBiltyNumber || invoice.lrNumber) && (
                          <div className="flex justify-between">
                            <span className="text-slate-600">LR / Bilty #:</span>
                            <strong className="font-mono text-slate-900">
                              {invoice.transportDetails?.lrBiltyNumber || invoice.lrNumber}
                            </strong>
                          </div>
                        )}
                        {invoice.transportDetails?.ewayBillNumber && (
                          <div className="flex justify-between">
                            <span className="text-slate-600">E-Way Bill #:</span>
                            <strong className="font-mono text-slate-900">
                              {invoice.transportDetails.ewayBillNumber}
                            </strong>
                          </div>
                        )}
                        {invoice.transportDetails?.destination && (
                          <div className="flex justify-between">
                            <span className="text-slate-600">Destination:</span>
                            <strong className="text-slate-900">
                              {invoice.transportDetails.destination}
                            </strong>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Udhar Khata Balance in A4 Invoice */}
                    {invoice.customerKhata && (
                      <div className="mt-1 pt-1.5 border-t border-dashed border-amber-300 bg-amber-50/70 p-2 rounded-lg text-[10.5px] space-y-0.5">
                        <div className="flex justify-between items-center font-bold text-amber-900">
                          <span>Customer Udhar Khata:</span>
                          {invoice.customerKhata.creditLimit > 0 && (
                            <span className="text-[9px] font-normal text-slate-600">
                              Limit: ₹{Number(invoice.customerKhata.creditLimit).toFixed(2)}
                            </span>
                          )}
                        </div>
                        {invoice.customerKhata.previousBalance > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Purana Udhar:</span>
                            <span className="font-mono">₹{Number(invoice.customerKhata.previousBalance).toFixed(2)}</span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-rose-700">
                          <span>Kul Baaki (Total Outstanding):</span>
                          <span className="font-mono font-black">₹{Number(invoice.customerKhata.currentBalance).toFixed(2)}</span>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-slate-600">
                      <span>Billed By Cashier:</span>
                      <span className="font-medium">
                        {invoice.billedBy || "Counter POS"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Table (Centerpiece) */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">
                      <th className="py-3 px-3 text-center w-10">#</th>
                      <th className="py-3 px-3">Description of Goods</th>
                      {isGst && (
                        <th className="py-3 px-2 text-center w-20">HSN/SAC</th>
                      )}
                      <th className="py-3 px-2 text-center w-20">Qty</th>
                      <th className="py-3 px-3 text-right w-24">Unit Rate</th>
                      {isGst && (
                        <th className="py-3 px-3 text-right w-24">Taxable</th>
                      )}
                      {isGst && (
                        <th className="py-3 px-2 text-center w-16">GST</th>
                      )}
                      <th className="py-3 px-4 text-right w-28">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-[11px]">
                    {itemsList.map((item, idx) => {
                      const qty = parseFloat(item.quantity) || 1;
                      const unitPrice = Number(item.unitPrice || item.price || 0);
                      const itemTot = Number(item.total || qty * unitPrice);
                      const rate = Number(
                        item.gstRate ?? (isGst ? shopSettings?.defaultGstRate || 18 : 0)
                      );
                      const taxable =
                        isGst && rate > 0
                          ? itemTot / (1 + rate / 100)
                          : itemTot;
                      const unitLabel =
                        item.unit && item.unit !== "Piece" ? ` ${item.unit}` : "";

                      return (
                        <tr
                          key={idx}
                          className="hover:bg-slate-50/70 transition-colors even:bg-slate-50/40"
                        >
                          <td className="py-2.5 px-3 text-center text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                              <span>{item.name}</span>
                              {item.isFree && (
                                <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.2 rounded border border-emerald-300">
                                  🎁 100% FREE
                                </span>
                              )}
                              {!item.isFree && item.itemDiscount > 0 && (
                                <span className="text-[9px] bg-rose-100 text-rose-800 font-bold px-1.5 py-0.2 rounded border border-rose-300">
                                  🏷️ -₹{Number(item.itemDiscount).toFixed(1)} Off
                                </span>
                              )}
                              {item.freeGift && (
                                <span className="text-[9px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.2 rounded border border-amber-300">
                                  🎁 Free Gift: {item.freeGift}
                                </span>
                              )}
                              {item.hasSecondaryUnit && item.secondaryQuantity > 0 && (
                                <span className="text-[9px] bg-teal-100 text-teal-900 font-bold px-1.5 py-0.2 rounded border border-teal-300">
                                  📋 {item.secondaryQuantity} {item.secondaryUnit || "Strip"}{item.secondaryQuantity > 1 ? "s" : ""} ({item.unitsPerSecondary || 10} {item.unit || "Tabs"}/strip)
                                </span>
                              )}
                              {item.billingType === "box" && item.boxQuantity > 0 && (
                                <span className="text-[9px] bg-purple-100 text-purple-900 font-bold px-1.5 py-0.2 rounded border border-purple-300">
                                  📦 {item.boxQuantity} {item.wholesaleUnit || "Box"} ({item.packSize || 1} {item.hasSecondaryUnit ? item.secondaryUnit || "strips" : "pcs"}/box)
                                </span>
                              )}
                            </div>
                            {getItemAttributeTag(item) && (
                              <div className="text-[9.5px] font-semibold text-emerald-700 font-mono">
                                {getItemAttributeTag(item)}
                              </div>
                            )}
                            {item.barcode && (
                              <div className="text-[9px] text-slate-400 font-mono">
                                Barcode: {item.barcode}
                              </div>
                            )}
                          </td>
                          {isGst && (
                            <td className="py-2.5 px-2 text-center font-mono text-slate-600">
                              {item.hsn || "-"}
                            </td>
                          )}
                          <td className="py-2.5 px-2 text-center font-bold text-slate-900">
                            <div>
                              {qty}
                              {unitLabel}
                            </div>
                            {item.secondaryQuantity > 0 && (
                              <div className="text-[9px] font-semibold text-teal-700 bg-teal-50 rounded px-1 mt-0.5 whitespace-nowrap">
                                {item.secondaryQuantity} {item.secondaryUnit || "Strips"}
                              </div>
                            )}
                            {item.boxQuantity > 0 && (
                              <div className="text-[9px] font-semibold text-purple-700 bg-purple-50 rounded px-1 mt-0.5 whitespace-nowrap">
                                {item.boxQuantity} {item.wholesaleUnit || "Boxes"}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                            ₹{unitPrice.toFixed(2)}
                          </td>
                          {isGst && (
                            <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                              ₹{taxable.toFixed(2)}
                            </td>
                          )}
                          {isGst && (
                            <td className="py-2.5 px-2 text-center text-emerald-800 font-bold font-mono">
                              {rate}%
                            </td>
                          )}
                          <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-950">
                            ₹{itemTot.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {/* Table Summary Footer */}
                  <tfoot>
                    <tr className="bg-slate-100/90 font-bold text-slate-900 text-[11px] border-t-2 border-slate-300">
                      <td colSpan={isGst ? 3 : 2} className="py-2.5 px-3">
                        Total Items: {totalItemCount}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        {totalQtyCount.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500">
                        Total
                      </td>
                      {isGst && (
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{subtotal.toFixed(2)}
                        </td>
                      )}
                      {isGst && <td className="py-2.5 px-2 text-center">-</td>}
                      <td className="py-2.5 px-4 text-right font-mono text-emerald-800">
                        ₹{grandTotal.toFixed(2)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* GST Tax Breakdown Table (HSN / SAC Analysis) */}
              {isGst && hsnSummaryList.length > 0 && totalTax > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    GST Tax Analysis & HSN Summary
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left border-collapse text-[10px]">
                      <thead>
                        <tr className="bg-slate-100 text-slate-700 uppercase font-semibold border-b border-slate-200">
                          <th className="py-2 px-3">HSN/SAC</th>
                          <th className="py-2 px-3 text-right">Taxable Val (₹)</th>
                          <th className="py-2 px-3 text-center">CGST %</th>
                          <th className="py-2 px-3 text-right">CGST Amt (₹)</th>
                          <th className="py-2 px-3 text-center">SGST %</th>
                          <th className="py-2 px-3 text-right">SGST Amt (₹)</th>
                          <th className="py-2 px-3 text-right">Total Tax (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {hsnSummaryList.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-2 px-3 font-semibold text-slate-800">
                              {row.hsn}
                            </td>
                            <td className="py-2 px-3 text-right">
                              ₹{row.taxableValue.toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {(row.gstRate / 2).toFixed(1)}%
                            </td>
                            <td className="py-2 px-3 text-right">
                              ₹{row.cgstAmount.toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {(row.gstRate / 2).toFixed(1)}%
                            </td>
                            <td className="py-2 px-3 text-right">
                              ₹{row.sgstAmount.toFixed(2)}
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-slate-900">
                              ₹{row.totalTax.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50 font-bold border-t border-slate-200 font-mono text-slate-900">
                          <td className="py-2 px-3 uppercase">Total</td>
                          <td className="py-2 px-3 text-right">
                            ₹{subtotal.toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-center">-</td>
                          <td className="py-2 px-3 text-right">
                            ₹{halfTax.toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-center">-</td>
                          <td className="py-2 px-3 text-right">
                            ₹{halfTax.toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-right text-emerald-800">
                            ₹{totalTax.toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Bank & Totals Split Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                {/* Left: Bank Account, UPI QR & Amount in Words */}
                <div className="space-y-3.5">
                  {/* Amount in words */}
                  <div className="p-3 bg-slate-50 border border-slate-200/90 rounded-2xl">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                      Total Amount in Words:
                    </span>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 italic">
                      {amountInWords}
                    </p>
                  </div>

                  {/* Bank Details Card */}
                  <div className="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 text-[11px] space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900 border-b border-slate-200 pb-1.5">
                      <CreditCard size={14} className="text-emerald-600" />
                      <span>Bank & Digital Payment Details</span>
                    </div>

                    {shopInfo.bankAccountNumber ? (
                      <div className="grid grid-cols-2 gap-2 text-slate-700 text-[10px]">
                        <div>
                          <span className="text-slate-400 block text-[9px]">
                            Bank Name
                          </span>
                          <strong>{shopInfo.bankName || "Bank Account"}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px]">
                            Account Holder
                          </span>
                          <strong>{shopInfo.bankAccountHolder}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px]">
                            Account Number
                          </span>
                          <strong className="font-mono text-slate-900">
                            {shopInfo.bankAccountNumber}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[9px]">
                            IFSC Code
                          </span>
                          <strong className="font-mono text-emerald-800">
                            {shopInfo.bankIfsc || "N/A"}
                          </strong>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-500 italic">
                        Bank details configured in Store Settings.
                      </p>
                    )}

                    {/* Dynamic UPI QR inside Bank Box */}
                    {upiQrUrl && (
                      <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                        <img
                          src={upiQrUrl}
                          alt="Scan to Pay QR"
                          className="w-16 h-16 rounded-xl border border-slate-300 bg-white p-1 shadow-sm"
                        />
                        <div className="text-[10px] text-slate-600 space-y-0.5">
                          <span className="font-bold block text-slate-950 flex items-center gap-1">
                            <Sparkles size={12} className="text-emerald-600" />
                            Scan & Pay via UPI
                          </span>
                          <p className="text-[9px] text-slate-500">
                            Google Pay, PhonePe, Paytm, BHIM
                          </p>
                          <span className="font-mono text-emerald-800 font-bold block text-[10px]">
                            {shopInfo.upiId}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Calculations Summary Box */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-slate-700">
                      <span>{isGst ? "Taxable Subtotal:" : "Subtotal:"}</span>
                      <span className="font-mono font-semibold">
                        ₹{subtotal.toFixed(2)}
                      </span>
                    </div>

                    {isGst && totalTax > 0 ? (
                      <>
                        <div className="flex justify-between items-center text-slate-600 text-[10px]">
                          <span>CGST (Central Tax):</span>
                          <span className="font-mono">₹{halfTax.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-600 text-[10px]">
                          <span>SGST (State Tax):</span>
                          <span className="font-mono">₹{halfTax.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center font-bold text-slate-800 pt-1 border-t border-slate-200">
                          <span>Total GST Tax:</span>
                          <span className="font-mono text-emerald-800">
                            ₹{totalTax.toFixed(2)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between items-center text-slate-500 text-[10px]">
                        <span>GST Tax (Non-GST):</span>
                        <span className="font-mono">₹0.00</span>
                      </div>
                    )}

                    {discount > 0 && (
                      <div className="flex justify-between items-center text-emerald-700 font-bold">
                        <span>Discount Applied:</span>
                        <span className="font-mono">-₹{discount.toFixed(2)}</span>
                      </div>
                    )}

                    {invoice.offerNote && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[10px] flex items-center justify-between">
                        <span>🎁 Special Offer / Gift:</span>
                        <span className="font-bold">{invoice.offerNote}</span>
                      </div>
                    )}
                  </div>

                  {/* Grand Total Bar */}
                  <div className="pt-3 border-t-2 border-slate-900">
                    <div className="p-3 bg-gradient-to-r from-slate-950 to-slate-900 text-white rounded-xl flex justify-between items-center shadow-md">
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 block">
                          Total Payable Amount
                        </span>
                        <span className="text-xs font-semibold text-slate-300">
                          GRAND TOTAL
                        </span>
                      </div>
                      <span className="text-xl font-black font-mono tracking-tight text-white">
                        ₹{grandTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Declarations, Terms & Signatory Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-[10px] print-avoid-break">
                {/* Left: Statutory GST Declaration & Terms */}
                <div className="space-y-2 text-slate-600">
                  {shopInfo.declaration && (
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="font-bold text-slate-900 uppercase block text-[9px] mb-0.5">
                        Statutory Declaration:
                      </span>
                      <p className="text-[9px] leading-relaxed text-slate-600">
                        {shopInfo.declaration}
                      </p>
                    </div>
                  )}

                  {shopInfo.a4Terms && (
                    <div>
                      <span className="font-bold uppercase text-slate-900 block mb-0.5 text-[9px]">
                        Terms & Conditions:
                      </span>
                      <p className="whitespace-pre-line leading-relaxed font-sans text-[9px] text-slate-600">
                        {shopInfo.a4Terms}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right: Barcode & Authorized Signatory */}
                <div className="flex flex-col justify-between items-end text-right h-32">
                  <div className="space-y-1">
                    <BarcodeSvg
                      value={invoice.invoiceNumber}
                      height={26}
                      showLabel={false}
                    />
                    <span className="font-bold text-slate-900 text-[11px] block">
                      For {shopInfo.storeName}
                    </span>
                  </div>

                  <div className="w-48 text-center border-t border-slate-400 pt-1 text-slate-500 font-semibold text-[10px]">
                    Authorized Signatory / Seal
                  </div>
                </div>
              </div>

              {/* Footer Note */}
              {shopInfo.a4FooterNote && (
                <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500 font-medium print-avoid-break">
                  {shopInfo.a4FooterNote}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* Modal Bottom Actions Bar                                                  */}
        {/* ========================================================================= */}
        <div className="no-print p-4 bg-slate-50/95 dark:bg-obsidian-950 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 transition shadow-sm active:scale-98"
          >
            <Share2 size={15} />
            <span>Send on WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg shadow-emerald-600/25 transition active:scale-98"
          >
            <Printer size={15} />
            <span>
              {isA4
                ? `Print A4 ${isGst ? "Tax Invoice" : "Retail Memo"}`
                : isThermal58
                ? "Print Thermal Slip (58mm)"
                : "Print Thermal Slip (80mm)"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BillReceiptModal;
