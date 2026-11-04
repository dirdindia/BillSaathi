import React, { useRef, useState } from "react";
import {
  Printer,
  X,
  Share2,
  CheckCircle2,
  QrCode,
  FileText,
  Receipt,
  Building2,
  Phone,
  Mail,
  MapPin,
  Check,
  Copy,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const BillReceiptModal = ({ invoice, onClose }) => {
  const { shopSettings } = useAuth();
  const receiptRef = useRef(null);

  // Default active tab comes from shopSettings.defaultPrinterType or 'thermal'
  const [printFormat, setPrintFormat] = useState(
    shopSettings.defaultPrinterType || "thermal"
  );

  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const customerPhone = invoice.customer?.phone;
    if (!customerPhone) {
      alert("Customer mobile number is not available for this bill.");
      return;
    }

    const message =
      `Namaste ${invoice.customer?.name || "Customer"} Ji! 🧾\n` +
      `Thank you for shopping at *${shopSettings.storeName}*.\n\n` +
      `Invoice No: *${invoice.invoiceNumber}*\n` +
      `Total Amount: *₹${Number(invoice.totalAmount).toFixed(2)}*\n` +
      `Payment Mode: *${invoice.paymentMethod?.toUpperCase()}*\n\n` +
      `Have a wonderful day! Visit again.`;

    const encodedMsg = encodeURIComponent(message);
    const cleanPhone = customerPhone.replace(/\D/g, "");
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    window.open(`https://wa.me/${fullPhone}?text=${encodedMsg}`, "_blank");
  };

  // Generate UPI QR link if UPI is configured
  const upiQrData = shopSettings.upiId
    ? `upi://pay?pa=${shopSettings.upiId}&pn=${encodeURIComponent(
        shopSettings.upiName || shopSettings.storeName
      )}&am=${invoice.totalAmount}&cu=INR&tn=Bill-${invoice.invoiceNumber}`
    : "";
  const upiQrUrl = upiQrData
    ? `https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=4&data=${encodeURIComponent(
        upiQrData
      )}`
    : "";

  const isThermal = printFormat === "thermal";
  const paperWidthClass =
    shopSettings.thermalPaperWidth === "58mm" ? "thermal-58mm" : "thermal-80mm";

  // Tax breakdown calculations (CGST + SGST vs IGST)
  const totalTax = Number(invoice.taxAmount || 0);
  const halfTax = (totalTax / 2).toFixed(2);
  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discount || 0);
  const grandTotal = Number(invoice.totalAmount || 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-obsidian-950/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
      {/* Modal Container */}
      <div
        className={`bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl w-full shadow-2xl overflow-hidden my-auto transition-all ${
          isThermal ? "max-w-md" : "max-w-3xl"
        }`}
      >
        {/* Header Actions & Format Switcher */}
        <div className="flex flex-wrap items-center justify-between px-5 py-3 border-b border-slate-100 dark:border-white/5 bg-slate-50/80 dark:bg-white/[0.02] gap-2">
          {/* Format Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 dark:bg-white/10 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPrintFormat("thermal")}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                isThermal
                  ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Receipt size={14} />
              <span>Thermal Slip ({shopSettings.thermalPaperWidth || "80mm"})</span>
            </button>

            <button
              type="button"
              onClick={() => setPrintFormat("a4")}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition ${
                !isThermal
                  ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileText size={14} />
              <span>A4 Tax Invoice</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="p-4 sm:p-6 max-h-[72vh] overflow-y-auto bg-slate-100/70 dark:bg-black/50 flex justify-center">
          {/* ========================================================================= */}
          {/* 1. THERMAL POS SLIP (80mm / 58mm) */}
          {/* ========================================================================= */}
          {isThermal ? (
            <div
              ref={receiptRef}
              id="printable-receipt"
              className={`print-receipt ${paperWidthClass} w-full max-w-[320px] bg-white text-slate-900 p-4 rounded-xl shadow-sm font-mono text-[11px] leading-tight border border-slate-200`}
              style={{ fontFamily: "'Courier New', Courier, monospace" }}
            >
              {/* Store Header */}
              <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
                <h2 className="text-base font-bold uppercase tracking-tight text-slate-950 font-sans">
                  {shopSettings.storeName}
                </h2>
                {shopSettings.tagline && (
                  <p className="text-[10px] text-slate-600 font-sans italic mb-1">
                    {shopSettings.tagline}
                  </p>
                )}
                <p className="text-[10px] text-slate-600">
                  {shopSettings.address}
                </p>
                <p className="text-[10px] text-slate-700 font-semibold mt-0.5">
                  Phone: {shopSettings.phone}
                </p>
                {shopSettings.gstin && (
                  <p className="text-[10px] font-bold text-slate-900">
                    GSTIN: {shopSettings.gstin}
                  </p>
                )}
                {shopSettings.fssaiNumber && (
                  <p className="text-[9px] text-slate-600 font-mono">
                    FSSAI: {shopSettings.fssaiNumber}
                  </p>
                )}
              </div>

              {/* Bill Meta */}
              <div className="border-b border-dashed border-slate-400 pb-2 mb-2 text-[10px] space-y-0.5">
                <div className="flex justify-between">
                  <span>
                    Invoice: <strong>{invoice.invoiceNumber}</strong>
                  </span>
                  <span>{invoice.createdAt || "Today"}</span>
                </div>
                <div className="flex justify-between">
                  <span>Billed By: {invoice.billedBy || "Counter POS"}</span>
                  <span>
                    Mode:{" "}
                    <strong className="uppercase">
                      {invoice.paymentMethod || "CASH"}
                    </strong>
                  </span>
                </div>
                {invoice.customer?.name && (
                  <div className="flex justify-between text-slate-700 pt-0.5 border-t border-dotted border-slate-300">
                    <span>Customer: {invoice.customer.name}</span>
                    <span>{invoice.customer.phone || ""}</span>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div className="border-b border-dashed border-slate-400 pb-2 mb-2">
                <div className="flex justify-between font-bold border-b border-slate-300 pb-1 mb-1 text-[10px]">
                  <span className="w-1/2">ITEM</span>
                  <span className="w-1/6 text-center">QTY</span>
                  <span className="w-1/6 text-right">RATE</span>
                  <span className="w-1/6 text-right">TOTAL</span>
                </div>
                <div className="space-y-1">
                  {invoice.items?.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-[10px] leading-tight"
                    >
                      <span className="w-1/2 truncate pr-1 font-sans">
                        {item.name}
                      </span>
                      <span className="w-1/6 text-center">{item.quantity}</span>
                      <span className="w-1/6 text-right">₹{item.unitPrice}</span>
                      <span className="w-1/6 text-right font-semibold">
                        ₹
                        {Number(
                          item.total || item.quantity * item.unitPrice
                        ).toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Calculations Breakdown */}
              <div className="border-b border-dashed border-slate-400 pb-2 mb-2 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal ({invoice.items?.length || 0} items):</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>

                {totalTax > 0 && (
                  <>
                    <div className="flex justify-between text-slate-600 text-[10px]">
                      <span>CGST (Central Tax):</span>
                      <span>₹{halfTax}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 text-[10px]">
                      <span>SGST (State Tax):</span>
                      <span>₹{halfTax}</span>
                    </div>
                  </>
                )}

                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount:</span>
                    <span>-₹{discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-400">
                  <span className="font-sans">GRAND TOTAL:</span>
                  <span className="font-sans">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Dynamic UPI QR Code */}
              {shopSettings.thermalShowQr !== false && upiQrUrl && (
                <div className="text-center py-2 border-b border-dashed border-slate-400">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Scan UPI QR to Pay / Verify
                  </p>
                  <img
                    src={upiQrUrl}
                    alt="UPI QR Code"
                    className="w-24 h-24 mx-auto rounded border border-slate-300 p-0.5 bg-white"
                  />
                  <p className="text-[9px] text-slate-500 mt-1">
                    UPI ID: {shopSettings.upiId}
                  </p>
                </div>
              )}

              {/* Thermal Terms & Return Policy */}
              {(shopSettings.thermalTerms || shopSettings.termsAndConditions) && (
                <div className="border-t border-dashed border-slate-400 pt-2 pb-1 text-[9px] text-left text-slate-600 font-sans">
                  <p className="font-bold uppercase text-[9px] text-slate-900 tracking-wider mb-0.5">
                    Terms & Return Policy:
                  </p>
                  <p className="whitespace-pre-line leading-tight">
                    {shopSettings.thermalTerms || shopSettings.termsAndConditions}
                  </p>
                </div>
              )}

              {/* Thermal Footer Greeting */}
              <div className="text-center pt-2 border-t border-dashed border-slate-300 space-y-1">
                <p className="text-[10px] text-slate-800 font-bold font-sans">
                  {shopSettings.thermalFooterNote ||
                    shopSettings.footerNote ||
                    "Thank you! Please visit again. 🙏"}
                </p>
                <p className="text-[8px] font-mono tracking-widest text-slate-400 uppercase pt-1">
                  * POWERED BY BILLSAATHI POS *
                </p>
              </div>
            </div>
          ) : (
            /* ========================================================================= */
            /* 2. FULL A4 TAX INVOICE FORMAT */
            /* ========================================================================= */
            <div
              ref={receiptRef}
              id="printable-receipt"
              className="print-receipt a4-invoice w-full max-w-[700px] bg-white text-slate-900 p-8 rounded-2xl shadow-md font-sans text-xs border border-slate-200 space-y-6"
            >
              {/* A4 Top Banner / Title */}
              <div className="flex items-center justify-between pb-4 border-b-2 border-emerald-600">
                <div>
                  <h1 className="text-2xl font-bold uppercase tracking-tight text-slate-900">
                    TAX INVOICE
                  </h1>
                  <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                    Original for Recipient
                  </span>
                </div>

                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono font-bold text-xs">
                    INVOICE NO: {invoice.invoiceNumber}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Date: <strong>{invoice.createdAt || "Today"}</strong>
                  </p>
                </div>
              </div>

              {/* Seller & Buyer 2-Column Info Grid */}
              <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                {/* Sold By (Shop Details) */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    Sold By (Billed From)
                  </span>
                  <h2 className="text-base font-bold text-slate-950">
                    {shopSettings.storeName}
                  </h2>
                  <p className="text-slate-600 text-[11px] leading-tight">
                    {shopSettings.address}
                  </p>
                  <p className="text-[11px] text-slate-700">
                    Phone: <strong>{shopSettings.phone}</strong> | Email:{" "}
                    {shopSettings.email || "N/A"}
                  </p>
                  {shopSettings.gstin && (
                    <p className="text-[11px] font-bold text-slate-900">
                      GSTIN:{" "}
                      <span className="font-mono text-emerald-700">
                        {shopSettings.gstin}
                      </span>{" "}
                      (State Code: {shopSettings.stateCode || "09"})
                    </p>
                  )}
                  {shopSettings.pan && (
                    <p className="text-[11px] text-slate-600">
                      PAN: <span className="font-mono">{shopSettings.pan}</span>
                    </p>
                  )}
                </div>

                {/* Billed To (Customer Details) */}
                <div className="space-y-1 border-l border-slate-200 pl-6">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Billed To (Customer)
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    {invoice.customer?.name || "Cash Customer / Walk-in"}
                  </h3>
                  <p className="text-slate-600 text-[11px]">
                    Phone: {invoice.customer?.phone || "N/A"}
                  </p>
                  <p className="text-slate-600 text-[11px]">
                    State of Supply:{" "}
                    {shopSettings.state || "Uttar Pradesh"} (
                    {shopSettings.stateCode || "09"})
                  </p>
                  <p className="text-slate-600 text-[11px]">
                    Payment Mode:{" "}
                    <strong className="uppercase text-emerald-700">
                      {invoice.paymentMethod || "CASH"}
                    </strong>
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Reverse Charge (RCM): <strong>No</strong>
                  </p>
                </div>
              </div>

              {/* Items Table */}
              <div>
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px] uppercase tracking-wider">
                      <th className="p-2.5 rounded-l-lg text-center w-12">#</th>
                      <th className="p-2.5">Item Description</th>
                      <th className="p-2.5 text-center">HSN</th>
                      <th className="p-2.5 text-center">Qty</th>
                      <th className="p-2.5 text-right">Unit Rate</th>
                      <th className="p-2.5 text-right">Taxable</th>
                      <th className="p-2.5 text-right">GST %</th>
                      <th className="p-2.5 rounded-r-lg text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-[11px]">
                    {invoice.items?.map((item, idx) => {
                      const itemTotal = Number(
                        item.total || item.quantity * item.unitPrice
                      );
                      const rate = Number(item.gstRate ?? 18);
                      const taxable =
                        rate > 0 ? (itemTotal / (1 + rate / 100)) : itemTotal;

                      return (
                        <tr key={idx} className="hover:bg-slate-50/80">
                          <td className="p-2.5 text-center text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 font-semibold text-slate-900">
                            {item.name}
                          </td>
                          <td className="p-2.5 text-center font-mono text-slate-500">
                            {item.hsn || "1901"}
                          </td>
                          <td className="p-2.5 text-center font-bold">
                            {item.quantity}
                          </td>
                          <td className="p-2.5 text-right">₹{item.unitPrice}</td>
                          <td className="p-2.5 text-right">
                            ₹{taxable.toFixed(2)}
                          </td>
                          <td className="p-2.5 text-right text-emerald-700 font-semibold">
                            {rate}%
                          </td>
                          <td className="p-2.5 text-right font-bold text-slate-950">
                            ₹{itemTotal.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Tax & Grand Total Breakdown Grid */}
              <div className="grid grid-cols-2 gap-6 pt-2">
                {/* Bank Details & QR for A4 */}
                <div className="space-y-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 text-[11px]">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Building2 size={15} className="text-emerald-600" />
                    <span>Bank & Electronic Payment Details</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-slate-700">
                    <div>
                      <span className="text-[10px] text-slate-400 block">
                        Bank Name
                      </span>
                      <strong>
                        {shopSettings.bankName || "State Bank of India"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">
                        Account Holder
                      </span>
                      <strong>
                        {shopSettings.bankAccountHolder ||
                          shopSettings.storeName}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">
                        Account Number
                      </span>
                      <strong className="font-mono">
                        {shopSettings.bankAccountNumber || "XXXXXXXXXXXX"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">
                        IFSC Code
                      </span>
                      <strong className="font-mono text-emerald-700">
                        {shopSettings.bankIfsc || "SBIN0001234"}
                      </strong>
                    </div>
                  </div>

                  {upiQrUrl && (
                    <div className="flex items-center gap-3 pt-2 border-t border-slate-200">
                      <img
                        src={upiQrUrl}
                        alt="UPI QR"
                        className="w-16 h-16 rounded border bg-white p-0.5"
                      />
                      <div className="text-[10px] text-slate-600">
                        <span className="font-bold block text-slate-900">
                          Scan to Pay via UPI
                        </span>
                        <span className="font-mono text-emerald-700">
                          {shopSettings.upiId || "store@upi"}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Calculation Box */}
                <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
                  <div className="flex justify-between">
                    <span>Taxable Subtotal:</span>
                    <span>₹{subtotal.toFixed(2)}</span>
                  </div>

                  {totalTax > 0 && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>CGST (Central Tax 9%):</span>
                        <span>₹{halfTax}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>SGST (State Tax 9%):</span>
                        <span>₹{halfTax}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-slate-800">
                        <span>Total Tax Amount (GST):</span>
                        <span>₹{totalTax.toFixed(2)}</span>
                      </div>
                    </>
                  )}

                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount:</span>
                      <span>-₹{discount.toFixed(2)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-base font-bold pt-2 border-t-2 border-slate-900 text-slate-950">
                    <span>GRAND TOTAL:</span>
                    <span className="text-emerald-700">
                      ₹{grandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Terms & Conditions, Declaration & Signatory */}
              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-200 text-[10px]">
                <div className="space-y-2 text-slate-600">
                  {/* Statutory GST Declaration */}
                  {shopSettings.declaration && (
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                      <span className="font-bold text-slate-900 uppercase block text-[9px] mb-0.5">
                        Declaration:
                      </span>
                      <p className="text-[9px] leading-tight text-slate-600">
                        {shopSettings.declaration}
                      </p>
                    </div>
                  )}

                  <div>
                    <span className="font-bold uppercase text-slate-900 block mb-0.5">
                      Terms & Conditions:
                    </span>
                    <p className="whitespace-pre-line leading-relaxed font-mono text-[9px] text-slate-700">
                      {shopSettings.a4Terms ||
                        shopSettings.termsAndConditions ||
                        "1. Subject to local jurisdiction.\n2. Goods once sold will not be returned after 7 days.\n3. Goods received in good condition."}
                    </p>
                  </div>
                </div>

                <div className="text-right flex flex-col justify-between items-end h-28">
                  <span className="font-bold text-slate-900 text-[11px]">
                    For {shopSettings.storeName}
                  </span>
                  <div className="border-t border-slate-400 w-44 text-center pt-1 text-slate-500 font-semibold text-[10px]">
                    Authorized Signatory / Seal
                  </div>
                </div>
              </div>

              {/* Full-width Customer Care / Footer Note */}
              {(shopSettings.a4FooterNote || shopSettings.footerNote) && (
                <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-600 font-medium">
                  {shopSettings.a4FooterNote || shopSettings.footerNote}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50/90 dark:bg-obsidian-950 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition"
          >
            <Share2 size={15} />
            <span>Send on WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-500/30 transition"
          >
            <Printer size={15} />
            <span>
              {isThermal
                ? `Print Thermal Slip (${shopSettings.thermalPaperWidth || "80mm"})`
                : "Print A4 Tax Invoice"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BillReceiptModal;
