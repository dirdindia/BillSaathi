import React, { useState, useRef } from "react";
import {
  X,
  FileSpreadsheet,
  Upload,
  Download,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Plus,
  ArrowLeft,
  RefreshCw,
  FileText,
  Boxes,
} from "lucide-react";
import api from "../api";
import { useAlert } from "../context/AlertContext";
import { useAuth } from "../context/AuthContext";

const CATEGORY_OPTIONS = [
  "Hardware & Fasteners",
  "Building Materials & Cement",
  "Pipes & Plumbing Fittings",
  "Sanitaryware & Bath Fittings",
  "Paints, Primer & Chemicals",
  "Electricals, Wires & Switches",
  "Tools & Power Equipment",
  "Plywood, Timber & Laminates",
  "Tiles, Granite & Marble",
  "Steel, TMT & Metal",
  "Grocery & Staples",
  "Snacks & Biscuits",
  "Edible Oils & Ghee",
  "Dairy & Frozen",
  "Beverages",
  "Personal Care",
  "Household Care",
  "Smartphones & Mobile Devices",
  "Mobile Accessories & Chargers",
  "Computers & IT",
  "Men's Clothing & Garments",
  "Women's Wear & Ethnic",
  "Footwear & Shoes",
  "Tablets, Capsules & Syrups",
  "General",
  "Other",
];

const UNIT_OPTIONS = [
  "Piece",
  "Quintal",
  "Metric Ton",
  "Bag",
  "Bundle",
  "Coil",
  "Roll",
  "Length",
  "Sheet",
  "Square Feet",
  "Cubic Feet",
  "Brass",
  "Kg",
  "Gram",
  "Litre",
  "ML",
  "Meter",
  "Feet",
  "Packet",
  "Pouch",
  "Box",
  "Carton",
  "Bottle",
  "Can",
  "Strip",
  "Set",
  "Pair",
  "Dozen",
];

const GST_OPTIONS = [0, 5, 12, 18, 28];

export const ExcelInventoryModal = ({ isOpen, onClose, onImportSuccess }) => {
  const { alert } = useAlert();
  const { shopSettings } = useAuth();

  // Modal Step: 'upload' | 'review'
  const [step, setStep] = useState("upload");

  // Upload States
  const [selectedFile, setSelectedFile] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);

  // Extracted Data States
  const [products, setProducts] = useState([]);
  const [fileName, setFileName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  // Handle file select (.xlsx, .xls, .csv)
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".xls") && !lower.endsWith(".csv")) {
      alert.error("Please upload an Excel spreadsheet (.xlsx, .xls) or a CSV file.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      alert.error("File is too large. Maximum allowed size is 20MB.");
      return;
    }

    setSelectedFile(file);
  };

  // Download Sample Excel Template
  const handleDownloadTemplate = async () => {
    try {
      setIsDownloadingTemplate(true);
      const response = await api.get("/inventory/sample-template", {
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "BillSaathi_Inventory_Template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      alert.success("Sample Excel template downloaded!");
    } catch (err) {
      console.error("Template download error:", err);
      alert.error("Could not download sample template.");
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  // Reset Modal
  const handleReset = () => {
    setStep("upload");
    setSelectedFile(null);
    setProducts([]);
    setFileName("");
    setIsParsing(false);
    setIsSaving(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Close Modal Cleanly
  const handleClose = () => {
    handleReset();
    onClose();
  };

  // Trigger Excel Parse API
  const handleParseExcel = async () => {
    if (!selectedFile) {
      alert.error("Please select an Excel file first.");
      return;
    }

    try {
      setIsParsing(true);
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await api.post("/inventory/upload-excel", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data?.success) {
        const parsedItems = res.data.products || [];
        if (parsedItems.length === 0) {
          alert.warning("No valid product rows found in this sheet. Please verify columns.");
        } else {
          setProducts(parsedItems);
          setFileName(res.data.fileName || selectedFile.name);
          setStep("review");
          alert.success(`Successfully read ${parsedItems.length} products from ${selectedFile.name}!`);
        }
      }
    } catch (err) {
      console.error("Excel parse error:", err);
      alert.error(err.response?.data?.message || err.message || "Failed to parse Excel file.");
    } finally {
      setIsParsing(false);
    }
  };

  // Update specific field of a product row
  const handleProductChange = (index, field, value) => {
    setProducts((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };

      if (field === "costPrice") {
        const cp = Number(value) || 0;
        if (item.price < cp) {
          item.price = Math.round(cp * 1.15 * 100) / 100;
        }
        if (item.mrp < item.price) {
          item.mrp = item.price;
        }
      }

      updated[index] = item;
      return updated;
    });
  };

  // Remove row
  const handleRemoveRow = (index) => {
    setProducts((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Add empty row
  const handleAddRow = () => {
    const newRow = {
      id: `manual-${Date.now()}`,
      name: "",
      category: "General",
      barcode: "",
      hsn: "",
      costPrice: 0,
      price: 0,
      mrp: 0,
      gstRate: shopSettings?.defaultGstRate ?? 18,
      stock: 10,
      unit: "Piece",
      minStockAlert: 5,
    };
    setProducts((prev) => [...prev, newRow]);
  };

  // Save all confirmed products to Database via Bulk API
  const handleConfirmAndSave = async () => {
    const validProducts = products.filter(
      (p) => p.name && p.name.trim().length > 1
    );

    if (validProducts.length === 0) {
      alert.error("Please ensure at least 1 product has a valid name.");
      return;
    }

    try {
      setIsSaving(true);
      const res = await api.post("/inventory/bulk", {
        products: validProducts,
      });

      if (res.data?.success) {
        alert.success(
          res.data.message || `Successfully imported ${validProducts.length} products into inventory!`
        );
        if (onImportSuccess) onImportSuccess();
        handleClose();
      }
    } catch (err) {
      console.error("Bulk save error:", err);
      alert.error(
        err.response?.data?.message || err.message || "Failed to save products to inventory."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet size={20} />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Bulk Upload Inventory via Excel</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  .XLSX / .CSV
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {step === "upload"
                  ? "Upload your product spreadsheet or download our pre-formatted template."
                  : "Review, edit, and confirm imported products before adding to inventory."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === "upload" ? (
            /* STEP 1: UPLOAD & TEMPLATE DOWNLOAD */
            <div className="space-y-6 max-w-2xl mx-auto">
              {/* Template Download Banner */}
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <FileSpreadsheet size={22} />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">
                      Download Sample Excel Template
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Pre-formatted sheet with column headers (Product Name, Category, HSN, Cost Price, MRP, Stock, Unit).
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  disabled={isDownloadingTemplate}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 text-xs font-semibold flex items-center gap-1.5 transition shadow-sm shadow-emerald-500/20 self-start sm:self-auto flex-shrink-0"
                >
                  <Download size={14} />
                  <span>{isDownloadingTemplate ? "Downloading..." : "Download .XLSX"}</span>
                </button>
              </div>

              {/* Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                  selectedFile
                    ? "border-emerald-500 bg-emerald-500/[0.02]"
                    : "border-slate-300 dark:border-white/10 hover:border-emerald-500 hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="space-y-3 py-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <FileSpreadsheet size={32} />
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={16} />
                      <span className="truncate max-w-sm">{selectedFile.name}</span>
                      <span className="text-slate-400 font-normal">
                        ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-400">
                      Click to choose a different spreadsheet
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 py-6">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <Upload size={28} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-white">
                        Click or drag & drop Excel file here
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Supports <strong>.xlsx, .xls, .csv</strong> files (Up to 20MB)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Expected Column Format Info */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] space-y-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                  Supported Column Headers:
                </span>
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  {[
                    "Product Name *",
                    "Category",
                    "Barcode",
                    "HSN",
                    "Cost Price",
                    "Selling Price *",
                    "MRP",
                    "GST %",
                    "Stock",
                    "Unit",
                    "Min Stock Alert",
                  ].map((col) => (
                    <span
                      key={col}
                      className="px-2 py-0.5 rounded bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 font-mono text-slate-700 dark:text-slate-300"
                    >
                      {col}
                    </span>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400">
                  Headers are case-insensitive and automatically mapped. Missing barcodes will be auto-generated.
                </p>
              </div>
            </div>
          ) : (
            /* STEP 2: REVIEW & EDIT PRODUCTS GRID */
            <div className="space-y-4">
              {/* Top Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <FileSpreadsheet size={22} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {products.length} Products Read from {fileName}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        Excel Parsed
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Verify items below. You can tweak names, prices, GST rates, or add/delete rows before saving.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-emerald-500 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-emerald-500 flex items-center gap-1.5 transition"
                  >
                    <Plus size={14} />
                    <span>Add Row</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("upload")}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition"
                  >
                    <ArrowLeft size={14} />
                    <span>Choose Another File</span>
                  </button>
                </div>
              </div>

              {/* Editable Products Grid */}
              <div className="border border-slate-200 dark:border-white/10 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[850px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400 font-semibold">
                      <th className="py-2.5 px-3 w-8 text-center">#</th>
                      <th className="py-2.5 px-3 min-w-[200px]">Product Name *</th>
                      <th className="py-2.5 px-3 w-36">Category</th>
                      <th className="py-2.5 px-3 w-24 text-right">Cost (₹)</th>
                      <th className="py-2.5 px-3 w-24 text-right">Sell Price (₹) *</th>
                      <th className="py-2.5 px-3 w-20 text-center">GST %</th>
                      <th className="py-2.5 px-3 w-20 text-center">Qty / Stock</th>
                      <th className="py-2.5 px-3 w-24">Unit</th>
                      <th className="py-2.5 px-3 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {products.map((p, idx) => (
                      <tr
                        key={p.id || idx}
                        className="hover:bg-slate-50/50 dark:hover:bg-white/[0.01] transition"
                      >
                        {/* Serial */}
                        <td className="py-2 px-3 text-center text-slate-400 font-mono text-[11px]">
                          {idx + 1}
                        </td>

                        {/* Product Name */}
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => handleProductChange(idx, "name", e.target.value)}
                            placeholder="Product Title"
                            className="w-full text-xs font-semibold px-2 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-slate-900 dark:text-white focus:outline-none"
                          />
                        </td>

                        {/* Category */}
                        <td className="py-2 px-3">
                          <select
                            value={p.category || "General"}
                            onChange={(e) => handleProductChange(idx, "category", e.target.value)}
                            className="w-full text-xs px-2 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none"
                          >
                            {CATEGORY_OPTIONS.map((c) => (
                              <option key={c} value={c} className="bg-white dark:bg-obsidian-900">
                                {c}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Cost Price */}
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={p.costPrice ?? 0}
                            onChange={(e) => handleProductChange(idx, "costPrice", e.target.value)}
                            className="w-20 text-right text-xs px-2 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-slate-600 dark:text-slate-400 font-mono focus:outline-none"
                          />
                        </td>

                        {/* Selling Price */}
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={p.price ?? 0}
                            onChange={(e) => handleProductChange(idx, "price", e.target.value)}
                            className="w-20 text-right text-xs font-bold px-2 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-emerald-600 dark:text-emerald-400 font-mono focus:outline-none"
                          />
                        </td>

                        {/* GST Slab */}
                        <td className="py-2 px-3 text-center">
                          <select
                            value={p.gstRate ?? 0}
                            onChange={(e) => handleProductChange(idx, "gstRate", Number(e.target.value))}
                            className="text-xs px-1.5 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-slate-800 dark:text-slate-200 font-mono focus:outline-none text-center"
                          >
                            {GST_OPTIONS.map((g) => (
                              <option key={g} value={g} className="bg-white dark:bg-obsidian-900">
                                {g}%
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Stock Quantity */}
                        <td className="py-2 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            value={p.stock ?? 1}
                            onChange={(e) => handleProductChange(idx, "stock", e.target.value)}
                            className="w-16 text-center text-xs font-bold px-1.5 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-slate-900 dark:text-white font-mono focus:outline-none"
                          />
                        </td>

                        {/* Unit */}
                        <td className="py-2 px-3">
                          <select
                            value={p.unit || "Piece"}
                            onChange={(e) => handleProductChange(idx, "unit", e.target.value)}
                            className="w-full text-xs px-2 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:border-emerald-500 bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none"
                          >
                            {UNIT_OPTIONS.map((u) => (
                              <option key={u} value={u} className="bg-white dark:bg-obsidian-900">
                                {u}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Delete Row Button */}
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
                            title="Remove this item"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            {step === "upload" ? (
              <button
                type="button"
                onClick={handleParseExcel}
                disabled={!selectedFile || isParsing}
                className="btn-primary px-5 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isParsing ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Reading Spreadsheet...</span>
                  </>
                ) : (
                  <>
                    <FileSpreadsheet size={16} />
                    <span>Read & Review Products</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmAndSave}
                disabled={isSaving || products.length === 0}
                className="btn-primary px-6 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Saving to Inventory...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Import {products.length} Products to Inventory</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default ExcelInventoryModal;

