import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Package,
  Plus,
  Search,
  Barcode,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
  Check,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Boxes,
  IndianRupee,
  Sparkles,
  Filter,
  CheckCircle2,
  AlertCircle,
  Copy,
  Hash,
  Camera,
  FileSpreadsheet,
  Gift,
  Tag,
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import ImageInventoryModal from "../components/ImageInventoryModal";
import ExcelInventoryModal from "../components/ExcelInventoryModal";
import {
  getCategoryConfig,
  getItemAttributeTag,
  getStoreProfile,
  getCategoriesForStore,
  getUnitsForStore,
  STANDARD_CATEGORY_GROUPS,
  STANDARD_UNIT_GROUPS,
} from "../utils/categoryHelpers";

const ALL_STANDARD_CATEGORIES = STANDARD_CATEGORY_GROUPS.flatMap((g) => g.options).filter(
  (o) => o !== "Other"
);
const ALL_STANDARD_UNITS = STANDARD_UNIT_GROUPS.flatMap((g) => g.options.map((o) => o.value)).filter(
  (v) => v !== "Other"
);

export const Inventory = () => {
  const { alert } = useAlert();
  const { user, shopSettings, updateShopSettings } = useAuth();
  const storeProfile = useMemo(() => getStoreProfile(shopSettings), [shopSettings]);
  const storeCategoryGroups = useMemo(
    () => getCategoriesForStore(shopSettings?.category),
    [shopSettings?.category]
  );
  const storeUnitGroups = useMemo(
    () => getUnitsForStore(shopSettings?.category),
    [shopSettings?.category]
  );

  // Quick Custom Unit Creator State
  const [showQuickUnitModal, setShowQuickUnitModal] = useState(false);
  const [quickUnitName, setQuickUnitName] = useState("");

  const handleQuickAddUnit = async (unitName) => {
    const clean = String(unitName || quickUnitName).trim();
    if (!clean) return;
    const existing = shopSettings?.customUnits || [];
    if (existing.some((u) => u.toLowerCase() === clean.toLowerCase())) {
      setUnitSelect(clean);
      setFormData((prev) => ({ ...prev, unit: clean }));
      setShowQuickUnitModal(false);
      setQuickUnitName("");
      return;
    }
    const updatedUnits = [...existing, clean];
    try {
      await updateShopSettings({ customUnits: updatedUnits });
      setUnitSelect(clean);
      setFormData((prev) => ({ ...prev, unit: clean }));
      setShowQuickUnitModal(false);
      setQuickUnitName("");
      alert.success(`Custom unit "${clean}" added & selected!`);
    } catch (e) {
      alert.error("Failed to save custom unit");
    }
  };

  // Image / PDF Invoice Upload Modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  // Excel (.xlsx / .csv) Upload Modal
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);

  // Inventory list state
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Pagination state (Server-side, 10 items per page)
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("All"); // All, Low, OutOfStock, InStock
  const [categories, setCategories] = useState(["All"]);

  // Summary Metrics
  const [summary, setSummary] = useState({
    totalItems: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    totalStockValue: 0,
  });

  // Modal: Add or Edit Product
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedBarcode, setCopiedBarcode] = useState(null);

  // Category & Unit of Measurement Dropdowns & "Other" State
  const [categorySelect, setCategorySelect] = useState("Grocery & Staples");
  const [customCategory, setCustomCategory] = useState("");
  const [unitSelect, setUnitSelect] = useState("Piece");
  const [customUnit, setCustomUnit] = useState("");

  // Form State & Category Adaptation
  const catConfig = React.useMemo(
    () => getCategoryConfig(shopSettings?.category),
    [shopSettings?.category]
  );
  const [showAdvancedSpecs, setShowAdvancedSpecs] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    category: "Grocery & Staples",
    barcode: "",
    hsn: "",
    costPrice: "",
    price: "",
    mrp: "",
    gstRate: (shopSettings?.defaultGstRate ?? 18).toString(),
    stock: "50",
    minStockAlert: "10",
    unit: "Piece",
    brand: "",
    batchNumber: "",
    expiryDate: "",
    composition: "",
    imeiSerial: "",
    modelNumber: "",
    warrantyMonths: "",
    size: "",
    color: "",
    dimensions: "",
    hasSecondaryUnit: false,
    secondaryUnit: "Strip",
    unitsPerSecondary: "10",
    secondaryPrice: "",
    secondaryWholesalePrice: "",
    packSize: "1",
    wholesalePrice: "",
    minWholesaleQty: "1",
    wholesaleUnit: "Box",
    hasWholesalePricing: false,
    discountType: "none",
    discountValue: "",
    freeItemOffer: "",
  });

  // Debounced search timer
  const searchTimeoutRef = useRef(null);

  // Single Product Stock-In Modal State
  const [stockInModal, setStockInModal] = useState({
    isOpen: false,
    product: null,
    inwardQty: "",
    unitType: "unit", // "unit", "secondary", or "box"
    costPrice: "",
    price: "",
    secondaryPrice: "",
    wholesalePrice: "",
    batchNumber: "",
    expiryDate: "",
    submitting: false,
  });

  // Matched existing product in "+ Add Product" modal
  const [matchedExistingProduct, setMatchedExistingProduct] = useState(null);
  const barcodeCheckTimeoutRef = useRef(null);

  // Open Stock In Modal for a specific product
  const handleOpenStockIn = (prod) => {
    setStockInModal({
      isOpen: true,
      product: prod,
      inwardQty: "",
      unitType: prod.hasSecondaryUnit ? "secondary" : Number(prod.packSize) > 1 ? "box" : "unit",
      costPrice: prod.costPrice !== undefined ? prod.costPrice.toString() : "",
      price: prod.price !== undefined ? prod.price.toString() : "",
      secondaryPrice: prod.secondaryPrice !== undefined ? prod.secondaryPrice.toString() : "",
      wholesalePrice: prod.wholesalePrice !== undefined ? prod.wholesalePrice.toString() : "",
      batchNumber: prod.batchNumber || "",
      expiryDate: prod.expiryDate || "",
      submitting: false,
    });
  };

  // Submit Stock In
  const handleSaveStockIn = async (e) => {
    e.preventDefault();
    const { product, inwardQty, unitType, costPrice, price, secondaryPrice, wholesalePrice, batchNumber, expiryDate } = stockInModal;
    if (!product) return;

    const qtyNum = parseFloat(inwardQty);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      alert.warning("Please enter a valid inward quantity greater than 0");
      return;
    }

    const pSize = Number(product.packSize) || 1;
    const secSize = Number(product.unitsPerSecondary) || 1;
    let actualUnitsToAdd = qtyNum;
    if (unitType === "box") {
      actualUnitsToAdd = product.hasSecondaryUnit ? qtyNum * pSize * secSize : qtyNum * pSize;
    } else if (unitType === "secondary") {
      actualUnitsToAdd = qtyNum * secSize;
    }

    try {
      setStockInModal((prev) => ({ ...prev, submitting: true }));
      const payload = {
        delta: actualUnitsToAdd,
      };
      if (costPrice !== "" && Number(costPrice) >= 0) payload.costPrice = Number(costPrice);
      if (price !== "" && Number(price) >= 0) payload.price = Number(price);
      if (secondaryPrice !== "" && Number(secondaryPrice) >= 0) payload.secondaryPrice = Number(secondaryPrice);
      if (wholesalePrice !== "" && Number(wholesalePrice) >= 0) payload.wholesalePrice = Number(wholesalePrice);
      if (batchNumber && batchNumber.trim()) payload.batchNumber = batchNumber.trim();
      if (expiryDate && expiryDate.trim()) payload.expiryDate = expiryDate.trim();

      const res = await api.patch(`/inventory/${product._id || product.id}/stock`, payload);
      if (res.data?.success) {
        const newTotal = res.data.stock;
        alert.success(
          `🎉 Added ${actualUnitsToAdd} ${product.unit || "units"} to "${product.name}"! New Total Stock: ${newTotal} ${product.unit || ""}`
        );
        setStockInModal({
          isOpen: false,
          product: null,
          inwardQty: "",
          unitType: "unit",
          costPrice: "",
          price: "",
          secondaryPrice: "",
          wholesalePrice: "",
          batchNumber: "",
          expiryDate: "",
          submitting: false,
        });
        fetchProducts(currentPage, searchQuery, selectedCategory, stockFilter);
      }
    } catch (err) {
      console.error("Stock In error:", err);
      alert.error(err.response?.data?.message || "Failed to update stock");
    } finally {
      setStockInModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  // Check if Barcode or Name already exists when adding a product
  const checkBarcodeOrNameMatch = (val, field) => {
    if (!val || val.trim().length < 3) {
      setMatchedExistingProduct(null);
      return;
    }
    if (barcodeCheckTimeoutRef.current) clearTimeout(barcodeCheckTimeoutRef.current);
    barcodeCheckTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await api.get(`/inventory?page=1&limit=5&search=${encodeURIComponent(val.trim())}`);
        if (res.data?.products && res.data.products.length > 0) {
          const cleanVal = val.trim().toLowerCase();
          const match = res.data.products.find(
            (p) =>
              (p.barcode && p.barcode.toLowerCase() === cleanVal) ||
              p.name.toLowerCase() === cleanVal ||
              (field === "barcode" && p.barcode && p.barcode.toLowerCase() === cleanVal)
          );
          if (match && (!editingProduct || match._id !== editingProduct._id)) {
            setMatchedExistingProduct(match);
            return;
          }
        }
        setMatchedExistingProduct(null);
      } catch (e) {
        // silent
      }
    }, 300);
  };

  /**
   * Fetch Paginated Products from Backend API
   */
  const fetchProducts = useCallback(
    async (pageToLoad = currentPage, searchVal = searchQuery, catVal = selectedCategory, stockVal = stockFilter) => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          page: pageToLoad.toString(),
          limit: "10",
        });

        if (searchVal && searchVal.trim()) {
          params.append("search", searchVal.trim());
        }
        if (catVal && catVal !== "All") {
          params.append("category", catVal);
        }
        if (stockVal && stockVal !== "All") {
          params.append("stock", stockVal);
        }

        const res = await api.get(`/inventory?${params.toString()}`);
        if (res.data && res.data.success) {
          setProducts(res.data.products || []);
          if (res.data.pagination) {
            setPagination(res.data.pagination);
            setCurrentPage(res.data.pagination.page);
          }
          if (res.data.categories) {
            setCategories(res.data.categories);
          }
          if (res.data.summary) {
            setSummary(res.data.summary);
          }
        }
      } catch (err) {
        console.error("Fetch inventory error:", err);
        alert.error(err.response?.data?.message || err.message || "Could not load inventory");
      } finally {
        setLoading(false);
      }
    },
    [currentPage, searchQuery, selectedCategory, stockFilter, alert]
  );

  // Initial load
  useEffect(() => {
    fetchProducts(1, searchQuery, selectedCategory, stockFilter);
  }, []);

  // Handle Search Input with Debounce (350ms)
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      setCurrentPage(1);
      fetchProducts(1, val, selectedCategory, stockFilter);
    }, 350);
  };

  // Handle Category Filter Change
  const handleCategoryChange = (e) => {
    const val = e.target.value;
    setSelectedCategory(val);
    setCurrentPage(1);
    fetchProducts(1, searchQuery, val, stockFilter);
  };

  // Handle Stock Filter Change
  const handleStockFilterChange = (e) => {
    const val = e.target.value;
    setStockFilter(val);
    setCurrentPage(1);
    fetchProducts(1, searchQuery, selectedCategory, val);
  };

  // Page Navigation Handlers
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
      fetchProducts(newPage, searchQuery, selectedCategory, stockFilter);
    }
  };

  // Copy Barcode to Clipboard
  const handleCopyBarcode = (code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedBarcode(code);
    alert.success(`Barcode "${code}" copied to clipboard!`);
    setTimeout(() => setCopiedBarcode(null), 2000);
  };

  // Open modal for add
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setMatchedExistingProduct(null);

    const defaultCat = storeProfile.isPharmacy
      ? "Tablets, Capsules & Syrups"
      : storeProfile.isKirana
      ? "Grocery & Staples"
      : storeProfile.isApparel
      ? "Men's Apparel"
      : storeProfile.isElectronics
      ? "Mobiles & Tablets"
      : (catConfig.suggestedCategories?.[0] || "General");

    const defaultUnit = storeProfile.defaultUnit || catConfig.defaultUnits?.[0] || "Piece";
    const initialCat = selectedCategory !== "All" ? selectedCategory : defaultCat;

    if (ALL_STANDARD_CATEGORIES.includes(initialCat)) {
      setCategorySelect(initialCat);
      setCustomCategory("");
    } else {
      setCategorySelect("Other");
      setCustomCategory(initialCat);
    }

    if (ALL_STANDARD_UNITS.includes(defaultUnit) || (shopSettings?.customUnits || []).includes(defaultUnit)) {
      setUnitSelect(defaultUnit);
      setCustomUnit("");
    } else {
      setUnitSelect("Other");
      setCustomUnit(defaultUnit);
    }

    const defaultHsn =
      catConfig.type === "pharmacy"
        ? "3004"
        : catConfig.type === "electronics"
        ? "8517"
        : catConfig.type === "apparel"
        ? "6109"
        : "1101";

    setFormData({
      name: "",
      category: initialCat,
      barcode: "890" + Math.floor(1000000000 + Math.random() * 9000000000),
      hsn: defaultHsn,
      costPrice: "",
      price: "",
      mrp: "",
      gstRate: (shopSettings?.defaultGstRate ?? (catConfig.type === "pharmacy" ? 12 : 18)).toString(),
      stock: "50",
      minStockAlert: "10",
      unit: defaultUnit,
      brand: "",
      batchNumber: "",
      expiryDate: "",
      composition: "",
      imeiSerial: "",
      modelNumber: "",
      warrantyMonths: "",
      size: "",
      color: "",
      dimensions: "",
      hasSecondaryUnit: false,
      secondaryUnit: storeProfile.defaultSecondaryUnit || "Strip",
      unitsPerSecondary: "10",
      secondaryPrice: "",
      secondaryWholesalePrice: "",
      packSize: "1",
      wholesalePrice: "",
      minWholesaleQty: "1",
      wholesaleUnit: storeProfile.defaultPackagingUnit || "Box",
      hasWholesalePricing: false,
      discountType: "none",
      discountValue: "",
      freeItemOffer: "",
    });
    setShowAdvancedSpecs(false);
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);

    const prodCat = prod.category || "General";
    if (ALL_STANDARD_CATEGORIES.includes(prodCat)) {
      setCategorySelect(prodCat);
      setCustomCategory("");
    } else {
      setCategorySelect("Other");
      setCustomCategory(prodCat);
    }

    const prodUnit = prod.unit || "Piece";
    if (ALL_STANDARD_UNITS.includes(prodUnit) || (shopSettings?.customUnits || []).includes(prodUnit)) {
      setUnitSelect(prodUnit);
      setCustomUnit("");
    } else {
      setUnitSelect("Other");
      setCustomUnit(prodUnit);
    }

    setFormData({
      name: prod.name || "",
      category: prodCat,
      barcode: prod.barcode || "",
      hsn: prod.hsn || "",
      costPrice: prod.costPrice !== undefined ? prod.costPrice : "",
      price: prod.price !== undefined ? prod.price : "",
      mrp: prod.mrp !== undefined ? prod.mrp : "",
      gstRate: prod.gstRate !== undefined ? prod.gstRate.toString() : "0",
      stock: prod.stock !== undefined ? prod.stock : "0",
      minStockAlert: prod.minStockAlert !== undefined ? prod.minStockAlert : "10",
      unit: prodUnit,
      brand: prod.brand || "",
      batchNumber: prod.batchNumber || "",
      expiryDate: prod.expiryDate || "",
      composition: prod.composition || "",
      imeiSerial: prod.imeiSerial || "",
      modelNumber: prod.modelNumber || "",
      warrantyMonths: prod.warrantyMonths !== undefined ? prod.warrantyMonths : "",
      size: prod.size || "",
      color: prod.color || "",
      dimensions: prod.dimensions || "",
      hasSecondaryUnit: Boolean(prod.hasSecondaryUnit),
      secondaryUnit: prod.secondaryUnit || storeProfile.defaultSecondaryUnit || "Strip",
      unitsPerSecondary: prod.unitsPerSecondary ? prod.unitsPerSecondary.toString() : "10",
      secondaryPrice: prod.secondaryPrice !== undefined && prod.secondaryPrice !== null ? prod.secondaryPrice.toString() : "",
      secondaryWholesalePrice: prod.secondaryWholesalePrice !== undefined && prod.secondaryWholesalePrice !== null ? prod.secondaryWholesalePrice.toString() : "",
      packSize: prod.packSize || "1",
      wholesalePrice: prod.wholesalePrice !== undefined ? prod.wholesalePrice : "",
      minWholesaleQty: prod.minWholesaleQty || "1",
      wholesaleUnit: prod.wholesaleUnit || storeProfile.defaultPackagingUnit || "Box",
      hasWholesalePricing: Boolean(
        prod.hasSecondaryUnit ||
        (prod.wholesalePrice && Number(prod.wholesalePrice) > 0) ||
        (Number(prod.packSize) > 1)
      ),
      discountType: prod.discountType || "none",
      discountValue: prod.discountValue !== undefined ? prod.discountValue : "",
      freeItemOffer: prod.freeItemOffer || "",
    });
    // If product has any advanced specs, auto-expand the section
    setShowAdvancedSpecs(
      Boolean(
        prod.brand ||
          prod.batchNumber ||
          prod.expiryDate ||
          prod.imeiSerial ||
          prod.size ||
          prod.color ||
          prod.dimensions ||
          prod.wholesalePrice ||
          prod.discountValue > 0 ||
          prod.freeItemOffer
      )
    );
    setIsModalOpen(true);
  };

  // Save product (Add or Update via API)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert.warning("Please enter product name");
      return;
    }
    if (!formData.price || Number(formData.price) < 0) {
      alert.warning("Please enter a valid selling price");
      return;
    }

    const finalCategory = (
      categorySelect === "Other" ? customCategory : categorySelect
    )?.trim() || formData.category?.trim() || "General";

    const finalUnit = (
      unitSelect === "Other" ? customUnit : unitSelect
    )?.trim() || formData.unit?.trim() || "Piece";

    if (categorySelect === "Other" && !customCategory.trim()) {
      alert.warning("Please enter your custom category name or choose one from the list");
      return;
    }

    if (unitSelect === "Other" && !customUnit.trim()) {
      alert.warning("Please enter your custom unit of measurement or choose one from the list");
      return;
    }

    const payload = {
      name: formData.name.trim(),
      category: finalCategory,
      barcode: formData.barcode.trim(),
      hsn: formData.hsn.trim(),
      costPrice: Number(formData.costPrice) || 0,
      price: Number(formData.price),
      mrp: Number(formData.mrp) || Number(formData.price),
      gstRate: Number(formData.gstRate) || 0,
      stock: Number(formData.stock) || 0,
      minStockAlert: Number(formData.minStockAlert) || 10,
      unit: finalUnit,
      brand: formData.brand.trim(),
      batchNumber: formData.batchNumber.trim(),
      expiryDate: formData.expiryDate.trim(),
      composition: formData.composition.trim(),
      imeiSerial: formData.imeiSerial.trim(),
      modelNumber: formData.modelNumber.trim(),
      warrantyMonths: Number(formData.warrantyMonths) || 0,
      size: formData.size.trim(),
      color: formData.color.trim(),
      dimensions: formData.dimensions.trim(),
      hasSecondaryUnit: Boolean(formData.hasWholesalePricing && formData.hasSecondaryUnit),
      secondaryUnit: formData.secondaryUnit ? formData.secondaryUnit.trim() : "Strip",
      unitsPerSecondary: Number(formData.unitsPerSecondary) || 1,
      secondaryPrice: formData.hasWholesalePricing ? (Number(formData.secondaryPrice) || 0) : 0,
      secondaryWholesalePrice: Number(formData.secondaryWholesalePrice) || 0,
      packSize: formData.hasWholesalePricing ? (Number(formData.packSize) || 1) : 1,
      wholesalePrice: formData.hasWholesalePricing ? (Number(formData.wholesalePrice) || 0) : 0,
      minWholesaleQty: formData.hasWholesalePricing ? (Number(formData.minWholesaleQty) || 1) : 1,
      wholesaleUnit: formData.wholesaleUnit || "Box",
      discountType: formData.discountType || "none",
      discountValue: Number(formData.discountValue) || 0,
      freeItemOffer: formData.freeItemOffer ? formData.freeItemOffer.trim() : "",
    };

    try {
      setSubmitting(true);
      if (editingProduct) {
        // PUT /api/inventory/:id
        const res = await api.put(`/inventory/${editingProduct._id || editingProduct.id}`, payload);
        alert.success(res.data.message || `Product "${payload.name}" updated successfully!`);
      } else {
        // POST /api/inventory
        const res = await api.post("/inventory", payload);
        alert.success(res.data.message || `New product "${payload.name}" added to inventory!`);
      }

      setIsModalOpen(false);
      // Reload current page
      fetchProducts(currentPage, searchQuery, selectedCategory, stockFilter);
    } catch (err) {
      console.error("Save product error:", err);
      alert.error(err.response?.data?.message || err.message || "Failed to save product");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete product via API
  const handleDeleteProduct = async (prod) => {
    const prodId = prod._id || prod.id;
    const confirmed = await alert.confirm(
      `Are you sure you want to permanently delete "${prod.name}" from your store catalog?`,
      "Delete Product"
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      const res = await api.delete(`/inventory/${prodId}`);
      alert.info(res.data?.message || `Product "${prod.name}" deleted.`);

      // If last item on page deleted, go back 1 page if currentPage > 1
      const newPage = products.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage;
      fetchProducts(newPage, searchQuery, selectedCategory, stockFilter);
    } catch (err) {
      console.error("Delete product error:", err);
      alert.error(err.response?.data?.message || err.message || "Failed to delete product");
      setLoading(false);
    }
  };

  // Calculate items showing range
  const showingStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const showingEnd = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Package size={24} className="text-emerald-500" />
            <span>Store Inventory Catalog</span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              10 Items/Page
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage your items, barcode numbers, GST rates, cost/selling prices, and live warehouse stock.
          </p>
        </div>

        {/* Refresh Inventory Button */}
        <button
          type="button"
          onClick={() => fetchProducts(currentPage, searchQuery, selectedCategory, stockFilter)}
          disabled={loading}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition shadow-sm shrink-0"
          title="Refresh Inventory"
        >
          <RefreshCw size={16} className={loading ? "animate-spin text-emerald-500" : ""} />
        </button>
      </div>

      {/* Action Buttons Row (Below Header) */}
      <div className="flex flex-wrap items-center gap-3 p-3.5 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 mr-1 hidden sm:inline-block">
          Add Products:
        </span>

        {/* 1. Add Single Product Manually */}
        <button
          type="button"
          onClick={handleOpenAdd}
          className="btn-primary text-xs sm:text-sm py-2 px-4 flex items-center gap-2 shadow-lg shadow-emerald-500/20 font-bold whitespace-nowrap shrink-0"
        >
          <Plus size={16} className="shrink-0" />
          <span className="whitespace-nowrap">Add New Product</span>
        </button>

        {/* 2. Upload via Image / PDF */}
        <button
          type="button"
          onClick={() => setIsImageModalOpen(true)}
          className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs sm:text-sm font-semibold flex items-center gap-2 transition shadow-sm whitespace-nowrap shrink-0"
          title="Upload purchase bill photo or PDF to auto-populate inventory via AI"
        >
          <Camera size={16} className="shrink-0" />
          <span className="whitespace-nowrap">Upload via Image / PDF</span>
        </button>

        {/* 3. Upload via Excel */}
        <button
          type="button"
          onClick={() => setIsExcelModalOpen(true)}
          className="px-3.5 py-2 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 text-xs sm:text-sm font-semibold flex items-center gap-2 transition shadow-sm whitespace-nowrap shrink-0"
          title="Bulk upload inventory from Excel (.xlsx) or CSV"
        >
          <FileSpreadsheet size={16} className="shrink-0" />
          <span className="whitespace-nowrap">Upload via Excel</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Catalog Items */}
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Total Catalog Items
            </span>
            <span className="text-xl font-bold text-slate-900 dark:text-white">
              {summary.totalItems}
            </span>
          </div>
          <span className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Boxes size={20} />
          </span>
        </div>

        {/* Low Stock Warning */}
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Low Stock Alerts (≤10)
            </span>
            <span className="text-xl font-bold text-amber-600 dark:text-amber-400">
              {summary.lowStockCount}
            </span>
          </div>
          <span className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <AlertTriangle size={20} />
          </span>
        </div>

        {/* Out of Stock */}
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Out of Stock (0)
            </span>
            <span className="text-xl font-bold text-rose-600 dark:text-rose-400">
              {summary.outOfStockCount}
            </span>
          </div>
          <span className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <TrendingDown size={20} />
          </span>
        </div>

        {/* Inventory Valuation */}
        <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Stock Retail Value
            </span>
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
              ₹{summary.totalStockValue?.toLocaleString("en-IN") || 0}
            </span>
          </div>
          <span className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <IndianRupee size={20} />
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl p-3 shadow-sm">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search by name, barcode number, category or HSN code..."
            className="input pl-10 pr-9 py-2 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setCurrentPage(1);
                fetchProducts(1, "", selectedCategory, stockFilter);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Category Select */}
        <div className="flex items-center gap-1.5">
          <Filter size={14} className="text-slate-400 hidden sm:block" />
          <select
            value={selectedCategory}
            onChange={handleCategoryChange}
            className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none focus:border-emerald-500"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                Category: {c}
              </option>
            ))}
          </select>
        </div>

        {/* Stock Filter */}
        <select
          value={stockFilter}
          onChange={handleStockFilterChange}
          className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 font-medium focus:outline-none focus:border-emerald-500"
        >
          <option value="All">All Stock Levels</option>
          <option value="Low">Low Stock Alert (≤10)</option>
          <option value="OutOfStock">Out of Stock (0)</option>
          <option value="InStock">In Stock (&gt;10)</option>
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-white/[0.02] border-b border-slate-200 dark:border-white/5 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Item Details</th>
                <th className="py-3 px-3">Barcode / HSN</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Cost Rate</th>
                <th className="py-3 px-3 text-right">Selling Rate</th>
                <th className="py-3 px-3 text-center">GST %</th>
                <th className="py-3 px-3 text-center">Live Stock</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {loading && products.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400 dark:text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw size={16} className="animate-spin text-emerald-500" />
                      <span>Loading products from server...</span>
                    </span>
                  </td>
                </tr>
              ) : products.length > 0 ? (
                products.map((p) => {
                  const isOutOfStock = Number(p.stock) <= 0;
                  const isLowStock = Number(p.stock) > 0 && Number(p.stock) <= (p.minStockAlert || 10);
                  const prodId = p._id || p.id;

                  return (
                    <tr
                      key={prodId}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                    >
                      {/* Name & Unit */}
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white text-xs">
                          {p.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono">
                            Unit: {p.unit || "Piece"}
                          </span>
                          {getItemAttributeTag(p) && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/5 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-white/5 font-mono">
                              {getItemAttributeTag(p)}
                            </span>
                          )}
                          {p.freeItemOffer && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
                              🎁 {p.freeItemOffer}
                            </span>
                          )}
                          {p.discountValue > 0 && p.discountType !== "none" && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center gap-1">
                              🏷️ {p.discountValue}
                              {p.discountType === "percentage" ? "%" : "₹"} OFF
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Barcode & HSN */}
                      <td className="py-3 px-3">
                        {p.barcode ? (
                          <div className="flex items-center gap-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                            <Barcode size={13} className="text-emerald-500 shrink-0" />
                            <span>{p.barcode}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyBarcode(p.barcode)}
                              className="text-slate-400 hover:text-emerald-600 ml-0.5"
                              title="Copy Barcode"
                            >
                              {copiedBarcode === p.barcode ? (
                                <Check size={11} className="text-emerald-500" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">No barcode</span>
                        )}
                        {p.hsn && (
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                            HSN: {p.hsn}
                          </p>
                        )}
                      </td>

                      {/* Category */}
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                          {p.category || "General"}
                        </span>
                      </td>

                      {/* Cost Rate */}
                      <td className="py-3 px-3 text-right text-slate-500">
                        ₹{Number(p.costPrice || 0).toFixed(2)}
                      </td>

                      {/* Selling Price */}
                      <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white">
                        <div>₹{Number(p.price || 0).toFixed(2)} <span className="text-[10px] font-normal text-slate-400">/{p.unit || "unit"}</span></div>
                        {p.hasSecondaryUnit && Number(p.secondaryPrice) > 0 && (
                          <div className="text-[10px] font-semibold text-teal-600 dark:text-teal-400 font-mono">
                            {p.secondaryUnit || "Strip"}: ₹{Number(p.secondaryPrice).toFixed(2)}
                          </div>
                        )}
                        {p.wholesalePrice > 0 && (
                          <div className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 font-mono">
                            थोक: ₹{Number(p.wholesalePrice).toFixed(2)}
                            {p.packSize > 1 ? ` (${p.packSize}/${p.wholesaleUnit || "Box"})` : ""}
                          </div>
                        )}
                        {p.mrp && Number(p.mrp) > Number(p.price) ? (
                          <span className="block text-[10px] text-slate-400 font-normal">
                            MRP ₹{Number(p.mrp).toFixed(2)}
                          </span>
                        ) : null}
                      </td>

                      {/* GST Slab */}
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 font-mono">
                          {p.gstRate}%
                        </span>
                      </td>

                      {/* Stock Level Badge */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex flex-col items-center justify-center px-2.5 py-1 rounded-2xl text-[10px] font-bold ${
                            isOutOfStock
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                              : isLowStock
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          }`}
                        >
                          {isOutOfStock ? (
                            <span>Out of Stock</span>
                          ) : (
                            <>
                              <span className="leading-tight">
                                {p.stock} <span className="font-normal text-[9px]">{p.unit || "pcs"}</span>
                              </span>
                              {p.hasSecondaryUnit && Number(p.unitsPerSecondary) > 1 && (
                                <span className="text-[9px] font-medium opacity-80 leading-tight">
                                  ≈ {Math.floor(p.stock / p.unitsPerSecondary)} {p.secondaryUnit || "Strip"}
                                  {p.stock % p.unitsPerSecondary > 0 && ` + ${p.stock % p.unitsPerSecondary} ${p.unit || "tab"}`}
                                </span>
                              )}
                            </>
                          )}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenStockIn(p)}
                            className="px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/50 hover:bg-emerald-600 hover:text-white transition flex items-center gap-1 shadow-xs"
                            title="Add inward stock / नया माल जोड़ें"
                          >
                            <Plus size={13} className="stroke-[3]" />
                            <span>Stock In</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-500/10 transition"
                            title="Edit Product"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition"
                            title="Delete Product"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                /* Empty State */
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400 dark:text-slate-500 space-y-3">
                    <Package size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
                    <div>
                      <p className="font-semibold text-slate-700 dark:text-slate-300 text-sm">
                        No products found in inventory
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {searchQuery || selectedCategory !== "All" || stockFilter !== "All"
                          ? "Try clearing your search query or filters."
                          : "Start building your store catalog by adding your items."}
                      </p>
                    </div>

                    {!searchQuery && selectedCategory === "All" && stockFilter === "All" && (
                      <div className="pt-2 flex flex-wrap justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleOpenAdd}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition flex items-center gap-1.5 shadow-sm shadow-emerald-500/20 whitespace-nowrap shrink-0"
                        >
                          <Plus size={14} className="shrink-0" />
                          <span className="whitespace-nowrap">+ Add Manually</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsImageModalOpen(true)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Camera size={14} className="shrink-0" />
                          <span className="whitespace-nowrap">Upload Image / PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsExcelModalOpen(true)}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <FileSpreadsheet size={14} className="shrink-0" />
                          <span className="whitespace-nowrap">Upload via Excel</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Server-Side Pagination Footer (10 items each page) */}
        <div className="p-4 border-t border-slate-100 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-white/[0.01] text-xs">
          <div className="text-slate-500 dark:text-slate-400 font-medium">
            Showing <strong className="text-slate-800 dark:text-white">{showingStart}</strong> to{" "}
            <strong className="text-slate-800 dark:text-white">{showingEnd}</strong> of{" "}
            <strong className="text-slate-800 dark:text-white">{pagination.total}</strong> products (10 per page)
          </div>

          {/* Page Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!pagination.hasPrev || loading}
              onClick={() => handlePageChange(currentPage - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft size={16} />
            </button>

            {/* Page number indicators */}
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => {
              // Only show nearby pages to avoid overcrowding
              if (
                pagination.totalPages > 6 &&
                pageNum !== 1 &&
                pageNum !== pagination.totalPages &&
                Math.abs(pageNum - currentPage) > 1
              ) {
                if (pageNum === 2 || pageNum === pagination.totalPages - 1) {
                  return (
                    <span key={pageNum} className="px-1 text-slate-400">
                      ...
                    </span>
                  );
                }
                return null;
              }

              const isActive = pageNum === currentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => handlePageChange(pageNum)}
                  className={`min-w-[32px] h-8 px-2 rounded-lg font-bold transition text-xs ${
                    isActive
                      ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                      : "border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-white/5"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              disabled={!pagination.hasNext || loading}
              onClick={() => handlePageChange(currentPage + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/75 backdrop-blur-md overflow-y-auto animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 max-w-lg w-full shadow-2xl my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Package size={18} />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {editingProduct ? "Edit Product Details" : "Add New Inventory Product"}
                    </h2>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${catConfig.badgeClass}`}>
                      {catConfig.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Fields tailored for {catConfig.label}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              {/* Existing Product Auto-Detect Alert Card */}
              {matchedExistingProduct && !editingProduct && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 space-y-2 animate-fadeIn text-xs shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                      <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                      <span>यह आइटम आपकी दुकान में पहले से मौजूद है!</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200 font-mono">
                      स्टॉक: {matchedExistingProduct.stock} {matchedExistingProduct.unit}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-slate-300">
                    <strong>{matchedExistingProduct.name}</strong> • HSN: {matchedExistingProduct.hsn || "N/A"} • खरीद दर: ₹{matchedExistingProduct.costPrice || 0} • बिक्री: ₹{matchedExistingProduct.price || 0}
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t border-amber-200 dark:border-amber-800/40">
                    <button
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false);
                        handleOpenStockIn(matchedExistingProduct);
                      }}
                      className="px-3 py-1.5 rounded-xl font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm transition flex items-center gap-1.5 text-xs active:scale-95"
                    >
                      <Plus size={13} className="stroke-[3]" />
                      <span>📦 नया स्टॉक जोड़ें (+ Stock In)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleOpenEdit(matchedExistingProduct);
                      }}
                      className="px-3 py-1.5 rounded-xl font-medium border border-slate-300 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-white/5 transition text-xs"
                    >
                      पूरा विवरण एडिट करें (Edit)
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormData({ ...formData, name: val });
                    if (!editingProduct) checkBarcodeOrNameMatch(val, "name");
                  }}
                  placeholder="e.g. Aashirvaad Shudh Chakki Atta 10kg"
                  className="input font-medium"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    {categorySelect === "Other" && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        Custom Category
                      </span>
                    )}
                  </div>
                  <select
                    value={categorySelect}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCategorySelect(val);
                      if (val !== "Other") {
                        setFormData({ ...formData, category: val });
                      } else {
                        setFormData({ ...formData, category: customCategory });
                      }
                    }}
                    className="input font-medium bg-white dark:bg-slate-900"
                  >
                    {storeCategoryGroups.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.options.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {categorySelect === "Other" && (
                    <div className="mt-1.5">
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomCategory(val);
                          setFormData({ ...formData, category: val });
                        }}
                        placeholder="Type custom category name (e.g. Sanitary Fittings)..."
                        className="input text-xs border-emerald-500/70 focus:border-emerald-600 ring-1 ring-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/20 font-medium"
                        autoFocus
                      />
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300">
                      Unit of Measurement <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowQuickUnitModal(true)}
                        className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                        title="Add a custom trading unit like थान, कट्टा, कैरेट, लड़ी"
                      >
                        <Plus size={12} />
                        <span>+ Custom Unit</span>
                      </button>
                      {unitSelect === "Other" && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          Custom
                        </span>
                      )}
                    </div>
                  </div>
                  <select
                    value={unitSelect}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUnitSelect(val);
                      if (val !== "Other") {
                        setFormData({ ...formData, unit: val });
                      } else {
                        setFormData({ ...formData, unit: customUnit });
                      }
                    }}
                    className="input font-medium bg-white dark:bg-slate-900"
                  >
                    {shopSettings?.customUnits && shopSettings.customUnits.length > 0 && (
                      <optgroup label="🏪 Store Custom Units (दुकान की कस्टम इकाइयाँ)">
                        {shopSettings.customUnits.map((u) => (
                          <option key={u} value={u}>
                            {u} (Custom Unit)
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {storeUnitGroups.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {unitSelect === "Other" && (
                    <div className="mt-1.5">
                      <input
                        type="text"
                        value={customUnit}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomUnit(val);
                          setFormData({ ...formData, unit: val });
                        }}
                        placeholder="Type custom unit (e.g. Ton, Coil, Brass, Tin)..."
                        className="input text-xs border-emerald-500/70 focus:border-emerald-600 ring-1 ring-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/20 font-medium"
                        autoFocus
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300">
                      Barcode Number
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          barcode: "890" + Math.floor(1000000000 + Math.random() * 9000000000),
                        })
                      }
                      className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Generate Auto
                    </button>
                  </div>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, barcode: val });
                      if (!editingProduct) checkBarcodeOrNameMatch(val, "barcode");
                    }}
                    placeholder="8901030841234"
                    className="input font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    HSN/SAC Code (GST)
                  </label>
                  <input
                    type="text"
                    value={formData.hsn}
                    onChange={(e) => setFormData({ ...formData, hsn: e.target.value })}
                    placeholder="e.g. 1101"
                    className="input font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cost Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    placeholder="420"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => {
                      const newPrice = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        price: newPrice,
                        mrp: !prev.mrp || prev.mrp === prev.price ? newPrice : prev.mrp,
                      }));
                    }}
                    placeholder="480"
                    className="input font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.mrp}
                    onChange={(e) => setFormData({ ...formData, mrp: e.target.value })}
                    placeholder="e.g. 480"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    GST Slab Rate
                  </label>
                  <select
                    value={formData.gstRate}
                    onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
                    className="input font-semibold"
                  >
                    <option value="0">0% (Exempt)</option>
                    <option value="5">5% GST</option>
                    <option value="12">12% GST</option>
                    <option value="18">18% GST</option>
                    <option value="28">28% GST</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Current Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="50"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Min. Low Stock Alert Level
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.minStockAlert}
                    onChange={(e) => setFormData({ ...formData, minStockAlert: e.target.value })}
                    placeholder="10"
                    className="input"
                  />
                </div>
              </div>

              {/* ========================================================================= */}
              {/* Category-Adaptive Dynamic Specifications Block                            */}
              {/* ========================================================================= */}
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs">
                    <Sparkles size={13} className="text-emerald-500" />
                    <span>Industry Specifications: {catConfig.label}</span>
                  </span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md uppercase border ${catConfig.badgeClass}`}>
                    {catConfig.badge}
                  </span>
                </div>

                {/* 1. Pharmacy & Medical Store Fields */}
                {catConfig.showBatch && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Batch Number *
                        </label>
                        <input
                          type="text"
                          value={formData.batchNumber}
                          onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                          placeholder="e.g. B24089"
                          className="input font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Expiry Date (MM/YY) *
                        </label>
                        <input
                          type="text"
                          value={formData.expiryDate}
                          onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                          placeholder="e.g. 11/27 or 2027-11"
                          className="input font-mono"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Manufacturer / Brand
                        </label>
                        <input
                          type="text"
                          value={formData.brand}
                          onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                          placeholder="e.g. Cipla, Sun Pharma, Abbott"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Salt / Generic Composition
                        </label>
                        <input
                          type="text"
                          value={formData.composition}
                          onChange={(e) => setFormData({ ...formData, composition: e.target.value })}
                          placeholder="e.g. Paracetamol 650mg"
                          className="input"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Electronics & Mobile Store Fields */}
                {catConfig.showImei && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Brand Name
                        </label>
                        <input
                          type="text"
                          value={formData.brand}
                          onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                          placeholder="e.g. Apple, Samsung, Realme"
                          className="input font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Model Number
                        </label>
                        <input
                          type="text"
                          value={formData.modelNumber}
                          onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
                          placeholder="e.g. SM-A156B / iPhone 15"
                          className="input font-mono"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Default IMEI / Serial No.
                        </label>
                        <input
                          type="text"
                          value={formData.imeiSerial}
                          onChange={(e) => setFormData({ ...formData, imeiSerial: e.target.value })}
                          placeholder="e.g. 864903021948201"
                          className="input font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Warranty Period (Months)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.warrantyMonths}
                          onChange={(e) => setFormData({ ...formData, warrantyMonths: e.target.value })}
                          placeholder="12"
                          className="input font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Apparel, Garments & Footwear Fields */}
                {catConfig.showSize && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Brand / Manufacturer
                        </label>
                        <input
                          type="text"
                          value={formData.brand}
                          onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                          placeholder="e.g. Raymond, Levi's, Nike"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Color
                        </label>
                        <input
                          type="text"
                          value={formData.color}
                          onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                          placeholder="e.g. Navy Blue, Black, White"
                          className="input"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-medium text-slate-600 dark:text-slate-400 text-[11px]">
                          Size (Tag / Number)
                        </label>
                        <span className="text-[10px] text-slate-400">Quick select or type</span>
                      </div>
                      <input
                        type="text"
                        value={formData.size}
                        onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                        placeholder="e.g. XL, 32, 40, Free Size"
                        className="input font-bold"
                      />
                      {catConfig.suggestedSizes && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {catConfig.suggestedSizes.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setFormData({ ...formData, size: s })}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                                formData.size === s
                                  ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                                  : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-purple-500/50"
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. Multi-Tier Packaging & Wholesale Pricing (Optional for all categories) */}
                <div className="p-3.5 rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-800/40 space-y-3">
                  <div
                    className="flex items-center justify-between cursor-pointer select-none"
                    onClick={() => {
                      const nextVal = !formData.hasWholesalePricing;
                      setFormData((prev) => ({
                        ...prev,
                        hasWholesalePricing: nextVal,
                        hasSecondaryUnit: nextVal ? prev.hasSecondaryUnit : false,
                      }));
                    }}
                  >
                    <label className="font-bold text-purple-950 dark:text-purple-200 flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.hasWholesalePricing || formData.hasSecondaryUnit)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormData((prev) => ({
                            ...prev,
                            hasWholesalePricing: checked,
                            hasSecondaryUnit: checked ? prev.hasSecondaryUnit : false,
                          }));
                        }}
                        className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-slate-300 dark:border-white/10 cursor-pointer"
                      />
                      <Boxes size={15} className="text-purple-600 dark:text-purple-400" />
                      <span>3-Tier Packaging & Wholesale Rate (सब-पैकिंग व थोक भाव जोड़ें)</span>
                    </label>
                    <span className="text-[10px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50 px-2.5 py-0.5 rounded-full border border-purple-300 dark:border-purple-700">
                      Optional / वैकल्पिक
                    </span>
                  </div>

                  {(formData.hasWholesalePricing || formData.hasSecondaryUnit) && (
                    <div className="pt-2 border-t border-purple-200/60 dark:border-purple-800/40 space-y-3.5 animate-fadeIn">
                      {/* Tier 2: Sub-Pack / Secondary Unit (मध्यम पैकिंग - पत्ता / पैकेट / सेट) */}
                      <div className="p-3 rounded-xl bg-white/70 dark:bg-white/[0.03] border border-purple-100 dark:border-white/5 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11.5px] font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(formData.hasSecondaryUnit)}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  hasSecondaryUnit: e.target.checked,
                                  secondaryUnit: e.target.checked
                                    ? prev.secondaryUnit || storeProfile.defaultSecondaryUnit || "Strip"
                                    : prev.secondaryUnit,
                                }))
                              }
                              className="w-3.5 h-3.5 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                            />
                            <span>मध्यम पैकिंग (Sub-Pack / पत्ता / पैकेट / सेट जोड़ें)</span>
                          </label>
                          <span className="text-[10px] font-medium text-slate-400">Tier 2 (वैकल्पिक)</span>
                        </div>

                        {formData.hasSecondaryUnit && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1.5 animate-fadeIn">
                            <div>
                              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                                सब-पैकिंग इकाई (Sub-Pack Unit)
                              </label>
                              <select
                                value={formData.secondaryUnit}
                                onChange={(e) => setFormData({ ...formData, secondaryUnit: e.target.value })}
                                className="input text-xs font-semibold"
                              >
                                <option value="Strip">Strip (पत्ता)</option>
                                <option value="Packet">Packet (पैकेट)</option>
                                <option value="Pouch">Pouch (पाउच)</option>
                                <option value="Set">Set (सेट)</option>
                                <option value="Dozen">Dozen (दर्जन)</option>
                                <option value="Jar">Jar (जार / डिब्बी)</option>
                                <option value="Roll">Roll (रोल)</option>
                                <option value="Bundle">Bundle (बंडल)</option>
                              </select>
                            </div>

                            <div>
                              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                                1 {formData.secondaryUnit || "Strip"} में कितने {(unitSelect === "Other" ? customUnit : unitSelect) || "Unit"}
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={formData.unitsPerSecondary}
                                onChange={(e) => {
                                  const ups = e.target.value;
                                  const numUps = Number(ups) || 1;
                                  const basePrice = Number(formData.price) || 0;
                                  const autoSec = formData.secondaryPrice ? formData.secondaryPrice : (basePrice * numUps).toFixed(2);
                                  setFormData({ ...formData, unitsPerSecondary: ups, secondaryPrice: autoSec });
                                }}
                                placeholder="e.g. 10"
                                className="input text-xs font-bold"
                              />
                            </div>

                            <div>
                              <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                                1 {formData.secondaryUnit || "Pack"} का खुदरा रेट (₹)
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={formData.secondaryPrice}
                                onChange={(e) => {
                                  const sPrice = e.target.value;
                                  const numSec = Number(sPrice) || 0;
                                  const ups = Number(formData.unitsPerSecondary) || 1;
                                  const autoBase = ups > 0 ? (numSec / ups).toFixed(2) : formData.price;
                                  setFormData({ ...formData, secondaryPrice: sPrice, price: autoBase });
                                }}
                                placeholder="e.g. 100"
                                className="input text-xs font-bold text-teal-700 dark:text-teal-300"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Tier 3: Wholesale / Bulk Master Pack */}
                      <div className="p-3 rounded-xl bg-white/70 dark:bg-white/[0.03] border border-purple-100 dark:border-white/5 space-y-2.5">
                        <span className="text-[11.5px] font-bold text-slate-800 dark:text-slate-200 block">
                          मास्टर थोक पैकिंग व थोक दर (Master Wholesale Pack - Tier 3)
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                              थोक दर (Wholesale Price ₹ प्रति {(unitSelect === "Other" ? customUnit : unitSelect) || "Unit"})
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={formData.wholesalePrice}
                              onChange={(e) => setFormData({ ...formData, wholesalePrice: e.target.value })}
                              placeholder="e.g. 380"
                              className="input text-xs font-bold text-purple-700 dark:text-purple-300"
                            />
                            <p className="text-[10px] text-slate-400 mt-0.5">थोक पार्टी के बिल में यह रेट लगेगा</p>
                          </div>

                          <div>
                            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                              थोक पैकिंग इकाई (Master Wholesale Unit)
                            </label>
                            <select
                              value={formData.wholesaleUnit}
                              onChange={(e) => setFormData({ ...formData, wholesaleUnit: e.target.value })}
                              className="input text-xs font-semibold"
                            >
                              <option value="Box">Box (डिब्बा / बॉक्स)</option>
                              <option value="Carton">Carton (कार्टन)</option>
                              <option value="Peti">Peti (पेटी)</option>
                              <option value="Bori">Bori / Bag (बोरी / कट्टा / बैग)</option>
                              <option value="Tin">Tin / Pipa (पीपा / टिन)</option>
                              <option value="Bundle">Bundle (बंडल)</option>
                              <option value="Crate">Crate (क्रेट)</option>
                              <option value="Drum">Drum (ड्रम / बैरल)</option>
                              <option value="Case">Case (केस)</option>
                              <option value="Dozen">Dozen (दर्जन)</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <div>
                            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                              {formData.hasSecondaryUnit
                                ? `1 ${formData.wholesaleUnit || "Box"} में कितने ${formData.secondaryUnit || "Strips"}`
                                : `1 ${formData.wholesaleUnit || "पेटी"} में कितने ${(unitSelect === "Other" ? customUnit : unitSelect) || "Unit"}`}
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="any"
                              value={formData.packSize}
                              onChange={(e) => setFormData({ ...formData, packSize: e.target.value })}
                              placeholder="e.g. 10"
                              className="input text-xs font-bold"
                            />
                          </div>

                          <div>
                            <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10.5px]">
                              न्यूनतम थोक ऑर्डर मात्रा (Min Order Qty in {(unitSelect === "Other" ? customUnit : unitSelect) || "Unit"})
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={formData.minWholesaleQty}
                              onChange={(e) => setFormData({ ...formData, minWholesaleQty: e.target.value })}
                              placeholder={`e.g. ${Number(formData.packSize) > 1 ? formData.packSize : "10"}`}
                              className="input text-xs"
                            />
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              कम से कम इतने {(unitSelect === "Other" ? customUnit : unitSelect) || "इकाई"} लेने पर थोक भाव लगेगा
                              {Number(formData.packSize) > 1 && Number(formData.minWholesaleQty) > 0 && (
                                <span className="font-semibold text-purple-600 dark:text-purple-400 block">
                                  ≈ {(Number(formData.minWholesaleQty) / Number(formData.packSize)).toFixed(1)} {formData.wholesaleUnit || "पेटी"}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Live Packaging Math Banner */}
                      <div className="p-2.5 rounded-xl bg-purple-100/70 dark:bg-purple-900/30 border border-purple-200/80 dark:border-purple-800/50 text-[11px] text-purple-950 dark:text-purple-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-medium">
                          <span>1 {(unitSelect === "Other" ? customUnit : unitSelect) || "Unit"}:</span>
                          <span className="font-bold font-mono">₹{Number(formData.price || 0).toFixed(2)}</span>
                          {formData.hasSecondaryUnit && (
                            <>
                              <span className="mx-1 opacity-50">↔</span>
                              <span>1 {formData.secondaryUnit || "Strip"} ({formData.unitsPerSecondary || 1} units):</span>
                              <span className="font-bold font-mono">₹{Number(formData.secondaryPrice || 0).toFixed(2)}</span>
                            </>
                          )}
                          {Number(formData.wholesalePrice) > 0 && (
                            <>
                              <span className="mx-1 opacity-50">↔</span>
                              <span>थोक रेट:</span>
                              <span className="font-bold font-mono">₹{Number(formData.wholesalePrice).toFixed(2)}</span>
                            </>
                          )}
                        </div>
                        {Number(formData.packSize) > 1 && (
                          <div className="font-bold font-mono text-purple-800 dark:text-purple-200">
                            📦 1 {formData.wholesaleUnit || "Box"} = {formData.packSize} {formData.hasSecondaryUnit ? formData.secondaryUnit || "Strips" : (unitSelect || "Units")}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. Hardware, Paint & Sanitary Fields */}
                {catConfig.showDimensions && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Dimensions / Gauge / Size
                        </label>
                        <input
                          type="text"
                          value={formData.dimensions}
                          onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                          placeholder="e.g. 1/2 inch, 12mm, 4x8 ft"
                          className="input font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                          Brand / Company
                        </label>
                        <input
                          type="text"
                          value={formData.brand}
                          onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                          placeholder="e.g. Asian Paints, Astral, Finolex"
                          className="input"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. Universal / General Store Advanced Collapsible Toggle */}
                {!catConfig.showBatch && !catConfig.showImei && !catConfig.showSize && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedSpecs(!showAdvancedSpecs)}
                      className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 text-[11px]"
                    >
                      <span>{showAdvancedSpecs ? "▼ Hide Extra Specifications" : "▶ + Add Extra Specifications (Brand, Batch, Size, IMEI)"}</span>
                    </button>

                    {showAdvancedSpecs && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-white/5 animate-fadeIn">
                        <div>
                          <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10px]">
                            Brand Name
                          </label>
                          <input
                            type="text"
                            value={formData.brand}
                            onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                            placeholder="e.g. Nestle, Amul"
                            className="input"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-slate-600 dark:text-slate-400 mb-0.5 text-[10px]">
                            Batch / Lot No.
                          </label>
                          <input
                            type="text"
                            value={formData.batchNumber}
                            onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                            placeholder="e.g. B-102"
                            className="input"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Product Offer & Promotion (Optional) */}
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2.5">
                <span className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5 text-xs">
                  <Gift size={13} className="text-amber-500" />
                  <span>Product Offer & Promotion (Optional)</span>
                </span>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-[11px]">
                      Offer Discount Type
                    </label>
                    <select
                      value={formData.discountType || "none"}
                      onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                      className="input font-semibold"
                    >
                      <option value="none">No Discount</option>
                      <option value="percentage">Percentage (% Off)</option>
                      <option value="flat">Flat Amount (₹ Off)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-[11px]">
                      Discount Value {formData.discountType === "percentage" ? "(%)" : "(₹)"}
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={formData.discountType === "none"}
                      value={formData.discountValue}
                      onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                      placeholder={formData.discountType === "percentage" ? "e.g. 10%" : "e.g. 20"}
                      className="input font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1 text-[11px]">
                    Attached Free Gift / Deal Note
                  </label>
                  <input
                    type="text"
                    value={formData.freeItemOffer}
                    onChange={(e) => setFormData({ ...formData, freeItemOffer: e.target.value })}
                    placeholder="e.g. Buy 1 Get 1 Free, Free 1x Glass Bowl, Free 200g Pouch"
                    className="input"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Displays on POS cards & prints automatically on customer invoices & receipts.
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 pt-4 border-t border-slate-100 dark:border-white/5 mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn flex-1 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex-1 py-2.5 font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                >
                  {submitting && <RefreshCw size={14} className="animate-spin" />}
                  <span>{editingProduct ? "Save Changes" : "Add to Inventory"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cloudinary + AI Image & PDF Invoice Upload Modal */}
      <ImageInventoryModal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        onImportSuccess={() => fetchProducts(1, "", "All", "All")}
      />

      {/* Excel & CSV Bulk Upload Modal */}
      <ExcelInventoryModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        onImportSuccess={() => fetchProducts(1, "", "All", "All")}
      />

      {/* ========================================================================= */}
      {/* MODAL: STOCK IN / नया माल आवक (Add Inward Quantity)                         */}
      {/* ========================================================================= */}
      {stockInModal.isOpen && stockInModal.product && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-obsidian-950/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl my-auto animate-pop">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-white/5 mb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Boxes size={22} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Stock In / नया माल आवक
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Add new shipment to existing product stock
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStockInModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStockIn} className="space-y-3.5 text-xs">
              {/* Product Info Card */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5 space-y-1">
                <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {stockInModal.product.name}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 font-mono">
                  <span>Category: {stockInModal.product.category || "General"}</span>
                  {stockInModal.product.hsn && <span>• HSN: {stockInModal.product.hsn}</span>}
                  {stockInModal.product.barcode && <span>• Barcode: {stockInModal.product.barcode}</span>}
                </div>
              </div>

              {/* Stock Math Breakdown */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-500/20 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-obsidian-950/80 border border-emerald-500/20">
                    <span className="text-[10px] text-slate-500 font-medium block">
                      वर्तमान स्टॉक (Current)
                    </span>
                    <span className="text-base font-extrabold text-slate-800 dark:text-slate-100 font-mono">
                      {stockInModal.product.stock} {stockInModal.product.unit || "pcs"}
                    </span>
                  </div>

                  <div className="p-2 rounded-xl bg-emerald-600 text-white shadow-sm">
                    <span className="text-[10px] text-emerald-100 font-medium block">
                      नया कुल स्टॉक (New Total)
                    </span>
                    <span className="text-base font-extrabold font-mono">
                      {(() => {
                        const curr = Number(stockInModal.product.stock || 0);
                        const inw = parseFloat(stockInModal.inwardQty) || 0;
                        const pSize = Number(stockInModal.product.packSize) || 1;
                        const secSize = Number(stockInModal.product.unitsPerSecondary) || 1;
                        let added = inw;
                        if (stockInModal.unitType === "box") {
                          added = stockInModal.product.hasSecondaryUnit ? inw * pSize * secSize : inw * pSize;
                        } else if (stockInModal.unitType === "secondary") {
                          added = inw * secSize;
                        }
                        const newStockVal = curr + added;
                        return (
                          <span>
                            <span>{newStockVal} {stockInModal.product.unit || "pcs"}</span>
                            {stockInModal.product.hasSecondaryUnit && Number(stockInModal.product.unitsPerSecondary) > 1 && (
                              <span className="text-[10px] font-normal opacity-90 block">
                                ≈ {Math.floor(newStockVal / stockInModal.product.unitsPerSecondary)} {stockInModal.product.secondaryUnit || "Strip"}
                              </span>
                            )}
                          </span>
                        );
                      })()}
                    </span>
                  </div>
                </div>

                {/* Inward Quantity Input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-800 dark:text-white flex items-center gap-1">
                      <span>नया आया माल (+ Inward Quantity) *</span>
                    </label>
                    {(stockInModal.product.hasSecondaryUnit || Number(stockInModal.product.packSize) > 1) && (
                      <div className="flex items-center bg-white dark:bg-obsidian-900 rounded-lg p-0.5 border border-purple-200 dark:border-purple-800/40 text-[9.5px]">
                        {Number(stockInModal.product.packSize) > 1 && (
                          <button
                            type="button"
                            onClick={() => setStockInModal({ ...stockInModal, unitType: "box" })}
                            className={`px-2 py-0.5 rounded font-bold transition ${
                              stockInModal.unitType === "box"
                                ? "bg-purple-600 text-white shadow-xs"
                                : "text-purple-700 dark:text-purple-300"
                            }`}
                          >
                            📦 {stockInModal.product.wholesaleUnit || "Box"}
                          </button>
                        )}
                        {stockInModal.product.hasSecondaryUnit && (
                          <button
                            type="button"
                            onClick={() => setStockInModal({ ...stockInModal, unitType: "secondary" })}
                            className={`px-2 py-0.5 rounded font-bold transition ${
                              stockInModal.unitType === "secondary"
                                ? "bg-teal-600 text-white shadow-xs"
                                : "text-teal-700 dark:text-teal-300"
                            }`}
                          >
                            📋 {stockInModal.product.secondaryUnit || "Strip"} ({stockInModal.product.unitsPerSecondary})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setStockInModal({ ...stockInModal, unitType: "unit" })}
                          className={`px-2 py-0.5 rounded font-bold transition ${
                            stockInModal.unitType === "unit"
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          {stockInModal.product.unit || "Unit"}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      required
                      autoFocus
                      value={stockInModal.inwardQty}
                      onChange={(e) => setStockInModal({ ...stockInModal, inwardQty: e.target.value })}
                      placeholder={
                        stockInModal.unitType === "box"
                          ? `e.g. 5 ${stockInModal.product.wholesaleUnit || "Boxes"}`
                          : stockInModal.unitType === "secondary"
                          ? `e.g. 10 ${stockInModal.product.secondaryUnit || "Strips"}`
                          : `e.g. 50 ${stockInModal.product.unit || ""}`
                      }
                      className="input text-base font-extrabold text-emerald-700 dark:text-emerald-400 font-mono pl-3 pr-24 py-2.5 border-emerald-500/50 focus:border-emerald-600 ring-2 ring-emerald-500/20"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500">
                      {stockInModal.unitType === "box"
                        ? `${stockInModal.product.wholesaleUnit || "Boxes"}`
                        : stockInModal.unitType === "secondary"
                        ? `${stockInModal.product.secondaryUnit || "Strips"}`
                        : stockInModal.product.unit || "units"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Optional Price & Batch Update */}
              <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-white/5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  रेट या बैच अपडेट करें (Optional):
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 block mb-0.5">
                      खरीद दर (Cost Price ₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={stockInModal.costPrice}
                      onChange={(e) => setStockInModal({ ...stockInModal, costPrice: e.target.value })}
                      placeholder="₹ Cost"
                      className="input font-mono font-medium"
                    />
                  </div>

                  <div>
                    <label className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 block mb-0.5">
                      बिक्री दर (Selling Price ₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={stockInModal.price}
                      onChange={(e) => setStockInModal({ ...stockInModal, price: e.target.value })}
                      placeholder="₹ Selling"
                      className="input font-mono font-bold"
                    />
                  </div>
                  {stockInModal.product.hasSecondaryUnit && (
                    <div>
                      <label className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 block mb-0.5">
                        {stockInModal.product.secondaryUnit || "Strip"} दर (₹)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={stockInModal.secondaryPrice}
                        onChange={(e) => setStockInModal({ ...stockInModal, secondaryPrice: e.target.value })}
                        placeholder={`₹ Per ${stockInModal.product.secondaryUnit || "Strip"}`}
                        className="input font-mono font-bold text-teal-700 dark:text-teal-300"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 block mb-0.5">
                      थोक दर (Wholesale Price ₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={stockInModal.wholesalePrice}
                      onChange={(e) => setStockInModal({ ...stockInModal, wholesalePrice: e.target.value })}
                      placeholder="₹ Wholesale"
                      className="input font-mono text-purple-700 dark:text-purple-300"
                    />
                  </div>

                  <div>
                    <label className="text-[10.5px] font-medium text-slate-600 dark:text-slate-400 block mb-0.5">
                      बैच नंबर (Batch #)
                    </label>
                    <input
                      type="text"
                      value={stockInModal.batchNumber}
                      onChange={(e) => setStockInModal({ ...stockInModal, batchNumber: e.target.value })}
                      placeholder="e.g. B-904"
                      className="input font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-2.5 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setStockInModal((prev) => ({ ...prev, isOpen: false }))}
                  className="btn flex-1 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={stockInModal.submitting}
                  className="btn-primary flex-1 py-2.5 font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                >
                  {stockInModal.submitting && <RefreshCw size={14} className="animate-spin" />}
                  <span>✓ Add to Stock (स्टॉक जोड़ें)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Custom Unit Modal */}
      {showQuickUnitModal && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-sm p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>✨ Add Custom Unit (नई इकाई जोड़ें)</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowQuickUnitModal(false);
                  setQuickUnitName("");
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              अपनी दुकान के अनुसार कोई भी विशेष व्यापारिक इकाई जोड़ें (जैसे: थान, गट्ठा, कट्टा, कैरेट, लड़ी, रोल, बंडल). यह आपके स्टोर में हमेशा के लिए सेव हो जाएगी!
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickAddUnit();
              }}
            >
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  इकाई का नाम (Unit Name) *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={quickUnitName}
                  onChange={(e) => setQuickUnitName(e.target.value)}
                  placeholder="उदा. थान (Than), कट्टा (Katta), कैरेट (Crate)"
                  className="input text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuickUnitModal(false);
                    setQuickUnitName("");
                  }}
                  className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!quickUnitName.trim()}
                  className="btn-primary text-xs py-2 px-4 font-bold"
                >
                  Save & Select Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
