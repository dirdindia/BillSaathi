import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../api";

const AuthContext = createContext(null);

export const DEFAULT_SHOP_SETTINGS = {
  // 1. Store Identity
  storeName: "BillSaathi Store",
  tagline: "Aapki Apni Vishwasu Dukaan",
  category: "Kirana & General Store",
  ownerName: "",
  phone: "",
  altPhone: "",
  email: "",
  address: "",
  city: "",
  state: "Uttar Pradesh",
  stateCode: "09",
  pincode: "",
  website: "",

  // 2. GST & Tax Compliance
  gstType: "regular", // regular, composition, unregistered
  gstin: "",
  pan: "",
  defaultGstRate: 18,
  taxType: "inclusive", // exclusive, inclusive
  showHsn: true,
  fssaiNumber: "",
  drugLicenseNumber: "",

  // 3. Printer & Slip Customization (Thermal + A4)
  defaultPrinterType: "thermal", // thermal, a4
  thermalPaperWidth: "80mm", // 80mm, 58mm
  thermalShowLogo: true,
  thermalShowQr: true,
  thermalShowCustomer: true,
  thermalCopies: 1,
  a4PageSize: "A4", // A4, A5
  a4ColorTheme: "emerald", // emerald, navy, slate, black
  a4ShowBank: true,
  a4ShowTaxBreakup: true,
  a4ShowHsnSummary: true,
  a4ShowSignature: true,
  invoicePrefix: "BS-",
  invoiceStartingNumber: 1001,
  headerNote: "",
  footerNote: "Thank you for shopping with us! Visit again. 🙏",
  termsAndConditions: "1. Goods once sold will not be taken back without bill.\n2. Interest @18% p.a. charged after due date.\n3. Subject to local jurisdiction.",
  thermalTerms: "* Goods once sold will not be exchanged without original bill.\n* Items can be exchanged within 7 days.\n* No cash refund.",
  thermalFooterNote: "Thank you! Please visit again. 🙏",
  a4Terms: "1. Goods once sold will not be taken back or exchanged without original invoice.\n2. Interest @18% per annum will be charged if payment is not cleared on presentation.\n3. Our responsibility ceases as soon as goods leave our premises.\n4. All disputes are subject to local city jurisdiction only.",
  a4FooterNote: "Thank you for your business! For any service or warranty assistance, please retain this invoice.",
  declaration: "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.",

  // 4. Digital Payments & Bank Account
  defaultPaymentMode: "cash", // cash, upi, card, credit
  upiId: "",
  upiName: "",
  bankName: "",
  bankAccountHolder: "",
  bankAccountNumber: "",
  bankIfsc: "",
  bankBranch: "",

  // 5. POS Billing Defaults
  enableScannerSound: true,
  allowCashierDiscount: true,
  maxCashierDiscount: 10,
  roundOffTotal: true,
  lowStockThreshold: 5,
  enableWholesale: false,
  customUnits: [],
};

export const AuthProvider = ({ children }) => {
  // Saved user and token
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("billsaathi_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("billsaathi_token") || "";
  });

  // Shop details (Store name, GSTIN, UPI ID, etc.)
  const [shopSettings, setShopSettings] = useState(() => {
    try {
      const savedSettings = localStorage.getItem("billsaathi_shop_settings");
      if (savedSettings) {
        return { ...DEFAULT_SHOP_SETTINGS, ...JSON.parse(savedSettings) };
      }
    } catch (e) {
      console.error(e);
    }
    return DEFAULT_SHOP_SETTINGS;
  });

  // Keep localStorage synced
  useEffect(() => {
    if (user) {
      localStorage.setItem("billsaathi_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("billsaathi_user");
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem("billsaathi_token", token);
    } else {
      localStorage.removeItem("billsaathi_token");
    }
  }, [token]);

  useEffect(() => {
    localStorage.setItem("billsaathi_shop_settings", JSON.stringify(shopSettings));
  }, [shopSettings]);

  // Fetch cloud settings from backend API on initial authentication
  useEffect(() => {
    const fetchCloudSettings = async () => {
      if (!token || !user?.shop) return;
      try {
        const res = await api.get("/shops/current");
        if (res.data?.shop) {
          const s = res.data.shop;
          const mapped = {
            ...s,
            storeName: s.name || s.storeName,
          };
          setShopSettings((prev) => ({ ...prev, ...mapped }));
        }
      } catch (err) {
        console.warn("Cloud settings sync notice:", err.message);
      }
    };
    fetchCloudSettings();
  }, [token, user?.shop]);

  // Update shop settings (syncs locally and saves to backend cloud)
  const updateShopSettings = async (newSettings) => {
    const merged = { ...shopSettings, ...newSettings };
    setShopSettings(merged);
    localStorage.setItem("billsaathi_shop_settings", JSON.stringify(merged));

    if (token && user?.shop) {
      try {
        const payload = {
          ...newSettings,
          name: newSettings.storeName || newSettings.name,
        };
        await api.put("/shops/current", payload);
      } catch (err) {
        console.warn("Could not sync settings to cloud database:", err.message);
      }
    }
  };

  /**
   * Login as Shop Owner (Admin HQ) via dynamic Axios API
   */
  const loginOwner = async ({ identifier, password }) => {
    try {
      const response = await api.post("/auth/login", {
        identifier: identifier.trim(),
        password,
      });

      if (response.data && response.data.token) {
        const userData = {
          id: response.data.user?.id || response.data.user?._id,
          name: response.data.user?.name || "Shop Owner",
          businessName: response.data.user?.businessName || shopSettings.storeName,
          phone: response.data.user?.phone || identifier,
          email: response.data.user?.email || "",
          role: response.data.user?.role || "admin",
          shop: response.data.user?.shop,
        };
        if (response.data.user?.businessName) {
          setShopSettings((prev) => ({
            ...prev,
            storeName: response.data.user.businessName,
            ownerName: response.data.user.name || prev.ownerName,
            phone: response.data.user.phone || prev.phone,
            email: response.data.user.email || prev.email,
            gstin: response.data.user.gstin || prev.gstin,
          }));
        }
        setUser(userData);
        setToken(response.data.token);
        return { success: true, user: userData };
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error(err.message || "Cannot connect to API server.");
    }
  };

  /**
   * Login as Staff via ID/Mobile/Email & Password (SaaS Standard)
   */
  const loginStaff = async ({ identifier, password }) => {
    try {
      const response = await api.post("/auth/staff-login", {
        identifier: identifier.trim(),
        password,
      });

      if (response.data && response.data.token) {
        const staffUser = {
          id: response.data.user?.id || response.data.user?._id,
          name: response.data.user?.name || "Staff Member",
          businessName: response.data.user?.businessName || shopSettings.storeName,
          phone: response.data.user?.phone || identifier,
          email: response.data.user?.email || "",
          role: "staff",
          staffRole: response.data.user?.staffRole || "Cashier",
          canDiscount: Boolean(response.data.user?.canDiscount),
          canDeleteBill: Boolean(response.data.user?.canDeleteBill),
          shop: response.data.user?.shop,
        };
        setUser(staffUser);
        setToken(response.data.token);
        return { success: true, user: staffUser };
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error(err.message || "Cannot connect to API server.");
    }
  };

  /**
   * Logout
   */
  const logout = () => {
    setUser(null);
    setToken("");
    localStorage.removeItem("billsaathi_user");
    localStorage.removeItem("billsaathi_token");
    localStorage.removeItem("userpanel_token");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isOwner: user?.role === "owner" || user?.role === "admin",
        isStaff: user?.role === "staff" || user?.role === "cashier",
        shopSettings,
        updateShopSettings,
        loginOwner,
        loginStaff,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;
