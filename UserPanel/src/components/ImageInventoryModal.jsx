import React, { useState, useRef } from "react";
import {
  X,
  Camera,
  Upload,
  Sparkles,
  FileText,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Plus,
  ArrowLeft,
  Key,
  Cpu,
  Eye,
  RefreshCw,
  ExternalLink,
  CloudUpload,
  FileType,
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

export const ImageInventoryModal = ({ isOpen, onClose, onImportSuccess }) => {
  const { alert } = useAlert();
  const { shopSettings } = useAuth();

  // Modal Step: 'upload' | 'review'
  const [step, setStep] = useState("upload");

  // Upload States
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isPdf, setIsPdf] = useState(false);
  const [engine, setEngine] = useState("auto"); // "auto" | "gemini" | "tesseract"
  const [apiKey, setApiKey] = useState("");
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Extracted Data States
  const [extractedProducts, setExtractedProducts] = useState([]);
  const [extractionMeta, setExtractionMeta] = useState({
    engine: "",
    model: "",
    fileUrl: "",
    fileName: "",
    message: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showFullImageModal, setShowFullImageModal] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  // Handle file select (Image or PDF)
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isDocPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (!isImage && !isDocPdf) {
      alert.error("Please upload an Invoice Image (JPG, PNG, WEBP) or a PDF document.");
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      alert.error("File is too large. Maximum allowed size is 25MB.");
      return;
    }

    setSelectedFile(file);
    setIsPdf(isDocPdf);

    if (isImage) {
      const reader = new FileReader();
      reader.onload = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      // PDF document preview indicator
      setImagePreview("pdf");
    }
  };

  // Reset Modal
  const handleReset = () => {
    setStep("upload");
    setSelectedFile(null);
    setImagePreview("");
    setIsPdf(false);
    setExtractedProducts([]);
    setExtractionMeta({ engine: "", model: "", fileUrl: "", fileName: "", message: "" });
    setIsProcessing(false);
    setIsSaving(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Close Modal Cleanly
  const handleClose = () => {
    handleReset();
    onClose();
  };

  // Trigger Upload to Cloudinary & AI/OCR Extraction
  const handleExtract = async () => {
    if (!selectedFile) {
      alert.error("Please select or capture a bill/invoice file first.");
      return;
    }

    try {
      setIsProcessing(true);

      const formData = new FormData();
      formData.append("invoice", selectedFile);
      formData.append("engine", engine);
      if (apiKey.trim()) {
        formData.append("apiKey", apiKey.trim());
      }

      const res = await api.post("/inventory/upload-invoice", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data?.success) {
        const items = res.data.products || [];
        if (items.length === 0) {
          alert.warning(
            "No clear product lines could be extracted from this invoice. You can try adjusting lighting, choosing Gemini Vision, or entering products manually."
          );
        } else {
          setExtractedProducts(items);
          setExtractionMeta({
            engine: res.data.engine,
            model: res.data.model || "",
            fileUrl: res.data.fileUrl || "",
            fileName: res.data.fileName || selectedFile.name,
            message: res.data.message || "",
          });
          setStep("review");
          alert.success(
            res.data.fileUrl
              ? `Invoice uploaded to Cloudinary & found ${items.length} product(s)!`
              : `Found ${items.length} product(s)! Please review before saving.`
          );
        }
      }
    } catch (err) {
      console.error("Extraction error:", err);
      alert.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to process invoice. Make sure image/PDF is clear or configure Gemini API key."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Update specific field of a product row
  const handleProductChange = (index, field, value) => {
    setExtractedProducts((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };

      // Auto update selling price if cost price changes and selling price is lower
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
    setExtractedProducts((prev) => prev.filter((_, idx) => idx !== index));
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
      stock: 1,
      unit: "Piece",
      invoiceUrl: extractionMeta.fileUrl || "",
    };
    setExtractedProducts((prev) => [...prev, newRow]);
  };

  // Save all confirmed products to Database via Bulk API
  const handleConfirmAndSave = async () => {
    const validProducts = extractedProducts.filter(
      (p) => p.name && p.name.trim().length > 1
    );

    if (validProducts.length === 0) {
      alert.error("Please make sure at least 1 product has a valid name.");
      return;
    }

    try {
      setIsSaving(true);
      const res = await api.post("/inventory/bulk", {
        products: validProducts,
      });

      if (res.data?.success) {
        alert.success(
          res.data.message || `Successfully imported ${validProducts.length} products to inventory!`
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
              <Camera size={20} />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Upload Invoice (Image / PDF) to Inventory</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Cloudinary + AI
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {step === "upload"
                  ? "Upload distributor invoice (PDF or Photo). Saves to Cloudinary & auto-populates products."
                  : "Review, edit, and confirm extracted items before saving to inventory."}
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
            /* STEP 1: UPLOAD & ENGINE CONFIG */
            <div className="space-y-6 max-w-2xl mx-auto">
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
                  accept="image/*,application/pdf"
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="space-y-3">
                    {isPdf ? (
                      /* PDF Card Preview */
                      <div className="py-6 px-4 bg-rose-500/5 border border-rose-500/20 rounded-xl inline-block max-w-xs mx-auto">
                        <FileType size={48} className="mx-auto text-rose-500 mb-2" />
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {selectedFile.name}
                        </p>
                        <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold uppercase">
                          PDF Invoice Document ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                        </span>
                      </div>
                    ) : (
                      /* Image Preview */
                      <img
                        src={imagePreview}
                        alt="Bill preview"
                        className="max-h-60 mx-auto rounded-xl object-contain shadow-md border border-slate-200 dark:border-white/10"
                      />
                    )}

                    <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={16} />
                      <span className="truncate max-w-sm">{selectedFile.name}</span>
                      <span className="text-slate-400 font-normal">
                        ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Click to choose a different photo or PDF
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 py-6">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                      <CloudUpload size={28} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-white">
                        Click or drag & drop invoice here
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Supports <strong>Images</strong> (JPG, PNG, WEBP) & <strong>PDF Invoices</strong> (Up to 25MB)
                      </p>
                    </div>
                    <div className="pt-2 flex items-center justify-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400">
                        ☁️ Uploads to Cloudinary
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                        ⚡ AI Auto-Extracts Items
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Gemini AI Vision Badge */}
              <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Sparkles size={18} />
                  </span>
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">
                      Powered by Google Gemini AI Vision (2.5 Flash)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      High-accuracy extraction for Indian retail bills & PDF distributor invoices.
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Active
                </span>
              </div>

              {/* Optional Custom API Key accordion */}
              <div className="border border-slate-200 dark:border-white/10 rounded-xl p-3 bg-slate-50/50 dark:bg-white/[0.01]">
                <button
                  type="button"
                  onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition"
                >
                  <div className="flex items-center gap-2">
                    <Key size={14} className="text-amber-500" />
                    <span>Have a personal Google Gemini API Key? (Optional)</span>
                  </div>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    {showApiKeyInput ? "Hide" : "Show / Enter Key"}
                  </span>
                </button>

                {showApiKeyInput && (
                  <div className="mt-3 space-y-2 pt-2 border-t border-slate-200 dark:border-white/5 animate-fade-in">
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Paste your Gemini API key (AIzaSy...)"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-950 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-mono"
                    />
                    <p className="text-[10px] text-slate-400">
                      Free keys can be created at{" "}
                      <a
                        href="https://aistudio.google.com/app/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-500 underline"
                      >
                        aistudio.google.com
                      </a>
                      . If configured in Backend <code>.env</code>, you can leave this empty.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STEP 2: REVIEW & EDIT EXTRACTED PRODUCTS */
            <div className="space-y-4">
              {/* Top Banner & Cloudinary Link */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-3">
                  {!isPdf && imagePreview ? (
                    <div
                      onClick={() => setShowFullImageModal(true)}
                      className="relative group cursor-pointer w-12 h-12 rounded-lg overflow-hidden border border-slate-200 dark:border-white/10 flex-shrink-0"
                      title="Click to view full original bill photo"
                    >
                      <img
                        src={imagePreview}
                        alt="Bill"
                        className="w-full h-full object-cover group-hover:scale-110 transition"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                        <Eye size={14} className="text-white" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center flex-shrink-0">
                      <FileType size={24} />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {extractedProducts.length} Products Extracted
                      </span>

                      {/* Engine Badge */}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          extractionMeta.engine === "gemini"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            : extractionMeta.engine === "pdf-local"
                            ? "bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20"
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                        }`}
                      >
                        {extractionMeta.engine === "gemini"
                          ? `✨ Gemini Vision (${extractionMeta.model || "Flash"})`
                          : extractionMeta.engine === "pdf-local"
                          ? `📄 PDF Engine (Offline)`
                          : "🔍 Local OCR"}
                      </span>

                      {/* Cloudinary Link Badge */}
                      {extractionMeta.fileUrl && (
                        <a
                          href={extractionMeta.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 hover:bg-sky-500/20 transition"
                          title="View original uploaded file on Cloudinary"
                        >
                          <CloudUpload size={11} />
                          <span>Saved on Cloudinary</span>
                          <ExternalLink size={10} />
                        </a>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Check item names, rates, and quantities below. Any mistakes can be edited directly.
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
                    <span>Re-upload</span>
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
                    {extractedProducts.map((p, idx) => (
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
                onClick={handleExtract}
                disabled={!selectedFile || isProcessing}
                className="btn-primary px-5 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Uploading & Extracting Items...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Upload & Extract Products</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmAndSave}
                disabled={isSaving || extractedProducts.length === 0}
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
                    <span>Confirm & Import {extractedProducts.length} Items</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Image Zoom Modal */}
      {showFullImageModal && imagePreview && imagePreview !== "pdf" && (
        <div
          onClick={() => setShowFullImageModal(false)}
          className="fixed inset-0 z-60 bg-black/90 p-4 flex items-center justify-center cursor-pointer"
        >
          <img
            src={imagePreview}
            alt="Original Bill"
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
          />
          <button
            type="button"
            onClick={() => setShowFullImageModal(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/20 text-white hover:bg-white/30"
          >
            <X size={20} />
          </button>
        </div>
      )}
    </div>
  );
};
export default ImageInventoryModal;
