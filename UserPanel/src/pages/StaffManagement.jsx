import React, { useState, useEffect, useMemo } from "react";
import {
  Users,
  Plus,
  ShieldCheck,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  XCircle,
  X,
  Phone,
  Mail,
  Edit3,
  Copy,
  Check,
  Search,
  Key,
  Sparkles,
  ShieldAlert,
  UserX,
  RefreshCw,
} from "lucide-react";
import { useAlert } from "../context/AlertContext";
import { useAuth } from "../context/AuthContext";
import api from "../api";

const STAFF_ROLES = [
  "Cashier",
  "Billing Operator",
  "Store Manager",
  "Sales Assistant",
  "Accountant",
];

export const StaffManagement = () => {
  const { alert } = useAlert();
  const { user: currentUser } = useAuth();

  // State
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null); // null = Add, object = Edit

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    staffRole: "Cashier",
    canDiscount: false,
    canDeleteBill: false,
    isActive: true,
  });

  // Fetch staff from Backend API
  const loadStaff = async () => {
    try {
      setLoading(true);
      const res = await api.get("/staff");
      if (res.data && Array.isArray(res.data.staff)) {
        setStaffList(res.data.staff);
      } else {
        setStaffList([]);
      }
    } catch (err) {
      console.error("Could not load staff list:", err);
      alert.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to load staff list from server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  // Password visibility toggle per staff member
  const togglePasswordVisibility = (id) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Copy staff login credentials to clipboard
  const handleCopyCredentials = (staff) => {
    const credText = `BillSaathi Staff Login:\nMobile (Login ID): ${staff.phone}\nPassword: ${staff.plainPassword || "******"}\nRole: ${staff.staffRole || "Cashier"}`;
    navigator.clipboard.writeText(credText);
    setCopiedId(staff._id || staff.id);
    alert.success(`Login credentials for "${staff.name}" copied to clipboard!`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Generate a friendly 6-character random password
  const generateRandomPassword = () => {
    const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
    let pass = "";
    for (let i = 0; i < 6; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, password: pass }));
  };

  // Open modal in "Add New Staff" mode
  const handleOpenAdd = () => {
    setEditingStaff(null);
    setFormData({
      name: "",
      phone: "",
      email: "",
      password: "staff" + Math.floor(1000 + Math.random() * 9000),
      staffRole: "Cashier",
      canDiscount: false,
      canDeleteBill: false,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  // Open modal in "Edit Staff" mode
  const handleOpenEdit = (staff) => {
    setEditingStaff(staff);
    setFormData({
      name: staff.name || "",
      phone: staff.phone || "",
      email: staff.email && !staff.email.endsWith("@staff.local") ? staff.email : "",
      password: staff.plainPassword || "",
      staffRole: staff.staffRole || "Cashier",
      canDiscount: Boolean(staff.canDiscount),
      canDeleteBill: Boolean(staff.canDeleteBill),
      isActive: staff.isActive !== false,
    });
    setIsModalOpen(true);
  };

  // Save staff (Create or Update)
  const handleSaveStaff = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert.warning("Please enter staff member's full name.");
      return;
    }

    const cleanPhone = String(formData.phone || "").replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      alert.warning("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!editingStaff && (!formData.password || formData.password.length < 4)) {
      alert.warning("Password must be at least 4 characters long.");
      return;
    }

    try {
      setSubmitting(true);

      if (editingStaff) {
        // Edit existing staff
        const staffId = editingStaff._id || editingStaff.id;
        const payload = {
          name: formData.name.trim(),
          phone: cleanPhone,
          email: formData.email.trim(),
          staffRole: formData.staffRole,
          canDiscount: formData.canDiscount,
          canDeleteBill: formData.canDeleteBill,
          isActive: formData.isActive,
        };

        // Only send password if updated
        if (formData.password && formData.password.trim().length >= 4) {
          payload.password = formData.password.trim();
        }

        const res = await api.put(`/staff/${staffId}`, payload);
        alert.success(res.data?.message || `Staff "${formData.name}" updated successfully!`);
      } else {
        // Add new staff
        const payload = {
          name: formData.name.trim(),
          phone: cleanPhone,
          email: formData.email.trim(),
          password: formData.password.trim(),
          staffRole: formData.staffRole,
          canDiscount: formData.canDiscount,
          canDeleteBill: formData.canDeleteBill,
        };

        const res = await api.post("/staff", payload);
        alert.success(
          res.data?.message ||
            `Staff account for "${formData.name}" created! Login ID: ${cleanPhone}`
        );
      }

      setIsModalOpen(false);
      setEditingStaff(null);
      await loadStaff();
    } catch (err) {
      console.error("Save staff error:", err);
      alert.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to save staff member. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle active login status
  const handleToggleActiveStatus = async (staff) => {
    const staffId = staff._id || staff.id;
    try {
      const res = await api.patch(`/staff/${staffId}/status`);
      const updatedStatus = res.data?.isActive;

      setStaffList((prev) =>
        prev.map((s) =>
          (s._id || s.id) === staffId
            ? { ...s, isActive: updatedStatus !== undefined ? updatedStatus : !s.isActive }
            : s
        )
      );

      alert.info(
        res.data?.message ||
          `Login access for "${staff.name}" is now ${updatedStatus ? "Active" : "Disabled"}.`
      );
    } catch (err) {
      console.error("Toggle status error:", err);
      alert.error(err.response?.data?.message || "Failed to update staff status.");
    }
  };

  // Delete staff member permanently
  const handleDeleteStaff = async (staff) => {
    const staffId = staff._id || staff.id;
    const confirmed = await alert.confirm(
      `Are you sure you want to remove staff member "${staff.name}"?\nTheir counter POS login access will be revoked immediately.`,
      "Delete Staff Member"
    );

    if (!confirmed) return;

    try {
      const res = await api.delete(`/staff/${staffId}`);
      setStaffList((prev) => prev.filter((s) => (s._id || s.id) !== staffId));
      alert.success(res.data?.message || `Staff member "${staff.name}" removed successfully.`);
    } catch (err) {
      console.error("Delete staff error:", err);
      alert.error(err.response?.data?.message || "Failed to delete staff member.");
    }
  };

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.phone?.includes(q) ||
        s.staffRole?.toLowerCase().includes(q);

      const matchesRole = filterRole === "all" || s.staffRole === filterRole;

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && s.isActive !== false) ||
        (filterStatus === "disabled" && s.isActive === false);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [staffList, searchQuery, filterRole, filterStatus]);

  // Statistics
  const totalStaff = staffList.length;
  const activeStaff = staffList.filter((s) => s.isActive !== false).length;
  const disabledStaff = staffList.filter((s) => s.isActive === false).length;

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-white/10">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Users size={22} />
            </div>
            <span>Staff & Counter Team</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Create staff accounts, set login passwords, and manage permissions for counter billing
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadStaff}
            title="Refresh List"
            className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <RefreshCw size={16} className={loading ? "animate-spin text-emerald-500" : ""} />
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="btn-primary text-xs sm:text-sm py-2.5 px-4 flex items-center gap-2 shadow-lg shadow-emerald-500/20 whitespace-nowrap"
          >
            <Plus size={16} />
            <span>Add New Staff</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Staff</p>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{totalStaff}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <CheckCircle size={20} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Active Counters</p>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{activeStaff}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex items-center gap-3 col-span-2 sm:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
            <UserX size={20} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Disabled Access</p>
            <p className="text-lg font-bold text-rose-600 dark:text-rose-400">{disabledStaff}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by name, phone or role..."
            className="input pl-10 text-xs py-2 w-full"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="input text-xs py-2 px-3 flex-1 sm:flex-initial sm:w-36"
          >
            <option value="all">All Roles</option>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input text-xs py-2 px-3 flex-1 sm:flex-initial sm:w-36"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="disabled">Disabled Only</option>
          </select>
        </div>
      </div>

      {/* Staff Grid Cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="p-5 rounded-3xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 animate-pulse space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="w-2/3 h-4 bg-slate-200 dark:bg-white/10 rounded" />
                  <div className="w-1/2 h-3 bg-slate-200 dark:bg-white/10 rounded" />
                </div>
              </div>
              <div className="h-20 bg-slate-100 dark:bg-white/5 rounded-2xl" />
              <div className="h-8 bg-slate-200 dark:bg-white/10 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-obsidian-900 border border-dashed border-slate-200 dark:border-white/10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
            <Users size={28} />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            {searchQuery || filterRole !== "all" || filterStatus !== "all"
              ? "No staff members match your filter"
              : "No Staff Members Added Yet"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {searchQuery || filterRole !== "all" || filterStatus !== "all"
              ? "Try adjusting your search terms or clearing role/status filters."
              : "Add cashier and counter team members so they can log into the POS terminal with their mobile number and password."}
          </p>
          <button
            type="button"
            onClick={
              searchQuery || filterRole !== "all" || filterStatus !== "all"
                ? () => {
                    setSearchQuery("");
                    setFilterRole("all");
                    setFilterStatus("all");
                  }
                : handleOpenAdd
            }
            className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5"
          >
            {searchQuery || filterRole !== "all" || filterStatus !== "all" ? (
              <span>Reset Filters</span>
            ) : (
              <>
                <Plus size={14} />
                <span>Add Your First Staff Member</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStaff.map((staff) => {
            const staffId = staff._id || staff.id;
            const isPasswordVisible = visiblePasswords[staffId];
            const isCopied = copiedId === staffId;
            const isActive = staff.isActive !== false;

            return (
              <div
                key={staffId}
                className={`p-5 rounded-3xl border transition-all shadow-sm flex flex-col justify-between ${
                  isActive
                    ? "bg-white dark:bg-obsidian-900 border-slate-200 dark:border-white/10 hover:shadow-md hover:border-emerald-500/40"
                    : "bg-slate-50 dark:bg-white/[0.02] border-slate-200/50 dark:border-white/5 opacity-70"
                }`}
              >
                <div>
                  {/* Top Row: Name, Avatar, Status & Role */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center font-bold text-base shadow-md shadow-emerald-500/20 shrink-0">
                        {staff.name ? staff.name.charAt(0).toUpperCase() : "S"}
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                          {staff.name}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                            {staff.staffRole || "Cashier"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                        isActive
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                      }`}
                    >
                      {isActive ? "Active" : "Disabled"}
                    </span>
                  </div>

                  {/* Credentials & Details Card */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 space-y-2.5 text-xs">
                    {/* Mobile / Login ID */}
                    <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Phone size={12} className="text-emerald-500" />
                        <span>Login ID (Phone):</span>
                      </span>
                      <span className="font-semibold font-mono tracking-wider text-slate-800 dark:text-slate-100">
                        {staff.phone}
                      </span>
                    </div>

                    {/* Email (if specified) */}
                    {staff.email && !staff.email.endsWith("@staff.local") && (
                      <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Mail size={12} className="text-slate-400" />
                          <span>Email:</span>
                        </span>
                        <span className="text-[11px] font-medium truncate max-w-[170px]" title={staff.email}>
                          {staff.email}
                        </span>
                      </div>
                    )}

                    {/* Password Section */}
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200/60 dark:border-white/5">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Lock size={12} className="text-emerald-500" />
                        <span>Counter Password:</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          {isPasswordVisible
                            ? staff.plainPassword || "******"
                            : "••••••••"}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility(staffId)}
                          title={isPasswordVisible ? "Hide password" : "Show password"}
                          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
                        >
                          {isPasswordVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </div>

                    {/* Permissions summary */}
                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-200/40 dark:border-white/5 text-slate-400">
                      <span>Permissions:</span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            staff.canDiscount
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-slate-200/60 dark:bg-white/5 text-slate-400"
                          }`}
                        >
                          {staff.canDiscount ? "Discount ✓" : "No Discount"}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            staff.canDeleteBill
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : "bg-slate-200/60 dark:bg-white/5 text-slate-400"
                          }`}
                        >
                          {staff.canDeleteBill ? "Delete Bill ✓" : "No Delete"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="pt-3.5 mt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-1.5">
                    {/* Copy Credentials */}
                    <button
                      type="button"
                      onClick={() => handleCopyCredentials(staff)}
                      title="Copy Login Credentials"
                      className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-emerald-500 hover:border-emerald-500/30 transition flex items-center gap-1 text-[11px]"
                    >
                      {isCopied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                      <span className="hidden sm:inline">{isCopied ? "Copied" : "Copy"}</span>
                    </button>

                    {/* Toggle Access Status */}
                    <button
                      type="button"
                      onClick={() => handleToggleActiveStatus(staff)}
                      className={`text-[11px] font-medium py-1.5 px-2.5 rounded-xl border transition ${
                        isActive
                          ? "border-amber-200 dark:border-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                          : "border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10"
                      }`}
                    >
                      {isActive ? "Disable" : "Enable"}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {/* Edit Staff */}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(staff)}
                      title="Edit Staff"
                      className="p-2 rounded-xl text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 transition"
                    >
                      <Edit3 size={15} />
                    </button>

                    {/* Delete Staff */}
                    <button
                      type="button"
                      onClick={() => handleDeleteStaff(staff)}
                      title="Delete Staff"
                      className="p-2 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 max-w-lg w-full shadow-2xl my-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                  {editingStaff ? <Edit3 size={18} /> : <Plus size={18} />}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {editingStaff ? `Edit Staff: ${editingStaff.name}` : "Add New Staff Member"}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {editingStaff
                      ? "Update counter staff details and permissions"
                      : "Create POS counter login credentials"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingStaff(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveStaff} className="space-y-4 text-xs">
              {/* Full Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Staff Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                    className="input w-full"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Role / Designation
                  </label>
                  <select
                    value={formData.staffRole}
                    onChange={(e) => setFormData({ ...formData, staffRole: e.target.value })}
                    className="input w-full"
                  >
                    {STAFF_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Mobile Number (Login ID) & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mobile Number (Login ID) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          phone: e.target.value.replace(/\D/g, ""),
                        })
                      }
                      placeholder="10-digit mobile"
                      className="input pl-11 w-full font-mono"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">Staff will use this number to login</p>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email ID (Optional)
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="staff@store.com"
                    className="input w-full"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    {editingStaff ? "Reset Password (leave empty to keep current)" : "Login Password *"}
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-[11px] text-emerald-500 hover:text-emerald-600 flex items-center gap-1 font-semibold"
                  >
                    <Sparkles size={12} />
                    <span>Generate Random</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required={!editingStaff}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={
                      editingStaff
                        ? "Enter new password to reset (min 4 chars)"
                        : "Enter staff login password"
                    }
                    className="input w-full font-mono tracking-wider"
                  />
                  <Key size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              {/* Permissions Checkboxes */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 space-y-2.5">
                <p className="font-bold text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  <span>Staff Permissions & Restrictions</span>
                </p>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.canDiscount}
                    onChange={(e) => setFormData({ ...formData, canDiscount: e.target.checked })}
                    className="w-4 h-4 mt-0.5 rounded text-emerald-500 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Allow Custom Discounts
                    </span>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Staff can apply manual percentage or flat discounts while making bills
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.canDeleteBill}
                    onChange={(e) => setFormData({ ...formData, canDeleteBill: e.target.checked })}
                    className="w-4 h-4 mt-0.5 rounded text-emerald-500 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Allow Bill Deletion / Void
                    </span>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Staff can cancel or permanently delete bills from sales records
                    </p>
                  </div>
                </label>

                {editingStaff && (
                  <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1 border-t border-slate-200/40 dark:border-white/5">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 mt-0.5 rounded text-emerald-500 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Login Access Active
                      </span>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Uncheck to immediately block this staff member from logging into counter POS
                      </p>
                    </div>
                  </label>
                )}
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex gap-2.5 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingStaff(null);
                  }}
                  className="btn flex-1 py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary flex-1 py-2.5 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : editingStaff ? (
                    <span>Update Staff</span>
                  ) : (
                    <span>Create Staff Account</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffManagement;
