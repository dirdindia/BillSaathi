import React, { useState, useEffect, useCallback } from "react";
import {
  Gift,
  Tag,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Sparkles,
  TrendingUp,
  Percent,
  IndianRupee,
  RefreshCw,
  Clock,
  AlertCircle,
  HelpCircle,
  Zap,
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import api from "../api";

export const Offers = () => {
  const { alert } = useAlert();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    code: "",
    description: "",
    discountType: "flat", // "flat", "percentage", "free_gift"
    discountValue: "100",
    maxDiscount: "",
    minBillAmount: "1000",
    freeGift: "",
    isActive: true,
  });

  // Fetch all store offers
  const fetchOffers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/offers");
      if (res.data?.success) {
        setOffers(res.data.offers || []);
      }
    } catch (err) {
      console.error("Fetch offers error:", err);
      alert.error("Failed to load offers from server");
    } finally {
      setLoading(false);
    }
  }, [alert]);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingOffer(null);
    setFormData({
      title: "",
      code: "",
      description: "",
      discountType: "flat",
      discountValue: "100",
      maxDiscount: "",
      minBillAmount: "1000",
      freeGift: "",
      isActive: true,
    });
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (offer) => {
    setEditingOffer(offer);
    setFormData({
      title: offer.title || "",
      code: offer.code || "",
      description: offer.description || "",
      discountType: offer.discountType || "flat",
      discountValue: offer.discountValue !== undefined ? String(offer.discountValue) : "",
      maxDiscount: offer.maxDiscount ? String(offer.maxDiscount) : "",
      minBillAmount: offer.minBillAmount !== undefined ? String(offer.minBillAmount) : "0",
      freeGift: offer.freeGift || "",
      isActive: offer.isActive !== undefined ? offer.isActive : true,
    });
    setIsModalOpen(true);
  };

  // Apply quick pre-made templates
  const handleApplyTemplate = (type) => {
    if (type === "flat100") {
      setFormData((prev) => ({
        ...prev,
        title: "Flat ₹100 OFF on ₹1,000",
        code: "SAVE100",
        discountType: "flat",
        discountValue: "100",
        minBillAmount: "1000",
        freeGift: "",
        description: "Get instant ₹100 discount on total bill of ₹1000 or more",
      }));
    } else if (type === "percent10") {
      setFormData((prev) => ({
        ...prev,
        title: "10% Super Saver",
        code: "SAVE10",
        discountType: "percentage",
        discountValue: "10",
        maxDiscount: "250",
        minBillAmount: "500",
        freeGift: "",
        description: "Get 10% discount on orders above ₹500 (Max savings ₹250)",
      }));
    } else if (type === "freegift") {
      setFormData((prev) => ({
        ...prev,
        title: "Free Gift on ₹2,000+",
        code: "GIFT2000",
        discountType: "free_gift",
        discountValue: "0",
        minBillAmount: "2000",
        freeGift: "Stainless Steel Water Bottle",
        description: "Complimentary premium gift with every order over ₹2000",
      }));
    } else if (type === "festive") {
      setFormData((prev) => ({
        ...prev,
        title: "Festive Dhamaka ₹250 OFF",
        code: "FESTIVE250",
        discountType: "flat",
        discountValue: "250",
        minBillAmount: "2500",
        freeGift: "Festive Sweets Box",
        description: "Flat ₹250 instant discount + free gift on bills above ₹2500",
      }));
    }
  };

  // Save (Create or Update)
  const handleSaveOffer = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert.warning("Please enter an offer title");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      code: formData.code.trim().toUpperCase(),
      description: formData.description.trim(),
      discountType: formData.discountType,
      discountValue: Number(formData.discountValue) || 0,
      maxDiscount: Number(formData.maxDiscount) || 0,
      minBillAmount: Number(formData.minBillAmount) || 0,
      freeGift: formData.freeGift.trim(),
      isActive: Boolean(formData.isActive),
    };

    try {
      setSubmitting(true);
      if (editingOffer) {
        const res = await api.put(`/offers/${editingOffer._id}`, payload);
        alert.success(res.data.message || "Offer updated successfully!");
      } else {
        const res = await api.post("/offers", payload);
        alert.success(res.data.message || "New offer created successfully!");
      }

      setIsModalOpen(false);
      fetchOffers();
    } catch (err) {
      console.error("Save offer error:", err);
      alert.error(err.response?.data?.message || "Failed to save offer");
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle active status
  const handleToggleStatus = async (offer) => {
    try {
      const res = await api.patch(`/offers/${offer._id}/toggle`);
      alert.info(res.data.message || `Offer status updated`);
      setOffers((prev) =>
        prev.map((o) => (o._id === offer._id ? { ...o, isActive: res.data.isActive } : o))
      );
    } catch (err) {
      console.error("Toggle error:", err);
      alert.error("Failed to change offer status");
    }
  };

  // Delete Offer
  const handleDeleteOffer = async (offer) => {
    const confirm = await alert.confirm(
      `Are you sure you want to delete offer "${offer.title}"?`,
      "Delete Offer"
    );
    if (!confirm) return;

    try {
      await api.delete(`/offers/${offer._id}`);
      alert.success(`Offer "${offer.title}" deleted`);
      setOffers((prev) => prev.filter((o) => o._id !== offer._id));
    } catch (err) {
      console.error("Delete offer error:", err);
      alert.error("Failed to delete offer");
    }
  };

  const activeCount = offers.filter((o) => o.isActive).length;
  const giftOffersCount = offers.filter((o) => o.freeGift || o.discountType === "free_gift").length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-gradient-to-tr from-amber-500/20 to-orange-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <Gift size={22} className="stroke-[2.2]" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Offers & Promotional Schemes
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create threshold discounts (e.g. ₹100 Off on ₹1,000) & free gift schemes. Cashiers can apply them with 1-click at POS.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchOffers}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-obsidian-900 text-slate-600 dark:text-slate-300 hover:text-emerald-500 transition shadow-sm"
            title="Refresh Offers"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-emerald-500" : ""} />
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-primary text-xs sm:text-sm py-2 px-4 flex items-center gap-2 shadow-lg shadow-emerald-500/20 font-bold whitespace-nowrap"
          >
            <Plus size={16} className="shrink-0" />
            <span>Create New Offer</span>
          </button>
        </div>
      </div>

      {/* KPI Highlight Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Active Offers
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {activeCount}{" "}
              <span className="text-xs font-normal text-slate-400">/ {offers.length} Total</span>
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Gift size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Free Gift Schemes
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {giftOffersCount}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <IndianRupee size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Flat Cash Discounts
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {offers.filter((o) => o.discountType === "flat").length}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200/80 dark:border-white/10 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Percent size={20} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Percentage Deals
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white">
              {offers.filter((o) => o.discountType === "percentage").length}
            </p>
          </div>
        </div>
      </div>

      {/* Offers List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Store Promotional Schemes</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/5 text-slate-500 font-mono">
              {offers.length}
            </span>
          </h2>
          <span className="text-xs text-slate-400">
            Enabled offers appear automatically in POS counter when bill threshold is met
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2 bg-white dark:bg-obsidian-900 rounded-2xl border border-slate-200 dark:border-white/10">
            <RefreshCw size={24} className="animate-spin text-emerald-500" />
            <p className="text-sm">Loading store offers & schemes...</p>
          </div>
        ) : offers.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-obsidian-900 rounded-2xl border border-dashed border-slate-300 dark:border-white/10 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Gift size={28} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                No Store Offers Configured Yet
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                Reward your loyal customers! Create attractive offers like "Flat ₹100 Off on ₹1,000" or "Free Steel Bottle on ₹2,000+".
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Plus size={16} />
              <span>Create Your First Offer</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {offers.map((offer) => {
              const isGift = Boolean(offer.freeGift || offer.discountType === "free_gift");

              return (
                <div
                  key={offer._id}
                  className={`p-4 rounded-2xl border transition-all relative flex flex-col justify-between ${
                    offer.isActive
                      ? "bg-white dark:bg-obsidian-900 border-slate-200/90 dark:border-white/10 shadow-sm hover:shadow-md hover:border-emerald-500/40"
                      : "bg-slate-50/60 dark:bg-white/[0.02] border-slate-200/40 dark:border-white/5 opacity-60"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Top Row: Type Badge + Active Toggle */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {offer.discountType === "flat" && (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                            <IndianRupee size={10} /> Flat ₹{offer.discountValue} OFF
                          </span>
                        )}
                        {offer.discountType === "percentage" && (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center gap-1">
                            <Percent size={10} /> {offer.discountValue}% OFF
                            {offer.maxDiscount > 0 && ` (Max ₹${offer.maxDiscount})`}
                          </span>
                        )}
                        {offer.discountType === "free_gift" && (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
                            <Gift size={10} /> Free Gift Scheme
                          </span>
                        )}

                        {offer.code && (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                            {offer.code}
                          </span>
                        )}
                      </div>

                      {/* Active Status Pill Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(offer)}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition flex items-center gap-1 ${
                          offer.isActive
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                            : "bg-slate-200 dark:bg-white/10 text-slate-500 border-slate-300 dark:border-white/10"
                        }`}
                        title="Click to toggle offer on / off"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            offer.isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                          }`}
                        />
                        <span>{offer.isActive ? "Live in POS" : "Disabled"}</span>
                      </button>
                    </div>

                    {/* Title */}
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {offer.title}
                      </h3>
                      {offer.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {offer.description}
                        </p>
                      )}
                    </div>

                    {/* Minimum Order Qualifier Badge */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 font-medium text-[11px]">
                          <Zap size={12} className="text-amber-500" /> Unlock Condition:
                        </span>
                        <span className="font-extrabold text-slate-900 dark:text-white font-mono text-[11px]">
                          Min. Bill ₹{offer.minBillAmount || 0}
                        </span>
                      </div>

                      {offer.freeGift && (
                        <div className="pt-1 border-t border-slate-200/50 dark:border-white/5 flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                          <Gift size={12} className="shrink-0" />
                          <span className="truncate">Gift: {offer.freeGift}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      Added {new Date(offer.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(offer)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-500/10 transition"
                        title="Edit Offer"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOffer(offer)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition"
                        title="Delete Offer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Offer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg shadow-2xl my-4 sm:my-8 flex flex-col max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-4rem)] overflow-hidden">
            {/* Header - Sticky Top */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between shrink-0 bg-white dark:bg-obsidian-900">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Gift size={18} />
                </span>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    {editingOffer ? "Edit Promotional Offer" : "Create New Store Offer"}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Set minimum bill threshold and discount / free gift benefit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveOffer} className="flex flex-col flex-1 overflow-hidden min-h-0">
              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 text-xs">
                {/* Quick Templates Bar (For New Offers) */}
                {!editingOffer && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles size={11} /> 1-Click Fast Templates:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApplyTemplate("flat100")}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-obsidian-950 border border-amber-500/30 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 transition shadow-xs"
                      >
                        🏷️ ₹100 Off on ₹1,000
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyTemplate("percent10")}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-obsidian-950 border border-purple-500/30 text-purple-800 dark:text-purple-300 hover:bg-purple-500/20 transition shadow-xs"
                      >
                        📊 10% Off on ₹500
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyTemplate("freegift")}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-obsidian-950 border border-blue-500/30 text-blue-800 dark:text-blue-300 hover:bg-blue-500/20 transition shadow-xs"
                      >
                        🎁 Free Gift on ₹2,000+
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyTemplate("festive")}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-obsidian-950 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 transition shadow-xs"
                      >
                        ✨ Festive ₹250 Off
                      </button>
                    </div>
                  </div>
                )}

                {/* Offer Title & Code */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Offer Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. Flat ₹100 OFF on ₹1,000"
                      className="input font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Coupon Code
                    </label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. SAVE100"
                      className="input font-mono uppercase font-bold"
                    />
                  </div>
                </div>

                {/* Offer Type Selector */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Offer Benefit Type *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, discountType: "flat" })}
                      className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                        formData.discountType === "flat"
                          ? "bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold shadow-xs"
                          : "bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                      }`}
                    >
                      <IndianRupee size={16} />
                      <span className="text-[11px]">Flat Cash (₹)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, discountType: "percentage" })}
                      className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                        formData.discountType === "percentage"
                          ? "bg-purple-500/10 border-purple-500 text-purple-600 dark:text-purple-400 font-bold shadow-xs"
                          : "bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                      }`}
                    >
                      <Percent size={16} />
                      <span className="text-[11px]">Percentage (%)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, discountType: "free_gift" })}
                      className={`p-2.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                        formData.discountType === "free_gift"
                          ? "bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400 font-bold shadow-xs"
                          : "bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                      }`}
                    >
                      <Gift size={16} />
                      <span className="text-[11px]">Free Gift Scheme</span>
                    </button>
                  </div>
                </div>

                {/* Discount Value & Max Discount */}
                {formData.discountType !== "free_gift" && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {formData.discountType === "flat" ? "Discount Amount (₹) *" : "Discount Percent (%) *"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={formData.discountValue}
                        onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                        placeholder={formData.discountType === "flat" ? "100" : "10"}
                        className="input font-bold"
                      />
                    </div>

                    {formData.discountType === "percentage" && (
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Max Cap (₹) (Optional)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.maxDiscount}
                          onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                          placeholder="e.g. 250"
                          className="input"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Minimum Bill Threshold (THE CORE CONDITION) */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 space-y-1">
                  <label className="block font-bold text-slate-900 dark:text-white">
                    Minimum Bill Amount Threshold (₹) *
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        required
                        value={formData.minBillAmount}
                        onChange={(e) => setFormData({ ...formData, minBillAmount: e.target.value })}
                        placeholder="1000"
                        className="input pl-7 font-mono font-bold text-sm"
                      />
                    </div>
                    <span className="text-[11px] text-slate-400">or higher</span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    This offer unlocks in the POS counter only when the customer's cart total reaches at least this amount.
                  </p>
                </div>

                {/* Attached Free Gift Note */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Free Gift Attached (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.freeGift}
                    onChange={(e) => setFormData({ ...formData, freeGift: e.target.value })}
                    placeholder="e.g. Free Stainless Steel Water Bottle, Free 1kg Sugar"
                    className="input"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Terms / Description (Prints on Invoice)
                  </label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="e.g. Valid on all grocery items above ₹1000"
                    className="input"
                  />
                </div>

                {/* Active Toggle Switch */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                      Enable Offer for POS Counter
                    </p>
                    <p className="text-[10px] text-slate-400">
                      When active, cashiers can immediately apply this deal at checkout.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Modal Sticky Footer */}
              <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-obsidian-950/50 shrink-0 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="btn flex-1 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex-1 py-2 text-xs font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                >
                  {submitting && <RefreshCw size={13} className="animate-spin" />}
                  <span>{editingOffer ? "Save Changes" : "Create Offer"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Offers;

