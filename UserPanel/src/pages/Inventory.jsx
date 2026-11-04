import React, { useState, useEffect, useCallback, useRef } from "react";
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
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import { useAuth } from "../context/AuthContext";
import api from "../api";
import ImageInventoryModal from "../components/ImageInventoryModal";
import ExcelInventoryModal from "../components/ExcelInventoryModal";

export const Inventory = () => {
  const { alert } = useAlert();
  const { user } = useAuth();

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

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    category: "Grocery & Staples",
    barcode: "",
    hsn: "",
    costPrice: "",
    price: "",
    mrp: "",
    gstRate: "0",
    stock: "50",
    minStockAlert: "10",
    unit: "Piece",
  });

  // Debounced search timer
  const searchTimeoutRef = useRef(null);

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
    setFormData({
      name: "",
      category: selectedCategory !== "All" ? selectedCategory : "Grocery & Staples",
      barcode: "890" + Math.floor(1000000000 + Math.random() * 9000000000),
      hsn: "1101",
      costPrice: "",
      price: "",
      mrp: "",
      gstRate: "0",
      stock: "50",
      minStockAlert: "10",
      unit: "Piece",
    });
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);
    setFormData({
      name: prod.name || "",
      category: prod.category || "General",
      barcode: prod.barcode || "",
      hsn: prod.hsn || "",
      costPrice: prod.costPrice !== undefined ? prod.costPrice : "",
      price: prod.price !== undefined ? prod.price : "",
      mrp: prod.mrp !== undefined ? prod.mrp : "",
      gstRate: prod.gstRate !== undefined ? prod.gstRate.toString() : "0",
      stock: prod.stock !== undefined ? prod.stock : "0",
      minStockAlert: prod.minStockAlert !== undefined ? prod.minStockAlert : "10",
      unit: prod.unit || "Piece",
    });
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

    const payload = {
      name: formData.name.trim(),
      category: formData.category.trim() || "General",
      barcode: formData.barcode.trim(),
      hsn: formData.hsn.trim(),
      costPrice: Number(formData.costPrice) || 0,
      price: Number(formData.price),
      mrp: Number(formData.mrp) || Number(formData.price),
      gstRate: Number(formData.gstRate) || 0,
      stock: Number(formData.stock) || 0,
      minStockAlert: Number(formData.minStockAlert) || 10,
      unit: formData.unit.trim() || "Piece",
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
                        <span className="text-[10px] text-slate-400 font-mono">
                          Unit: {p.unit || "Piece"}
                        </span>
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
                        ₹{Number(p.price || 0).toFixed(2)}
                        {p.mrp > p.price && (
                          <span className="block text-[10px] text-slate-400 line-through">
                            MRP ₹{p.mrp}
                          </span>
                        )}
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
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
                              <span>{p.stock}</span>
                              <span className="font-normal text-[9px]">{p.unit || "pcs"}</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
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
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingProduct ? "Edit Product Details" : "Add New Inventory Product"}
                </h2>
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
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Aashirvaad Shudh Chakki Atta 10kg"
                  className="input font-medium"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g. Grocery & Staples"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit of Measurement
                  </label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="input"
                  >
                    <option value="Piece">Piece / Pcs</option>
                    <option value="Packet">Packet</option>
                    <option value="Pouch">Pouch</option>
                    <option value="Kg">Kg (Kilogram)</option>
                    <option value="Gram">Gram</option>
                    <option value="Litre">Litre / L</option>
                    <option value="Pack">Pack</option>
                    <option value="Box">Box</option>
                    <option value="Meter">Meter</option>
                  </select>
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
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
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

              <div className="grid grid-cols-3 gap-3">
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
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="480"
                    className="input font-bold"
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
    </div>
  );
};

export default Inventory;
