import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  Barcode,
  Plus,
  Minus,
  Trash2,
  Printer,
  QrCode,
  DollarSign,
  CreditCard,
  BookOpen,
  User,
  Phone,
  RefreshCw,
  ShoppingBag,
  Package,
  ChevronLeft,
  ChevronRight,
  FileText,
  Receipt,
  Store,
  ShieldCheck,
  PauseCircle,
  PlayCircle,
  Clock,
  Sparkles,
  X,
  Gift,
  Tag,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Info,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";
import BillReceiptModal from "../components/BillReceiptModal";
import api from "../api";
import {
  getCategoryConfig,
  getItemAttributeTag,
  getStoreProfile,
  CATEGORY_TYPES,
} from "../utils/categoryHelpers";

// Units where quantities can be fractional / decimal (e.g. 1.5 kg, 0.25 kg, 2.5 L, 0.5 brass)
const LOOSE_UNITS = [
  "kg",
  "gram",
  "gm",
  "g",
  "litre",
  "liter",
  "ltr",
  "l",
  "ml",
  "meter",
  "mtr",
  "m",
  "quintal",
  "ton",
  "dozen",
  "brass",
  "cft",
  "cubic feet",
  "sqft",
  "sq.ft",
  "square feet",
  "feet",
  "rft",
  "bag",
  "bundle",
  "coil",
  "roll",
  "length",
  "sheet",
];

const isLooseUnit = (unit) => {
  if (!unit) return false;
  const u = String(unit).toLowerCase().trim();
  return LOOSE_UNITS.some((lu) => u === lu || u.startsWith(lu));
};

export const PosCounter = () => {
  const { user, shopSettings } = useAuth();
  const { alert } = useAlert();
  const searchInputRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Server-Side Paginated Products (Strict Limit: 10)
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  // Pagination State (Always 10 items per page)
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // Category Configuration
  const catConfig = React.useMemo(
    () => getCategoryConfig(shopSettings?.category),
    [shopSettings?.category]
  );
  const storeProfile = React.useMemo(
    () => getStoreProfile(shopSettings),
    [shopSettings]
  );

  // Filters & Search
  const [categories, setCategories] = useState(["All"]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Cart State
  const [cart, setCart] = useState([]);

  // Billing Mode: 'retail' (खुदरा) vs 'wholesale' (थोक)
  const [billingMode, setBillingMode] = useState(() => {
    const prof = getStoreProfile(shopSettings);
    return prof.type === CATEGORY_TYPES.WHOLESALE ? "wholesale" : "retail";
  });

  // Customer Details & Category-Specific Attributes
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerGstin, setCustomerGstin] = useState("");
  const [customerCompanyName, setCustomerCompanyName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerCreditDays, setCustomerCreditDays] = useState(0);
  const [poNumber, setPoNumber] = useState("");
  const [lrBiltyNumber, setLrBiltyNumber] = useState("");
  const [ewayBillNumber, setEwayBillNumber] = useState("");
  const [destination, setDestination] = useState("");
  const [showWholesaleFields, setShowWholesaleFields] = useState(false);
  const [doctorName, setDoctorName] = useState("");
  const [patientName, setPatientName] = useState("");
  const [transporterName, setTransporterName] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");

  // Customer Khata Lookup & Auto-Suggest
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [activeCustomerKhata, setActiveCustomerKhata] = useState(null);
  const customerSearchTimeoutRef = useRef(null);

  // Credit Limit Exceeded & Repeat Udhar Alert Modal
  const [creditAlertModal, setCreditAlertModal] = useState({
    isOpen: false,
    type: "EXCEEDED", // "EXCEEDED" or "OLD_UDHAR"
    customerName: "",
    customerPhone: "",
    creditLimit: 0,
    oldBalance: 0,
    billAmount: 0,
    newBalance: 0,
    exceededBy: 0,
  });

  const searchCustomerKhata = (val) => {
    if (!val || val.trim().length < 3) {
      setCustomerSuggestions([]);
      setShowCustomerSuggestions(false);
      return;
    }
    if (customerSearchTimeoutRef.current) {
      clearTimeout(customerSearchTimeoutRef.current);
    }
    customerSearchTimeoutRef.current = setTimeout(async () => {
      try {
        const cleanDigits = val.trim().replace(/\D/g, "");
        const res = await api.get(
          `/customers/search?q=${encodeURIComponent(val.trim())}`
        );
        if (res.data?.customers && res.data.customers.length > 0) {
          setCustomerSuggestions(res.data.customers);
          setShowCustomerSuggestions(true);

          // If exact 10-digit phone match, auto-link khata
          if (cleanDigits.length === 10) {
            const exact = res.data.customers.find(
              (c) =>
                c.phone.replace(/\D/g, "") === cleanDigits ||
                c.phone.replace(/\D/g, "").endsWith(cleanDigits)
            );
            if (exact) {
              setActiveCustomerKhata(exact);
              if (!customerName || customerName.trim() === "Walk-in Customer") {
                setCustomerName(exact.name);
              }
              if (exact.gstin && !customerGstin) {
                setCustomerGstin(exact.gstin);
              }
              if (exact.companyName && !customerCompanyName) {
                setCustomerCompanyName(exact.companyName);
              }
              if (exact.address && !customerAddress) {
                setCustomerAddress(exact.address);
              }
              if (exact.creditDays) {
                setCustomerCreditDays(exact.creditDays);
              }
              if (exact.customerType === "wholesale") {
                setBillingMode("wholesale");
                setShowWholesaleFields(true);
              }
            }
          }
        } else {
          setCustomerSuggestions([]);
          setShowCustomerSuggestions(false);
        }
      } catch (err) {
        // silent fail
      }
    }, 200);
  };

  const handleSelectCustomerSuggestion = (c) => {
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    if (c.gstin) setCustomerGstin(c.gstin);
    if (c.companyName) setCustomerCompanyName(c.companyName);
    if (c.address) setCustomerAddress(c.address);
    if (c.creditDays) setCustomerCreditDays(c.creditDays);
    setActiveCustomerKhata(c);
    setShowCustomerSuggestions(false);
    setCustomerSuggestions([]);

    if (c.customerType === "wholesale") {
      setBillingMode("wholesale");
      setShowWholesaleFields(true);
      // Auto-update prices of items currently in cart to wholesale prices
      setCart((prev) =>
        prev.map((item) => {
          if (item.wholesalePrice && item.wholesalePrice > 0) {
            return { ...item, price: item.wholesalePrice };
          }
          return item;
        })
      );
      alert.info(`Wholesale Party "${c.name}" selected. Wholesale pricing activated!`);
    }
  };

  // Hold / Parked Bills State (Multi-Cart billing)
  const [parkedBills, setParkedBills] = useState(() => {
    try {
      const saved = localStorage.getItem("billsaathi_parked_bills");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showParkedModal, setShowParkedModal] = useState(false);

  // Bill Type: GST Tax Invoice vs Non-GST Retail Cash Memo
  // Defaults to "non-gst" if shop is unregistered, otherwise "gst"
  const [billType, setBillType] = useState(() => {
    return shopSettings?.gstType === "unregistered" ? "non-gst" : "gst";
  });

  // Discount & Payment
  const [billDiscountType, setBillDiscountType] = useState("flat"); // "flat" (₹) or "percentage" (%)
  const [billDiscountValue, setBillDiscountValue] = useState(0);
  const [billOfferNote, setBillOfferNote] = useState("");
  const [showBillOfferInput, setShowBillOfferInput] = useState(false);
  const [paymentMode, setPaymentMode] = useState("Cash");

  // Cart item offer editor state
  const [activeOfferItemId, setActiveOfferItemId] = useState(null);

  // Store Promotional Offers & Schemes (Owner-managed)
  const [storeOffers, setStoreOffers] = useState([]);
  const [showOffersModal, setShowOffersModal] = useState(false);
  const [appliedOffer, setAppliedOffer] = useState(null);

  // Fetch active store offers
  const fetchStoreOffers = useCallback(async () => {
    try {
      const res = await api.get("/offers?activeOnly=true");
      if (res.data?.success) {
        setStoreOffers(res.data.offers || []);
      }
    } catch (err) {
      console.error("Error loading store offers:", err);
    }
  }, []);

  useEffect(() => {
    fetchStoreOffers();
  }, [fetchStoreOffers]);

  // Receipt Modal & UPI Modal
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // 1. Fetch Paginated Products from Backend (Server-Side: Always Limit 10)
  const loadProducts = useCallback(
    async (pageToLoad = 1, searchVal = searchQuery, catVal = selectedCategory) => {
      try {
        setLoadingProducts(true);

        const params = new URLSearchParams({
          page: String(pageToLoad),
          limit: "10", // Strict limit: 10 items per page to keep server load minimal
        });

        if (searchVal && searchVal.trim()) {
          params.append("search", searchVal.trim());
        }

        if (catVal && catVal !== "All") {
          params.append("category", catVal);
        }

        const res = await api.get(`/inventory?${params.toString()}`);

        if (res.data?.success) {
          const rawProducts = res.data.products || [];
          const mapped = rawProducts.map((p) => ({
            id: p._id || p.id,
            _id: p._id || p.id,
            name: p.name,
            category: p.category || "General",
            price: Number(p.price || 0),
            mrp: Number(p.mrp || p.price || 0),
            gstRate: Number(p.gstRate || 0),
            stock: Number(p.stock ?? 0),
            barcode: p.barcode || "",
            hsn: p.hsn || "",
            unit: p.unit || "Piece",
            brand: p.brand || "",
            batchNumber: p.batchNumber || "",
            expiryDate: p.expiryDate || "",
            composition: p.composition || "",
            imeiSerial: p.imeiSerial || "",
            modelNumber: p.modelNumber || "",
            warrantyMonths: Number(p.warrantyMonths) || 0,
            size: p.size || "",
            color: p.color || "",
            dimensions: p.dimensions || "",
            hasSecondaryUnit: Boolean(p.hasSecondaryUnit),
            secondaryUnit: p.secondaryUnit || "Strip",
            unitsPerSecondary: Number(p.unitsPerSecondary) || 1,
            secondaryPrice: Number(p.secondaryPrice || 0),
            secondaryWholesalePrice: Number(p.secondaryWholesalePrice || 0),
            packSize: Number(p.packSize) || 1,
            wholesalePrice: Number(p.wholesalePrice || 0),
            wholesaleUnit: p.wholesaleUnit || "Box",
            minWholesaleQty: Number(p.minWholesaleQty || 1),
          }));

          setProducts(mapped);
          setPage(pageToLoad);

          if (res.data.pagination) {
            setPagination(res.data.pagination);
          }

          if (Array.isArray(res.data.categories) && res.data.categories.length > 0) {
            setCategories(res.data.categories);
          }
        }
      } catch (err) {
        console.error("Failed to load products from server:", err);
      } finally {
        setLoadingProducts(false);
      }
    },
    [searchQuery, selectedCategory]
  );

  // Initial Load on mount
  useEffect(() => {
    loadProducts(1, "", "All");
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  // 2. Handle Search with 350ms debounce
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setPage(1);
      loadProducts(1, val, selectedCategory);
    }, 350);
  };

  // 3. Handle Category Filter Change
  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    setPage(1);
    loadProducts(1, searchQuery, cat);
  };

  // 4. Handle Page Change (Previous / Next)
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    setPage(newPage);
    loadProducts(newPage, searchQuery, selectedCategory);
  };

  // 5. Barcode Quick Add on Enter Key
  const handleSearchKeyDown = async (e) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      const code = searchQuery.trim().toLowerCase();

      // Check in currently loaded products
      const localMatch = products.find(
        (p) =>
          (p.barcode && p.barcode.toLowerCase() === code) ||
          String(p.id).toLowerCase() === code
      );

      if (localMatch) {
        addToCart(localMatch);
        setSearchQuery("");
        loadProducts(1, "", selectedCategory);
        return;
      }

      // If not in current 10 items, search server directly
      try {
        const res = await api.get(
          `/inventory?page=1&limit=10&search=${encodeURIComponent(searchQuery.trim())}`
        );
        if (res.data?.products?.length > 0) {
          const found = res.data.products[0];
          addToCart({
            id: found._id || found.id,
            _id: found._id || found.id,
            name: found.name,
            price: Number(found.price || 0),
            gstRate: Number(found.gstRate || 0),
            stock: Number(found.stock ?? 0),
            unit: found.unit || "Piece",
            brand: found.brand || "",
            batchNumber: found.batchNumber || "",
            expiryDate: found.expiryDate || "",
            imeiSerial: found.imeiSerial || "",
            modelNumber: found.modelNumber || "",
            warrantyMonths: found.warrantyMonths || 0,
            size: found.size || "",
            color: found.color || "",
            dimensions: found.dimensions || "",
            hasSecondaryUnit: Boolean(found.hasSecondaryUnit),
            secondaryUnit: found.secondaryUnit || "Strip",
            unitsPerSecondary: Number(found.unitsPerSecondary) || 1,
            secondaryPrice: Number(found.secondaryPrice || 0),
            secondaryWholesalePrice: Number(found.secondaryWholesalePrice || 0),
            packSize: found.packSize || 1,
            wholesalePrice: Number(found.wholesalePrice || 0),
            wholesaleUnit: found.wholesaleUnit || "Box",
            minWholesaleQty: Number(found.minWholesaleQty || 1),
            discountType: found.discountType || "none",
            discountValue: Number(found.discountValue) || 0,
            freeItemOffer: found.freeItemOffer || "",
          });
          setSearchQuery("");
          loadProducts(1, "", selectedCategory);
        } else {
          alert.warning(`No product found with barcode "${searchQuery.trim()}"`);
        }
      } catch (err) {
        console.error("Barcode lookup error:", err);
      }
    }
  };

  // Toggle Billing Mode: 'retail' vs 'wholesale'
  const handleToggleBillingMode = (newMode) => {
    setBillingMode(newMode);
    if (newMode === "wholesale") {
      setShowWholesaleFields(true);
    }
    setCart((prev) =>
      prev.map((item) => {
        if (newMode === "wholesale") {
          const wPrice = item.wholesalePrice && item.wholesalePrice > 0 ? item.wholesalePrice : item.price;
          return { ...item, price: wPrice };
        } else {
          return { ...item, price: item.retailPrice || item.price };
        }
      })
    );
    alert.info(
      newMode === "wholesale"
        ? "📦 Wholesale Mode (थोक बिलिंग) activated! Wholesale rates applied."
        : "🛒 Retail Mode (खुदरा बिलिंग) activated! Retail rates restored."
    );
  };

  // 6. Add to Cart
  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert.warning(`"${product.name}" is out of stock!`);
      return;
    }

    const isWholesale = billingMode === "wholesale";
    const defaultUnitType = product.hasSecondaryUnit
      ? "secondary"
      : isWholesale && Number(product.packSize) > 1
      ? "box"
      : "base";

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const currentQty = Number(existing.quantity) || 1;
        const addStep = existing.selectedUnitType === "secondary"
          ? (Number(product.unitsPerSecondary) || 1)
          : existing.selectedUnitType === "box"
          ? (product.hasSecondaryUnit ? (Number(product.packSize) || 1) * (Number(product.unitsPerSecondary) || 1) : Number(product.packSize) || 1)
          : 1;

        if (currentQty + addStep > product.stock) {
          alert.warning(`Only ${product.stock} units available in stock!`);
          return prev;
        }

        return prev.map((item) => {
          if (item.id === product.id) {
            if (item.selectedUnitType === "secondary") {
              const newSec = (item.secondaryQuantity || 1) + 1;
              return {
                ...item,
                secondaryQuantity: newSec,
                quantity: newSec * (Number(product.unitsPerSecondary) || 1),
              };
            } else if (item.selectedUnitType === "box") {
              const newBoxes = (item.boxQuantity || 1) + 1;
              const mult = product.hasSecondaryUnit
                ? (Number(product.packSize) || 1) * (Number(product.unitsPerSecondary) || 1)
                : Number(product.packSize) || 1;
              return {
                ...item,
                boxQuantity: newBoxes,
                quantity: newBoxes * mult,
              };
            }
            return { ...item, quantity: item.quantity + 1 };
          }
          return item;
        });
      }

      let initialPrice = product.price;
      let initQty = 1;
      let secQty = 1;
      let bQty = 1;

      if (defaultUnitType === "secondary") {
        const secRate = isWholesale && Number(product.secondaryWholesalePrice) > 0
          ? Number(product.secondaryWholesalePrice)
          : Number(product.secondaryPrice) > 0
          ? Number(product.secondaryPrice)
          : Number(product.price) * (Number(product.unitsPerSecondary) || 1);
        const ups = Number(product.unitsPerSecondary) || 1;
        initialPrice = secRate / ups;
        initQty = ups;
        secQty = 1;
      } else if (defaultUnitType === "box") {
        const wRate = Number(product.wholesalePrice) > 0 ? Number(product.wholesalePrice) : Number(product.price);
        initialPrice = wRate;
        const mult = product.hasSecondaryUnit
          ? (Number(product.packSize) || 1) * (Number(product.unitsPerSecondary) || 1)
          : Number(product.packSize) || 1;
        initQty = mult;
        bQty = 1;
      } else if (isWholesale && product.wholesalePrice > 0) {
        initialPrice = product.wholesalePrice;
      }

      return [
        ...prev,
        {
          id: product.id,
          _id: product._id || product.id,
          name: product.name,
          price: initialPrice,
          retailPrice: product.price,
          wholesalePrice: Number(product.wholesalePrice || 0),
          wholesaleUnit: product.wholesaleUnit || "Box",
          minWholesaleQty: Number(product.minWholesaleQty || 1),
          hasSecondaryUnit: Boolean(product.hasSecondaryUnit),
          secondaryUnit: product.secondaryUnit || "Strip",
          unitsPerSecondary: Number(product.unitsPerSecondary) || 1,
          secondaryPrice: Number(product.secondaryPrice || 0),
          secondaryWholesalePrice: Number(product.secondaryWholesalePrice || 0),
          packSize: Number(product.packSize) || 1,
          selectedUnitType: defaultUnitType,
          secondaryQuantity: secQty,
          boxQuantity: bQty,
          billingType: defaultUnitType === "box" ? "box" : defaultUnitType === "secondary" ? "secondary" : "unit",
          gstRate: product.gstRate || 0,
          hsn: product.hsn,
          quantity: initQty,
          maxStock: product.stock,
          unit: product.unit || "Piece",
          brand: product.brand || "",
          batchNumber: product.batchNumber || "",
          expiryDate: product.expiryDate || "",
          imeiSerial: product.imeiSerial || "",
          modelNumber: product.modelNumber || "",
          warrantyMonths: product.warrantyMonths || 0,
          size: product.size || "",
          color: product.color || "",
          dimensions: product.dimensions || "",
          discountType: product.discountType || "none",
          discountValue: Number(product.discountValue) || 0,
          isFree: false,
          freeGift: product.freeItemOffer || "",
        },
      ];
    });
  };

  // Unit switcher in cart: 'base' | 'secondary' | 'box'
  const setCartItemUnitType = (id, targetType) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        const isWholesale = billingMode === "wholesale";
        const ups = Number(item.unitsPerSecondary) || 1;
        const pSize = Number(item.packSize) || 1;

        if (targetType === "secondary") {
          const secRate = isWholesale && Number(item.secondaryWholesalePrice) > 0
            ? Number(item.secondaryWholesalePrice)
            : Number(item.secondaryPrice) > 0
            ? Number(item.secondaryPrice)
            : Number(item.retailPrice || item.price) * ups;
          const sQty = item.secondaryQuantity || 1;
          return {
            ...item,
            selectedUnitType: "secondary",
            billingType: "secondary",
            secondaryQuantity: sQty,
            price: secRate / ups,
            quantity: sQty * ups,
          };
        } else if (targetType === "box") {
          const mult = item.hasSecondaryUnit ? pSize * ups : pSize;
          const wRate = Number(item.wholesalePrice) > 0 ? Number(item.wholesalePrice) : Number(item.retailPrice || item.price);
          const bQty = item.boxQuantity || 1;
          return {
            ...item,
            selectedUnitType: "box",
            billingType: "box",
            boxQuantity: bQty,
            price: wRate,
            quantity: bQty * mult,
          };
        } else {
          // 'base' unit
          const baseRate = isWholesale && Number(item.wholesalePrice) > 0 ? Number(item.wholesalePrice) : Number(item.retailPrice || item.price);
          return {
            ...item,
            selectedUnitType: "base",
            billingType: "unit",
            price: baseRate,
            quantity: 1,
          };
        }
      })
    );
  };

  // Update secondary unit quantity (e.g. 2 Strips)
  const updateCartItemSecondaryQuantity = (id, newSec) => {
    const secQty = Math.max(1, parseInt(newSec) || 1);
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const ups = Number(item.unitsPerSecondary) || 1;
          const totalUnits = secQty * ups;
          if (totalUnits > item.maxStock) {
            alert.warning(`Max available stock is ${item.maxStock} ${item.unit || "units"} (${Math.floor(item.maxStock / ups)} ${item.secondaryUnit || "strips"})`);
            return item;
          }
          return {
            ...item,
            secondaryQuantity: secQty,
            quantity: totalUnits,
          };
        }
        return item;
      })
    );
  };

  // Update in-cart item price directly (Cashier Rate Override)
  const updateCartItemPrice = (id, newPrice) => {
    const val = Math.max(0, parseFloat(newPrice) || 0);
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, price: val } : item))
    );
  };

  // Toggle unit vs box packaging in wholesale cart
  const toggleCartItemBillingType = (id) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextType = item.billingType === "box" ? "unit" : "box";
          const pSize = Number(item.packSize) || 1;
          if (nextType === "box") {
            const boxes = Math.max(1, Math.round((Number(item.quantity) || 1) / pSize));
            return {
              ...item,
              billingType: "box",
              boxQuantity: boxes,
              quantity: boxes * pSize,
            };
          } else {
            return {
              ...item,
              billingType: "unit",
              quantity: Number(item.quantity) || 1,
            };
          }
        }
        return item;
      })
    );
  };

  // Update box quantity in wholesale cart
  const updateCartItemBoxQuantity = (id, newBoxes) => {
    const boxes = Math.max(1, parseInt(newBoxes) || 1);
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const pSize = Number(item.packSize) || 1;
          const totalUnits = boxes * pSize;
          if (totalUnits > item.maxStock) {
            alert.warning(`Max available stock is ${item.maxStock} ${item.unit || "units"} (${Math.floor(item.maxStock / pSize)} boxes)`);
            return item;
          }
          return {
            ...item,
            boxQuantity: boxes,
            quantity: totalUnits,
          };
        }
        return item;
      })
    );
  };

  // Toggle an item as 100% Free / Sample
  const toggleCartItemFree = (id) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isFree: !item.isFree } : item
      )
    );
  };

  // Update item discount
  const updateCartItemDiscount = (id, type, value) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, discountType: type, discountValue: Math.max(0, Number(value) || 0) }
          : item
      )
    );
  };

  // Update item free gift note
  const updateCartItemFreeGift = (id, gift) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, freeGift: gift } : item
      )
    );
  };

  // Update in-cart item IMEI / Serial directly
  const updateCartItemImei = (id, newImei) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, imeiSerial: newImei } : item))
    );
  };

  // Hold / Park the current Cart
  const handleParkCurrentBill = () => {
    if (cart.length === 0) {
      alert.warning("Current cart is empty! Nothing to hold.");
      return;
    }

    const newParked = {
      id: "HOLD-" + Date.now(),
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      customerName: customerName || "Walk-in Customer",
      customerPhone,
      customerGstin,
      customerCompanyName,
      customerAddress,
      customerCreditDays,
      poNumber,
      lrBiltyNumber,
      ewayBillNumber,
      destination,
      billingMode,
      cart,
      billDiscountType,
      billDiscountValue,
      billOfferNote,
      appliedOffer,
      discountAmount: calculatedBillDiscount,
      billType,
      doctorName,
      patientName,
      transporterName,
      vehicleNumber,
      total: grandTotal,
    };

    const updated = [newParked, ...parkedBills];
    setParkedBills(updated);
    try {
      localStorage.setItem("billsaathi_parked_bills", JSON.stringify(updated));
    } catch {}

    // Reset current active cart
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerGstin("");
    setCustomerCompanyName("");
    setCustomerAddress("");
    setCustomerCreditDays(0);
    setPoNumber("");
    setLrBiltyNumber("");
    setEwayBillNumber("");
    setDestination("");
    setBillDiscountType("flat");
    setBillDiscountValue(0);
    setBillOfferNote("");
    setShowBillOfferInput(false);
    setActiveOfferItemId(null);
    setAppliedOffer(null);
    setDoctorName("");
    setPatientName("");
    setTransporterName("");
    setVehicleNumber("");

    alert.success("Bill held successfully! You can now serve the next customer.");
  };

  // Resume a held / parked bill
  const handleResumeParkedBill = async (parked) => {
    if (cart.length > 0) {
      const confirm = await alert.confirm(
        "Current cart has items. Do you want to overwrite it with this held bill?",
        "Resume Held Bill"
      );
      if (!confirm) return;
    }

    setCart(parked.cart || []);
    setCustomerName(parked.customerName === "Walk-in Customer" ? "" : parked.customerName || "");
    setCustomerPhone(parked.customerPhone || "");
    setCustomerGstin(parked.customerGstin || "");
    setCustomerCompanyName(parked.customerCompanyName || "");
    setCustomerAddress(parked.customerAddress || "");
    setCustomerCreditDays(parked.customerCreditDays || 0);
    setPoNumber(parked.poNumber || "");
    setLrBiltyNumber(parked.lrBiltyNumber || "");
    setEwayBillNumber(parked.ewayBillNumber || "");
    setDestination(parked.destination || "");
    setBillingMode(parked.billingMode || "retail");
    if (parked.billingMode === "wholesale") {
      setShowWholesaleFields(true);
    }
    setBillDiscountType(parked.billDiscountType || "flat");
    setBillDiscountValue(
      parked.billDiscountValue !== undefined ? parked.billDiscountValue : (parked.discountAmount || 0)
    );
    setBillOfferNote(parked.billOfferNote || "");
    setAppliedOffer(parked.appliedOffer || null);
    setBillType(parked.billType || "gst");
    setDoctorName(parked.doctorName || "");
    setPatientName(parked.patientName || "");
    setTransporterName(parked.transporterName || "");
    setVehicleNumber(parked.vehicleNumber || "");

    const updated = parkedBills.filter((b) => b.id !== parked.id);
    setParkedBills(updated);
    try {
      localStorage.setItem("billsaathi_parked_bills", JSON.stringify(updated));
    } catch {}

    setShowParkedModal(false);
    alert.info(`Resumed held bill for ${parked.customerName}!`);
  };

  // Delete a parked bill
  const handleDeleteParkedBill = (parkedId) => {
    const updated = parkedBills.filter((b) => b.id !== parkedId);
    setParkedBills(updated);
    try {
      localStorage.setItem("billsaathi_parked_bills", JSON.stringify(updated));
    } catch {}
  };

  // 7. Update Quantity (Stepper +/-)
  const updateQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const current = parseFloat(item.quantity) || 0;
            const nextQty = Math.round((current + delta) * 1000) / 1000;
            if (nextQty > item.maxStock) {
              alert.warning(`Max available stock is ${item.maxStock} ${item.unit || ""}`);
              return item;
            }
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  // 7b. Manually Type Quantity (Supports decimals e.g. 1.5 kg, 0.25 L)
  const setManualQuantity = (id, val) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          if (val === "" || val === null) {
            return { ...item, quantity: "" };
          }
          const num = parseFloat(val);
          if (isNaN(num)) return item;
          if (num > item.maxStock) {
            alert.warning(`Max available stock is ${item.maxStock} ${item.unit || ""}`);
            return { ...item, quantity: item.maxStock };
          }
          return { ...item, quantity: val };
        }
        return item;
      })
    );
  };

  // 7c. Handle Blur / Reset if invalid
  const handleQuantityBlur = (id) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const num = parseFloat(item.quantity);
          if (isNaN(num) || num <= 0) {
            return { ...item, quantity: 1 };
          }
          return { ...item, quantity: num };
        }
        return item;
      })
    );
  };

  // 8. Remove from Cart
  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  // 9. Clear Cart
  const clearCart = async () => {
    if (cart.length === 0) return;
    const confirm = await alert.confirm(
      "Do you want to clear all items in the current cart?",
      "Clear Cart"
    );
    if (confirm) {
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerGstin("");
      setBillDiscountType("flat");
      setBillDiscountValue(0);
      setBillOfferNote("");
      setShowBillOfferInput(false);
      setActiveOfferItemId(null);
      setAppliedOffer(null);
    }
  };

  // 10. Calculations & Line-Item Discount Engine
  const isGstBill = billType === "gst";
  const isInclusive = (shopSettings?.taxType || "inclusive") === "inclusive";

  // Item calculations helper
  const calculateLineItem = (item) => {
    const qty = parseFloat(item.quantity) || 0;
    const basePrice = Number(item.price) || 0;
    const lineGrossBefore = basePrice * qty;

    let itemDiscount = 0;
    if (item.isFree) {
      itemDiscount = lineGrossBefore;
    } else if (item.discountType === "percentage" && item.discountValue > 0) {
      itemDiscount = (lineGrossBefore * Math.min(100, Number(item.discountValue))) / 100;
    } else if (item.discountType === "flat" && item.discountValue > 0) {
      itemDiscount = Math.min(lineGrossBefore, Number(item.discountValue));
    }

    const lineGross = Math.max(0, lineGrossBefore - itemDiscount);
    const effectiveGstRate = isGstBill
      ? Number(item.gstRate ?? shopSettings?.defaultGstRate ?? 0)
      : 0;

    let itemTaxable = lineGross;
    let itemTax = 0;
    let itemTotal = lineGross;

    if (!isGstBill) {
      itemTaxable = lineGross;
      itemTax = 0;
      itemTotal = lineGross;
    } else if (effectiveGstRate > 0) {
      if (isInclusive) {
        itemTaxable = lineGross / (1 + effectiveGstRate / 100);
        itemTax = lineGross - itemTaxable;
        itemTotal = lineGross;
      } else {
        itemTax = (lineGross * effectiveGstRate) / 100;
        itemTotal = lineGross + itemTax;
      }
    }

    return {
      qty,
      basePrice,
      lineGrossBefore,
      itemDiscount,
      lineGross,
      effectiveGstRate,
      itemTaxable,
      itemTax,
      itemTotal,
    };
  };

  let grossAmount = 0;
  let subtotal = 0;
  let taxAmount = 0;
  let totalItemDiscounts = 0;

  const calculatedCart = cart.map((item) => {
    const calc = calculateLineItem(item);
    grossAmount += calc.lineGross;
    subtotal += calc.itemTaxable;
    taxAmount += calc.itemTax;
    totalItemDiscounts += calc.itemDiscount;
    return {
      ...item,
      ...calc,
    };
  });

  const rawBaseForBillDiscount = isInclusive ? grossAmount : subtotal + taxAmount;
  let calculatedBillDiscount = 0;
  if (billDiscountType === "percentage") {
    calculatedBillDiscount =
      (rawBaseForBillDiscount * Math.min(100, Math.max(0, Number(billDiscountValue) || 0))) / 100;
  } else {
    calculatedBillDiscount = Math.min(
      rawBaseForBillDiscount,
      Math.max(0, Number(billDiscountValue) || 0)
    );
  }

  const grandTotal = Math.max(0, rawBaseForBillDiscount - calculatedBillDiscount);

  // Store Offers filtering based on current cart total
  const eligibleOffers = storeOffers.filter(
    (o) => rawBaseForBillDiscount >= (o.minBillAmount || 0)
  );
  const lockedOffers = storeOffers.filter(
    (o) => rawBaseForBillDiscount < (o.minBillAmount || 0)
  );

  // 1-Click Apply Store Offer from Modal
  const handleApplyStoreOffer = (offer) => {
    if (rawBaseForBillDiscount < (offer.minBillAmount || 0)) {
      alert.warning(
        `Cart total must be at least ₹${offer.minBillAmount} to apply "${offer.title}"!`
      );
      return;
    }

    if (offer.discountType === "flat") {
      setBillDiscountType("flat");
      setBillDiscountValue(offer.discountValue || 0);
    } else if (offer.discountType === "percentage") {
      setBillDiscountType("percentage");
      setBillDiscountValue(offer.discountValue || 0);
    } else if (offer.discountType === "free_gift") {
      setBillDiscountType("flat");
      setBillDiscountValue(0);
    }

    let note = offer.title;
    if (offer.freeGift) {
      note += ` (Free Gift: ${offer.freeGift})`;
    }
    if (offer.code) {
      note += ` [${offer.code}]`;
    }
    setBillOfferNote(note);
    setShowBillOfferInput(true);
    setAppliedOffer(offer);
    setShowOffersModal(false);
    alert.success(`🎉 Offer "${offer.title}" applied to bill!`);
  };

  // Remove applied store offer
  const handleRemoveAppliedOffer = () => {
    setBillDiscountValue(0);
    setBillOfferNote("");
    setShowBillOfferInput(false);
    setAppliedOffer(null);
    alert.info("Store offer removed from bill");
  };

  // 11. Execute Bill Creation via Real Backend API
  const executeBillCreation = async (custRecord = activeCustomerKhata) => {
    try {
      setSubmitting(true);

      const billPayload = {
        customer: {
          name: customerName.trim() || custRecord?.name || "Walk-in Customer",
          phone: customerPhone.trim() || custRecord?.phone || "",
          gstin: isGstBill && customerGstin.trim() ? customerGstin.trim().toUpperCase() : custRecord?.gstin || undefined,
          companyName: customerCompanyName.trim() || custRecord?.companyName || undefined,
          address: customerAddress.trim() || custRecord?.address || undefined,
        },
        billType,
        isGstBill,
        billingMode,
        creditDays: Number(customerCreditDays) || custRecord?.creditDays || 0,
        dueDate:
          Number(customerCreditDays) > 0
            ? new Date(Date.now() + Number(customerCreditDays) * 24 * 60 * 60 * 1000)
            : undefined,
        poNumber: poNumber.trim() || undefined,
        transportDetails: {
          transporterName: transporterName.trim() || undefined,
          vehicleNumber: vehicleNumber.trim() || undefined,
          lrBiltyNumber: lrBiltyNumber.trim() || undefined,
          ewayBillNumber: ewayBillNumber.trim() || undefined,
          destination: destination.trim() || undefined,
        },
        doctorName: doctorName.trim() || undefined,
        patientName: patientName.trim() || undefined,
        transporterName: transporterName.trim() || undefined,
        vehicleNumber: vehicleNumber.trim() || undefined,
        items: calculatedCart.map((item) => ({
          productId: item._id || item.id,
          id: item._id || item.id,
          name: item.name,
          quantity: item.qty,
          unitPrice: item.basePrice,
          gstRate: item.effectiveGstRate,
          hsn: item.hsn || "",
          barcode: item.barcode || "",
          unit: item.unit || "Piece",
          brand: item.brand || "",
          batchNumber: item.batchNumber || "",
          expiryDate: item.expiryDate || "",
          imeiSerial: item.imeiSerial || "",
          modelNumber: item.modelNumber || "",
          warrantyMonths: Number(item.warrantyMonths) || 0,
          size: item.size || "",
          color: item.color || "",
          dimensions: item.dimensions || "",
          packSize: Number(item.packSize) || 1,
          hasSecondaryUnit: Boolean(item.hasSecondaryUnit),
          secondaryUnit: item.secondaryUnit || "Strip",
          unitsPerSecondary: Number(item.unitsPerSecondary) || 1,
          secondaryQuantity: item.selectedUnitType === "secondary" ? Number(item.secondaryQuantity) || 1 : 0,
          selectedUnitType: item.selectedUnitType || "base",
          billingType: item.billingType || (billingMode === "wholesale" ? "wholesale" : "retail"),
          boxQuantity: item.billingType === "box" ? Number(item.boxQuantity) || 1 : 0,
          wholesaleUnit: item.wholesaleUnit || "Box",
          isFree: Boolean(item.isFree),
          freeGift: item.freeGift ? item.freeGift.trim() : "",
          discountType: item.discountType || "none",
          discountValue: Number(item.discountValue) || 0,
          itemDiscount: Number(item.itemDiscount.toFixed(2)),
          total: Number(item.itemTotal.toFixed(2)),
        })),
        discount: Number(calculatedBillDiscount.toFixed(2)),
        discountType: billDiscountType,
        discountPercent: billDiscountType === "percentage" ? Number(billDiscountValue) || 0 : 0,
        offerNote: billOfferNote ? billOfferNote.trim() : undefined,
        paymentMethod: paymentMode === "Udhar" ? "Credit/Khata" : paymentMode,
        paymentStatus: paymentMode === "Udhar" ? "pending" : "paid",
        notes: `${billingMode === "wholesale" ? "📦 Wholesale" : "🛒 Retail"} ${
          isGstBill ? "GST Tax Invoice" : "Non-GST Bill"
        } by ${user?.name || "Cashier"}${billOfferNote ? ` • Offer: ${billOfferNote.trim()}` : ""}`,
      };

      const res = await api.post("/bills", billPayload);

      if (res.data?.success && res.data.bill) {
        const createdBill = res.data.bill;

        // Reset Cart and Form
        setCart([]);
        setCustomerName("");
        setCustomerPhone("");
        setCustomerGstin("");
        setCustomerCompanyName("");
        setCustomerAddress("");
        setCustomerCreditDays(0);
        setPoNumber("");
        setLrBiltyNumber("");
        setEwayBillNumber("");
        setDestination("");
        setActiveCustomerKhata(null);
        setShowCustomerSuggestions(false);
        setDoctorName("");
        setPatientName("");
        setTransporterName("");
        setVehicleNumber("");
        setBillDiscountType("flat");
        setBillDiscountValue(0);
        setBillOfferNote("");
        setShowBillOfferInput(false);
        setActiveOfferItemId(null);
        setAppliedOffer(null);

        // Open Receipt Modal
        setActiveReceipt(createdBill);

        alert.success(
          `${isGstBill ? "GST Invoice" : "Non-GST Bill"} #${createdBill.invoiceNumber} created successfully! Total: ₹${createdBill.totalAmount}`
        );

        // Re-fetch current 10 items to reflect updated stock in real-time
        loadProducts(page, searchQuery, selectedCategory);
      } else {
        alert.error(res.data?.message || "Failed to create invoice.");
      }
    } catch (err) {
      console.error("Billing error:", err);
      alert.error(
        err.response?.data?.message ||
          err.message ||
          "Could not complete billing. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // 12. Complete Bill with Credit Limit & Repeat Udhar Checks
  const handleCompleteBill = async () => {
    if (cart.length === 0) {
      alert.warning("Please add at least one product to the cart!");
      return;
    }

    if (paymentMode === "Udhar") {
      if (!customerName.trim() || customerName.trim().toLowerCase() === "walk-in customer") {
        alert.warning("Udhar / Khata bill ke liye Customer ka Name daalna zaroori hai!");
        return;
      }
      const cleanPhone = customerPhone.trim().replace(/\D/g, "");
      if (!cleanPhone || cleanPhone.length < 10) {
        alert.warning("Udhar / Khata bill ke liye Customer ka 10-digit Mobile number daalna zaroori hai!");
        return;
      }

      // Check or auto-fetch customer khata details
      let cust = activeCustomerKhata;
      if (!cust) {
        try {
          const res = await api.get(`/customers/search?q=${encodeURIComponent(cleanPhone)}`);
          if (res.data?.customers && res.data.customers.length > 0) {
            const exact = res.data.customers.find(
              (c) =>
                c.phone.replace(/\D/g, "") === cleanPhone ||
                c.phone.replace(/\D/g, "").endsWith(cleanPhone)
            );
            if (exact) {
              cust = exact;
              setActiveCustomerKhata(exact);
            }
          }
        } catch (err) {
          console.error("Error auto-fetching customer khata:", err);
        }
      }

      if (cust) {
        const oldBal = Number(cust.currentBalance || 0);
        const limit = Number(cust.creditLimit || 0);
        const billAmt = Number(grandTotal.toFixed(2));
        const newBal = Number((oldBal + billAmt).toFixed(2));
        const isExceeded = limit > 0 && newBal > limit;
        const excess = isExceeded ? Number((newBal - limit).toFixed(2)) : 0;

        // 1. Credit Limit Exceeded Check
        if (isExceeded) {
          setCreditAlertModal({
            isOpen: true,
            type: "EXCEEDED",
            customerName: cust.name || customerName,
            customerPhone: cust.phone || customerPhone,
            creditLimit: limit,
            oldBalance: oldBal,
            billAmount: billAmt,
            newBalance: newBal,
            exceededBy: excess,
          });
          return;
        }

        // 2. Repeat / 2nd Time Udhar Check (purana udhar baaki alert)
        if (oldBal > 0) {
          setCreditAlertModal({
            isOpen: true,
            type: "OLD_UDHAR",
            customerName: cust.name || customerName,
            customerPhone: cust.phone || customerPhone,
            creditLimit: limit,
            oldBalance: oldBal,
            billAmount: billAmt,
            newBalance: newBal,
            exceededBy: 0,
          });
          return;
        }
      }
    }

    // Direct creation for cash/UPI/card or clean first-time udhar within limit
    await executeBillCreation();
  };

  // UPI QR Data
  const upiQrData = shopSettings?.upiId
    ? `upi://pay?pa=${shopSettings.upiId}&pn=${encodeURIComponent(
        shopSettings.upiName || shopSettings.storeName
      )}&am=${grandTotal.toFixed(2)}&cu=INR`
    : "";
  const upiQrUrl = upiQrData
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
        upiQrData
      )}`
    : "";

  return (
    <div className="p-3 sm:p-6 space-y-4 max-w-7xl mx-auto">
      {/* Top Banner / Rapid Billing Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent p-4 rounded-2xl border border-emerald-500/20">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Store size={22} className="text-emerald-500" />
              <span>{shopSettings?.storeName || "POS Billing Counter"}</span>
            </h1>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${catConfig.badgeClass}`}>
              {catConfig.badge}
            </span>
            {shopSettings?.gstType === "unregistered" ? (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                Non-GST Store
              </span>
            ) : shopSettings?.gstin ? (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-mono">
                GSTIN: {shopSettings.gstin}
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                GST Ready
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2">
            {shopSettings?.tagline && <span>{shopSettings.tagline}</span>}
            {shopSettings?.phone && (
              <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                📞 {shopSettings.phone}
              </span>
            )}
            <span>• {catConfig.label}</span>
          </p>
        </div>

        {/* 1-Click Billing Mode Switcher: Retail (खुदरा) vs Wholesale (थोक) */}
        {/* Billing Mode Switch: Retail vs Wholesale (Shown only when Wholesale is Enabled) */}
        {Boolean(storeProfile.showWholesaleInPos) && (
          <div className="flex items-center bg-white/90 dark:bg-obsidian-900/90 p-1 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
            <button
              type="button"
              onClick={() => handleToggleBillingMode("retail")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                billingMode === "retail"
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30 font-extrabold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <span>🛒 Retail Mode (खुदरा)</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleBillingMode("wholesale")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                billingMode === "wholesale"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30 font-extrabold"
                  : "text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400"
              }`}
            >
              <span>📦 Wholesale Mode (थोक)</span>
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {/* Hold / Park Current Bill */}
          <button
            type="button"
            onClick={handleParkCurrentBill}
            disabled={cart.length === 0}
            title="Hold current cart to serve next customer"
            className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs active:scale-95"
          >
            <PauseCircle size={14} className="text-amber-600" />
            <span>Hold Bill</span>
          </button>

          {/* View Held Bills */}
          {parkedBills.length > 0 && (
            <button
              type="button"
              onClick={() => setShowParkedModal(true)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500 text-white shadow-sm hover:bg-amber-600 transition flex items-center gap-1.5 animate-pulse"
              title="View & Resume Held Bills"
            >
              <Clock size={14} />
              <span>Held ({parkedBills.length})</span>
            </button>
          )}

          {/* Refresh Stock Button */}
          <button
            type="button"
            onClick={() => loadProducts(page, searchQuery, selectedCategory)}
            title="Refresh current page stock"
            className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 transition flex items-center gap-1.5"
          >
            <RefreshCw
              size={14}
              className={`text-emerald-500 ${loadingProducts ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          {/* Barcode Focus Helper */}
          <button
            type="button"
            onClick={() => {
              if (searchInputRef.current) searchInputRef.current.focus();
            }}
            className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 transition flex items-center gap-1.5"
          >
            <Barcode size={15} className="text-emerald-500" />
            <span>Scanner Ready</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: Left (Catalog) + Right (Cart & Checkout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Product Search, Category Filter, Product Grid (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search size={18} />
            </span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search product name, scan barcode, or press Enter..."
              className="input pl-10 pr-24 py-3 text-sm shadow-sm w-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                  loadProducts(1, "", selectedCategory);
                }}
                className="absolute inset-y-0 right-10 pr-2 flex items-center text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                Clear
              </button>
            )}
            <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <Barcode size={20} className="text-emerald-500" />
            </span>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                    : "bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Products Grid (Server-Side Paginated: 10 per page) */}
          {loadingProducts ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 min-h-[380px]">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="p-4 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 animate-pulse space-y-3"
                >
                  <div className="h-4 bg-slate-200 dark:bg-white/10 rounded w-2/3" />
                  <div className="h-6 bg-slate-200 dark:bg-white/10 rounded" />
                  <div className="h-4 bg-slate-200 dark:bg-white/10 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 min-h-[380px] content-start">
              {products.map((product) => {
                const isOutOfStock = product.stock <= 0;
                const isLowStock = product.stock > 0 && product.stock <= 10;

                return (
                  <div
                    key={product.id}
                    onClick={() => !isOutOfStock && addToCart(product)}
                    className={`p-3.5 rounded-2xl border transition-all text-left flex flex-col justify-between group select-none overflow-hidden ${
                      isOutOfStock
                        ? "bg-slate-100/50 dark:bg-white/[0.02] border-slate-200/50 dark:border-white/5 opacity-50 cursor-not-allowed"
                        : "bg-white dark:bg-obsidian-900 border-slate-200/80 dark:border-white/10 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 cursor-pointer active:scale-[0.98]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate">
                          {product.category}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded whitespace-nowrap ${
                            isOutOfStock
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : isLowStock
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {isOutOfStock ? "Out of Stock" : `Stock: ${product.stock}`}
                        </span>
                      </div>

                      <h3 className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 group-hover:text-emerald-500 transition break-words line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                      {getItemAttributeTag(product) && (
                        <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold truncate mt-0.5">
                          {getItemAttributeTag(product)}
                        </p>
                      )}

                      {/* Product Preset Offer Badge */}
                      {product.freeItemOffer ? (
                        <div className="text-[9.5px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md flex items-center gap-1 w-fit mt-1 truncate">
                          <Gift size={10} className="shrink-0" />
                          <span className="truncate">{product.freeItemOffer}</span>
                        </div>
                      ) : product.discountValue > 0 ? (
                        <div className="text-[9.5px] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded-md flex items-center gap-1 w-fit mt-1">
                          <Tag size={10} className="shrink-0" />
                          <span>
                            {product.discountValue}
                            {product.discountType === "percentage" ? "%" : "₹"} OFF
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                      <div>
                        {billingMode === "wholesale" && product.wholesalePrice > 0 ? (
                          <div>
                            <div className="flex items-center gap-1">
                              <span className="text-[9.5px] font-bold text-purple-700 bg-purple-100 dark:bg-purple-900/40 px-1 py-0.2 rounded border border-purple-200 dark:border-purple-700/50">
                                थोक
                              </span>
                              <span className="text-sm font-extrabold text-purple-700 dark:text-purple-300">
                                ₹{product.wholesalePrice}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                /{product.unit || "unit"}
                              </span>
                            </div>
                            {product.packSize > 1 && (
                              <p className="text-[9px] text-slate-400 mt-0.5">
                                ₹{(product.wholesalePrice * product.packSize).toFixed(0)}/{product.wholesaleUnit || "Box"} ({product.packSize} {product.unit}s)
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="text-xs text-slate-400">₹</span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {product.price}
                            </span>
                            <span className="text-[10px] text-slate-400 ml-1">
                              /{product.unit || "unit"}
                            </span>
                            {product.wholesalePrice > 0 && (
                              <p className="text-[9px] text-purple-600 dark:text-purple-400 font-medium">
                                थोक: ₹{product.wholesalePrice}/{product.unit}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
                          billingMode === "wholesale"
                            ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white"
                            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white"
                        }`}
                      >
                        <Plus size={14} />
                      </div>
                    </div>
                  </div>
                );
              })}

              {products.length === 0 && (
                <div className="col-span-full py-14 text-center text-slate-400 dark:text-slate-500">
                  <Package size={36} className="mx-auto mb-2 opacity-40 text-emerald-500" />
                  <p className="text-sm font-semibold">
                    {searchQuery ? `No products match "${searchQuery}"` : "No products found"}
                  </p>
                  <p className="text-xs mt-1">Add items from the Inventory page to start billing</p>
                </div>
              )}
            </div>
          )}

          {/* Simple Server-Side Pagination Bar (Always 10 per page) */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10 text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Showing{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {pagination.total > 0 ? (page - 1) * 10 + 1 : 0}
              </strong>{" "}
              -{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {Math.min(page * 10, pagination.total)}
              </strong>{" "}
              of{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {pagination.total}
              </strong>{" "}
              items
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loadingProducts}
                onClick={() => handlePageChange(page - 1)}
                className={`p-1.5 rounded-xl border flex items-center gap-1 transition ${
                  page <= 1 || loadingProducts
                    ? "opacity-40 cursor-not-allowed border-slate-200 dark:border-white/5 text-slate-400"
                    : "border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                }`}
              >
                <ChevronLeft size={15} />
                <span className="hidden sm:inline text-xs">Prev</span>
              </button>

              <span className="px-2 font-medium text-slate-600 dark:text-slate-400">
                Page {page} of {pagination.totalPages || 1}
              </span>

              <button
                type="button"
                disabled={!pagination.hasNext || loadingProducts}
                onClick={() => handlePageChange(page + 1)}
                className={`p-1.5 rounded-xl border flex items-center gap-1 transition ${
                  !pagination.hasNext || loadingProducts
                    ? "opacity-40 cursor-not-allowed border-slate-200 dark:border-white/5 text-slate-400"
                    : "border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"
                }`}
              >
                <span className="hidden sm:inline text-xs">Next</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Cart & Bill Finalization (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-4 sm:p-5 shadow-xl flex flex-col justify-between">
          <div>
            {/* Cart Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2">
                <ShoppingBag size={18} className="text-emerald-500" />
                <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                  Active Bill Cart
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  {cart.length} items
                </span>
              </div>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 transition"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Bill Type Selector: GST Tax Invoice vs Non-GST Retail Memo */}
            <div className="my-2 p-1 bg-slate-100 dark:bg-white/5 rounded-2xl flex items-center gap-1 border border-slate-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setBillType("gst")}
                className={`flex-1 py-1.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition ${
                  isGstBill
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Receipt size={14} />
                <span>🧾 GST Bill</span>
              </button>

              <button
                type="button"
                onClick={() => setBillType("non-gst")}
                className={`flex-1 py-1.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition ${
                  !isGstBill
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <FileText size={14} />
                <span>📄 Non-GST Memo</span>
              </button>
            </div>

            {/* Customer Details Inputs */}
            <div className="relative space-y-1.5 my-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Phone size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={customerPhone}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "");
                      setCustomerPhone(v);
                      searchCustomerKhata(v);
                    }}
                    onBlur={async () => {
                      const cleanDigits = customerPhone.replace(/\D/g, "");
                      if (cleanDigits.length === 10 && !activeCustomerKhata) {
                        try {
                          const res = await api.get(
                            `/customers/search?q=${encodeURIComponent(cleanDigits)}`
                          );
                          if (res.data?.customers && res.data.customers.length > 0) {
                            const exact = res.data.customers.find(
                              (c) =>
                                c.phone.replace(/\D/g, "") === cleanDigits ||
                                c.phone.replace(/\D/g, "").endsWith(cleanDigits)
                            );
                            if (exact) {
                              setActiveCustomerKhata(exact);
                              if (!customerName || customerName.trim() === "Walk-in Customer") {
                                setCustomerName(exact.name);
                              }
                              if (exact.gstin && !customerGstin) {
                                setCustomerGstin(exact.gstin);
                              }
                            }
                          }
                        } catch (e) {
                          // ignore
                        }
                      }
                    }}
                    onFocus={() => {
                      if (customerSuggestions.length > 0) setShowCustomerSuggestions(true);
                    }}
                    placeholder="Phone (WhatsApp)"
                    className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl pl-7 pr-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div className="relative">
                  <User size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      searchCustomerKhata(e.target.value);
                    }}
                    onFocus={() => {
                      if (customerSuggestions.length > 0) setShowCustomerSuggestions(true);
                    }}
                    placeholder="Customer Name"
                    className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl pl-7 pr-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
              </div>

              {/* Live Customer Auto-Suggest Dropdown */}
              {showCustomerSuggestions && customerSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-40 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/15 rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5 animate-fadeIn">
                  <div className="p-1.5 bg-slate-50 dark:bg-white/[0.03] text-[10px] font-bold text-slate-400 uppercase tracking-wider flex justify-between items-center">
                    <span>Khata Customer Matches</span>
                    <button
                      type="button"
                      onClick={() => setShowCustomerSuggestions(false)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  {customerSuggestions.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => handleSelectCustomerSuggestion(c)}
                      className="w-full p-2 text-left hover:bg-emerald-50/50 dark:hover:bg-emerald-500/10 flex items-center justify-between transition text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {c.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {c.phone} {c.address ? `• ${c.address}` : ""}
                        </span>
                      </div>
                      <div className="text-right">
                        <span
                          className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            c.currentBalance > 0
                              ? "text-amber-700 bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400"
                              : "text-emerald-700 bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400"
                          }`}
                        >
                          {c.currentBalance > 0
                            ? `Udhar: ₹${c.currentBalance.toFixed(0)}`
                            : "Clear ₹0"}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Active Customer Khata & Credit Limit Status Card */}
              {activeCustomerKhata && (() => {
                const khataOld = Number(activeCustomerKhata.currentBalance || 0);
                const khataLimit = Number(activeCustomerKhata.creditLimit || 0);
                const billTotalAmt = Number(grandTotal.toFixed(2));
                const khataNewTotal = Number((khataOld + (paymentMode === "Udhar" ? billTotalAmt : 0)).toFixed(2));
                const isLimitExceeded = khataLimit > 0 && paymentMode === "Udhar" && (khataOld + billTotalAmt) > khataLimit;
                const exceededAmount = isLimitExceeded ? Number(((khataOld + billTotalAmt) - khataLimit).toFixed(2)) : 0;
                const availableLimit = khataLimit > 0 ? Math.max(0, Number((khataLimit - khataOld).toFixed(2))) : null;

                return (
                  <div
                    className={`mt-2 p-2.5 rounded-xl border transition-all animate-fadeIn ${
                      isLimitExceeded
                        ? "bg-rose-50/90 dark:bg-rose-950/30 border-rose-300 dark:border-rose-500/50 shadow-sm shadow-rose-500/10"
                        : khataOld > 0
                        ? "bg-amber-50/80 dark:bg-amber-950/25 border-amber-300 dark:border-amber-500/40"
                        : "bg-emerald-50/80 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-500/30"
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between pb-1.5 border-b border-black/5 dark:border-white/5">
                      <div className="flex items-center gap-1.5">
                        <BookOpen
                          size={13}
                          className={
                            isLimitExceeded
                              ? "text-rose-600"
                              : khataOld > 0
                              ? "text-amber-600"
                              : "text-emerald-600"
                          }
                        />
                        <span className="font-bold text-xs text-slate-800 dark:text-white">
                          {activeCustomerKhata.name}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          ({activeCustomerKhata.phone})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveCustomerKhata(null)}
                        className="text-[10px] text-slate-400 hover:text-slate-700 dark:hover:text-white underline"
                      >
                        Change
                      </button>
                    </div>

                    {/* Breakdown Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-2 text-[11px]">
                      {/* Purana Udhar */}
                      <div className="bg-white/80 dark:bg-obsidian-900/80 p-1.5 rounded-lg border border-black/5 dark:border-white/5">
                        <span className="text-[9.5px] text-slate-500 dark:text-slate-400 block font-medium">
                          Purana Udhar
                        </span>
                        <span
                          className={`font-mono font-bold text-xs ${
                            khataOld > 0
                              ? "text-amber-700 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          ₹{khataOld.toFixed(2)}
                        </span>
                      </div>

                      {/* Credit Limit */}
                      <div className="bg-white/80 dark:bg-obsidian-900/80 p-1.5 rounded-lg border border-black/5 dark:border-white/5">
                        <span className="text-[9.5px] text-slate-500 dark:text-slate-400 block font-medium">
                          Credit Limit
                        </span>
                        <span className="font-mono font-bold text-xs text-slate-800 dark:text-slate-200">
                          {khataLimit > 0 ? `₹${khataLimit.toFixed(2)}` : "No Limit"}
                        </span>
                      </div>

                      {/* Naya Kul Udhar or Bachi Limit */}
                      {paymentMode === "Udhar" ? (
                        <div
                          className={`bg-white/80 dark:bg-obsidian-900/80 p-1.5 rounded-lg border col-span-2 sm:col-span-1 ${
                            isLimitExceeded
                              ? "border-rose-400 dark:border-rose-500/50"
                              : "border-black/5 dark:border-white/5"
                          }`}
                        >
                          <span className="text-[9.5px] text-slate-500 dark:text-slate-400 block font-medium">
                            Kul Udhar Hoga
                          </span>
                          <span
                            className={`font-mono font-bold text-xs ${
                              isLimitExceeded
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            ₹{khataNewTotal.toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        khataLimit > 0 && (
                          <div className="bg-white/80 dark:bg-obsidian-900/80 p-1.5 rounded-lg border border-black/5 dark:border-white/5">
                            <span className="text-[9.5px] text-slate-500 dark:text-slate-400 block font-medium">
                              Bachi Limit
                            </span>
                            <span className="font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                              ₹{availableLimit.toFixed(2)}
                            </span>
                          </div>
                        )
                      )}
                    </div>

                    {/* Exceeded Warning Banner */}
                    {isLimitExceeded && (
                      <div className="mt-2 p-2 rounded-lg bg-rose-600 text-white text-[11px] font-semibold flex items-start gap-1.5 shadow-sm animate-pulse">
                        <AlertOctagon size={16} className="shrink-0 mt-0.5" />
                        <div className="leading-tight">
                          <span className="font-black uppercase tracking-wide block">
                            🚨 Credit Limit Exceeded!
                          </span>
                          <span>
                            Yeh bill limit (₹{khataLimit}) se{" "}
                            <strong className="underline">₹{exceededAmount.toFixed(2)} zyada</strong> hai!
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Purana Udhar Reminder Banner */}
                    {!isLimitExceeded && khataOld > 0 && paymentMode === "Udhar" && (
                      <div className="mt-2 p-1.5 rounded-lg bg-amber-500/20 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10.5px] font-medium flex items-center gap-1.5">
                        <AlertTriangle size={14} className="shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                          Purana ₹{khataOld.toFixed(2)} + Naya ₹{billTotalAmt.toFixed(2)} ={" "}
                          <strong>₹{khataNewTotal.toFixed(2)}</strong> kul baaki hoga.
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {isGstBill && (
                <div className="pt-1 border-t border-slate-200/50 dark:border-white/5">
                  <input
                    type="text"
                    maxLength={15}
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    placeholder="Customer GSTIN (Optional - for Business Tax Credit)"
                    className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-[11px] font-mono uppercase text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              {/* Wholesale Party & Transport Details Accordion */}
              {(billingMode === "wholesale" || showWholesaleFields) && (
                <div className="p-2.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800/30 space-y-2 animate-fadeIn text-xs">
                  <div className="flex items-center justify-between font-bold text-[11px] text-purple-900 dark:text-purple-300">
                    <span className="flex items-center gap-1.5">
                      <span>📦 Wholesale & Transport Details (थोक व बिल्टी)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWholesaleFields(!showWholesaleFields)}
                      className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      {showWholesaleFields ? "Collapse ▲" : "Expand ▼"}
                    </button>
                  </div>

                  {showWholesaleFields && (
                    <div className="space-y-2 pt-1 border-t border-purple-200/50 dark:border-purple-800/30">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            Firm / Company Name (फर्म का नाम)
                          </label>
                          <input
                            type="text"
                            value={customerCompanyName}
                            onChange={(e) => setCustomerCompanyName(e.target.value)}
                            placeholder="e.g. Agarwal Trading Co."
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            Delivery Destination (गंतव्य)
                          </label>
                          <input
                            type="text"
                            value={destination}
                            onChange={(e) => setDestination(e.target.value)}
                            placeholder="e.g. Varanasi / Gorakhpur"
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            Transporter Name (ट्रांसपोर्टर)
                          </label>
                          <input
                            type="text"
                            value={transporterName}
                            onChange={(e) => setTransporterName(e.target.value)}
                            placeholder="e.g. VRL Logistics / Sharma Transport"
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            Vehicle / Truck # (गाड़ी नं.)
                          </label>
                          <input
                            type="text"
                            value={vehicleNumber}
                            onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                            placeholder="e.g. UP 65 AB 1234"
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-mono uppercase text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            LR / Bilty # (बिल्टी नं.)
                          </label>
                          <input
                            type="text"
                            value={lrBiltyNumber}
                            onChange={(e) => setLrBiltyNumber(e.target.value.toUpperCase())}
                            placeholder="LR-9842"
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            E-Way Bill #
                          </label>
                          <input
                            type="text"
                            value={ewayBillNumber}
                            onChange={(e) => setEwayBillNumber(e.target.value.toUpperCase())}
                            placeholder="12-digit E-Way"
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-500 font-medium block mb-0.5">
                            Credit Days (उधार दिन)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={customerCreditDays || ""}
                            onChange={(e) => setCustomerCreditDays(Math.max(0, parseInt(e.target.value) || 0))}
                            placeholder="15 or 30"
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-mono text-slate-800 dark:text-white focus:outline-none focus:border-purple-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Category-Specific Customer Details (Pharmacy: Doctor/Patient) */}
              {catConfig.showDoctor && (
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/50 dark:border-white/5 animate-fadeIn">
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="Doctor Name (e.g. Dr. Verma)"
                    className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-rose-500"
                  />
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Patient Name (Optional)"
                    className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}
            </div>

            {/* Cart Items List */}
            <div className="max-h-[300px] overflow-y-auto overflow-x-hidden space-y-2.5 pr-1 my-2">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-slate-400 dark:text-slate-500">
                  <ShoppingBag size={32} className="mx-auto mb-2 opacity-40 text-emerald-500" />
                  <p className="text-xs font-semibold">Cart is currently empty</p>
                  <p className="text-[11px] mt-0.5">Click products or scan barcode to add</p>
                </div>
              ) : (
                calculatedCart.map((item) => {
                  const isLoose = isLooseUnit(item.unit);
                  const isOfferActive = activeOfferItemId === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-2xl transition-all border text-xs space-y-2 overflow-hidden ${
                        item.isFree
                          ? "bg-emerald-500/5 dark:bg-emerald-500/[0.03] border-emerald-500/30"
                          : "bg-slate-50/70 dark:bg-white/[0.02] border-slate-100 dark:border-white/5"
                      }`}
                    >
                      {/* Top: Product Name (wrapped text) + Remove Button */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-800 dark:text-slate-100 break-words leading-snug">
                            {item.name}
                          </p>
                          {getItemAttributeTag(item) && (
                            <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold truncate mt-0.5">
                              {getItemAttributeTag(item)}
                            </p>
                          )}
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <div className="flex items-center gap-1 bg-white dark:bg-obsidian-950 px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10">
                              <span className="text-[10px] text-slate-400 font-medium">Rate ₹</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.price}
                                onChange={(e) => updateCartItemPrice(item.id, e.target.value)}
                                className="w-14 text-xs font-bold text-slate-900 dark:text-white bg-transparent focus:outline-none font-mono"
                                title="Click to override / edit unit price"
                              />
                              <span className="text-[10px] text-slate-400">/{item.unit || "pc"}</span>
                            </div>

                            {billingMode === "wholesale" && item.wholesalePrice > 0 && (
                              <span className="text-[9.5px] font-bold text-purple-700 bg-purple-100 dark:bg-purple-900/40 px-1.5 py-0.2 rounded border border-purple-200 dark:border-purple-700/50">
                                थोक दर
                              </span>
                            )}

                            <span className="text-[10px] text-slate-400">
                              {isGstBill
                                ? item.gstRate === 0
                                  ? "• 0% GST"
                                  : isInclusive
                                  ? `• Incl. ${item.gstRate ?? (shopSettings?.defaultGstRate || 18)}%`
                                  : `• +GST ${item.gstRate ?? (shopSettings?.defaultGstRate || 18)}%`
                                : "• Non-GST"}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-slate-300 hover:text-rose-500 transition p-1 -mr-1 -mt-1 flex-shrink-0"
                          title="Remove item"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Item Offer Badges & Offer Action Toggle */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {item.isFree && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-emerald-500 text-white shadow-xs">
                            <Gift size={9} /> 100% FREE ITEM
                          </span>
                        )}
                        {!item.isFree && item.itemDiscount > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                            <Tag size={9} /> -₹{item.itemDiscount.toFixed(1)} ({item.discountValue}
                            {item.discountType === "percentage" ? "%" : "₹"} OFF)
                          </span>
                        )}
                        {item.freeGift && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 truncate max-w-[170px]">
                            <Gift size={9} className="shrink-0" /> Gift: {item.freeGift}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => setActiveOfferItemId(isOfferActive ? null : item.id)}
                          className={`ml-auto text-[9.5px] font-semibold px-2 py-0.5 rounded-lg border transition flex items-center gap-1 ${
                            item.isFree || item.itemDiscount > 0 || item.freeGift
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                              : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                          }`}
                          title="Apply item discount or free gift offer"
                        >
                          <Gift size={10} />
                          <span>
                            {item.isFree || item.itemDiscount > 0 || item.freeGift
                              ? "Edit Offer"
                              : "+ Offer / Gift"}
                          </span>
                        </button>
                      </div>

                      {/* Inline Item Offer Mini Drawer */}
                      {isOfferActive && (
                        <div className="p-2.5 rounded-xl bg-white dark:bg-obsidian-950 border border-emerald-500/30 shadow-xs space-y-2 mt-1 animate-fadeIn">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                              <Gift size={12} /> Product Offer & Free Gift:
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveOfferItemId(null)}
                              className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            >
                              ✕ Close
                            </button>
                          </div>

                          {/* 1-Click Free Item Toggle */}
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-white/5">
                            <span className="text-[10px] text-slate-600 dark:text-slate-400">
                              Mark as 100% Free:
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleCartItemFree(item.id)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                                item.isFree
                                  ? "bg-rose-500 text-white border-rose-500"
                                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                              }`}
                            >
                              {item.isFree ? "Remove Free Status" : "🎁 Make Item FREE (₹0.00)"}
                            </button>
                          </div>

                          {!item.isFree && (
                            /* Item Discount Type & Value */
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-white/5">
                              <span className="text-[10px] text-slate-600 dark:text-slate-400">
                                Item Discount:
                              </span>
                              <div className="flex items-center gap-1">
                                <div className="flex rounded-md bg-slate-100 dark:bg-white/5 p-0.5 border border-slate-200 dark:border-white/10">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateCartItemDiscount(
                                        item.id,
                                        "percentage",
                                        item.discountValue || 10
                                      )
                                    }
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                                      item.discountType === "percentage"
                                        ? "bg-emerald-500 text-white shadow-xs"
                                        : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                                    }`}
                                  >
                                    %
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateCartItemDiscount(
                                        item.id,
                                        "flat",
                                        item.discountValue || 20
                                      )
                                    }
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                                      item.discountType === "flat"
                                        ? "bg-emerald-500 text-white shadow-xs"
                                        : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                                    }`}
                                  >
                                    ₹
                                  </button>
                                </div>
                                <input
                                  type="number"
                                  min="0"
                                  value={item.discountValue || ""}
                                  onChange={(e) =>
                                    updateCartItemDiscount(
                                      item.id,
                                      item.discountType === "none" ? "flat" : item.discountType,
                                      e.target.value
                                    )
                                  }
                                  placeholder={item.discountType === "percentage" ? "10%" : "₹20"}
                                  className="w-14 text-right bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg px-1.5 py-0.5 text-[10px] font-bold focus:outline-none focus:border-emerald-500"
                                />
                                {item.discountValue > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => updateCartItemDiscount(item.id, "none", 0)}
                                    className="text-[9px] text-slate-400 hover:text-rose-500 px-1"
                                    title="Clear discount"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Free Gift Note */}
                          <div className="pt-1 border-t border-slate-100 dark:border-white/5 space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
                              <span>Attached Free Gift / Deal:</span>
                              {item.freeGift && (
                                <button
                                  type="button"
                                  onClick={() => updateCartItemFreeGift(item.id, "")}
                                  className="text-[9px] text-slate-400 hover:text-rose-500"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                            <input
                              type="text"
                              value={item.freeGift || ""}
                              onChange={(e) => updateCartItemFreeGift(item.id, e.target.value)}
                              placeholder="e.g. Free 1x Glass Bowl, Buy 1 Get 1..."
                              className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[10px] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      )}

                      {/* Middle: Quantity Stepper + Unit on left, Total Amount on right */}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-white/5">
                        {/* Quantity Manual Input + Stepper */}
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl p-0.5 shadow-xs">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, isLoose ? -0.5 : -1)}
                              className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition"
                              title="Decrease quantity"
                            >
                              <Minus size={11} />
                            </button>

                            <input
                              type="number"
                              step={isLoose ? "any" : "1"}
                              min="0.001"
                              value={item.quantity}
                              onChange={(e) => setManualQuantity(item.id, e.target.value)}
                              onBlur={() => handleQuantityBlur(item.id)}
                              className="w-12 text-center font-bold text-xs bg-transparent text-slate-900 dark:text-white focus:outline-none focus:bg-emerald-50 dark:focus:bg-emerald-500/10 rounded py-0.5"
                              title="Click to type custom weight/quantity"
                            />

                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, isLoose ? 0.5 : 1)}
                              className="w-6 h-6 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition"
                              title="Increase quantity"
                            >
                              <Plus size={11} />
                            </button>
                          </div>

                          {/* Unit Label */}
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                            {item.unit || "pc"}
                          </span>
                        </div>

                        {/* Total item amount */}
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 mr-1">Total:</span>
                          {item.isFree ? (
                            <div className="inline-block text-right">
                              <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                                ₹0.00
                              </span>
                              <span className="block text-[9px] line-through text-slate-400">
                                ₹{item.lineGrossBefore.toFixed(1)}
                              </span>
                            </div>
                          ) : item.itemDiscount > 0 ? (
                            <div className="inline-block text-right">
                              <span className="font-bold text-sm text-slate-900 dark:text-white">
                                ₹{item.itemTotal.toFixed(1)}
                              </span>
                              <span className="block text-[9px] line-through text-slate-400">
                                ₹{item.lineGrossBefore.toFixed(1)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              ₹{item.itemTotal.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Multi-Tier Packaging Selector (Pharmacy Strip, FMCG Pack, Box, Base) */}
                      {(item.hasSecondaryUnit || (storeProfile.showWholesaleInPos && item.packSize > 1)) && (
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-dashed border-slate-200/60 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.01] p-1.5 rounded-xl">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-500 font-medium">Packing:</span>
                            <div className="flex rounded-md bg-white dark:bg-obsidian-950 p-0.5 border border-slate-200 dark:border-white/10 text-[9.5px]">
                              {/* Wholesale Box Button */}
                              {item.packSize > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setCartItemUnitType(item.id, "box")}
                                  className={`px-2 py-0.5 rounded font-bold transition flex items-center gap-1 ${
                                    item.selectedUnitType === "box"
                                      ? "bg-purple-600 text-white shadow-xs"
                                      : "text-slate-600 dark:text-slate-400 hover:text-purple-600"
                                  }`}
                                >
                                  <span>📦 {item.wholesaleUnit || "Box"}</span>
                                </button>
                              )}

                              {/* Secondary Strip Button */}
                              {item.hasSecondaryUnit && (
                                <button
                                  type="button"
                                  onClick={() => setCartItemUnitType(item.id, "secondary")}
                                  className={`px-2 py-0.5 rounded font-bold transition flex items-center gap-1 ${
                                    item.selectedUnitType === "secondary"
                                      ? "bg-teal-600 text-white shadow-xs"
                                      : "text-slate-600 dark:text-slate-400 hover:text-teal-600"
                                  }`}
                                >
                                  <span>📋 {item.secondaryUnit || "Strip"}</span>
                                  <span className="opacity-75">({item.unitsPerSecondary})</span>
                                </button>
                              )}

                              {/* Base Unit Button */}
                              <button
                                type="button"
                                onClick={() => setCartItemUnitType(item.id, "base")}
                                className={`px-2 py-0.5 rounded font-bold transition ${
                                  item.selectedUnitType === "base"
                                    ? "bg-emerald-600 text-white shadow-xs"
                                    : "text-slate-600 dark:text-slate-400 hover:text-emerald-600"
                                }`}
                              >
                                {item.unit || "Pcs"}
                              </button>
                            </div>
                          </div>

                          {item.selectedUnitType === "box" ? (
                            <div className="flex items-center gap-1 text-[11px]">
                              <span className="text-slate-500 text-[10px]">{item.wholesaleUnit || "Boxes"}:</span>
                              <input
                                type="number"
                                min="1"
                                value={item.boxQuantity || 1}
                                onChange={(e) => updateCartItemBoxQuantity(item.id, e.target.value)}
                                className="w-12 bg-white dark:bg-obsidian-950 border border-purple-300 dark:border-purple-800 rounded px-1 py-0.5 font-bold font-mono text-center text-purple-700 dark:text-purple-300 text-xs"
                              />
                              <span className="text-[10px] text-slate-400 font-mono">
                                (={item.quantity} {item.unit})
                              </span>
                            </div>
                          ) : item.selectedUnitType === "secondary" ? (
                            <div className="flex items-center gap-1 text-[11px]">
                              <span className="text-slate-500 text-[10px]">{item.secondaryUnit || "Strips"}:</span>
                              <input
                                type="number"
                                min="1"
                                value={item.secondaryQuantity || 1}
                                onChange={(e) => updateCartItemSecondaryQuantity(item.id, e.target.value)}
                                className="w-12 bg-white dark:bg-obsidian-950 border border-teal-300 dark:border-teal-800 rounded px-1 py-0.5 font-bold font-mono text-center text-teal-700 dark:text-teal-300 text-xs"
                              />
                              <span className="text-[10px] text-slate-400 font-mono">
                                (={item.quantity} {item.unit})
                              </span>
                            </div>
                          ) : (
                            <span className="text-[9.5px] text-slate-400">
                              1 {item.unit || "Unit"} (खुली बिक्री)
                            </span>
                          )}
                        </div>
                      )}

                      {/* Wholesale Minimum Quantity Warning */}
                      {billingMode === "wholesale" &&
                        item.minWholesaleQty > 1 &&
                        Number(item.quantity) < Number(item.minWholesaleQty) && (
                          <div className="text-[9.5px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 px-2 py-1 rounded-lg border border-amber-200 dark:border-amber-900/30 flex items-center gap-1">
                            <AlertTriangle size={11} className="shrink-0 text-amber-500" />
                            <span>
                              Min थोक ऑर्डर: {item.minWholesaleQty} {item.unit}s (वर्तमान में {item.quantity}{" "}
                              {item.unit}s)
                            </span>
                          </div>
                        )}

                      {/* Electronics: Editable IMEI / Serial field on cart item */}
                      {catConfig.showImei && (
                        <div className="pt-1.5 border-t border-dashed border-slate-200/50 dark:border-white/5">
                          <input
                            type="text"
                            placeholder="Device IMEI / Serial # (Print on bill)..."
                            value={item.imeiSerial || ""}
                            onChange={(e) => updateCartItemImei(item.id, e.target.value)}
                            className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[10px] font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      )}

                      {/* Quick Weight Chips for Loose Goods with flex-wrap */}
                      {isLoose && (
                        <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-dashed border-slate-200/50 dark:border-white/5">
                          <span className="text-[9px] text-slate-400 font-medium">Quick:</span>
                          {[0.25, 0.5, 1, 1.5, 2, 5].map((w) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => setManualQuantity(item.id, w)}
                              className={`px-1.5 py-0.5 text-[9px] font-bold rounded-md border transition whitespace-nowrap ${
                                Number(item.quantity) === w
                                  ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                                  : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-500/50"
                              }`}
                            >
                              {w} {item.unit}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Cart Bottom: Calculations, Offers, Payment Mode & Checkout */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/5 space-y-3">
            {/* Bill Summary */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>{isGstBill ? "Taxable Value (बिना टैक्स)" : "Subtotal"}</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>
                  {isGstBill
                    ? isInclusive
                      ? "GST Tax (दाम में शामिल / Incl.)"
                      : "GST Tax (+अलग से जोड़ा)"
                    : "GST Tax (Non-GST Memo)"}
                </span>
                <span
                  className={
                    isGstBill
                      ? "text-slate-800 dark:text-white font-semibold"
                      : "text-slate-400 italic"
                  }
                >
                  {isGstBill ? `₹${taxAmount.toFixed(2)}` : "₹0.00 (Exempt)"}
                </span>
              </div>

              {/* Item Discounts Subtotal (if any) */}
              {totalItemDiscounts > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                  <span className="flex items-center gap-1">
                    <Tag size={11} /> Item Discounts:
                  </span>
                  <span>-₹{totalItemDiscounts.toFixed(2)}</span>
                </div>
              )}

              {/* Store Promotional Scheme (Check Offers) Banner */}
              {storeOffers.length > 0 && (
                <div className="p-2 rounded-xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 border border-amber-500/30 flex items-center justify-between gap-2 shadow-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="p-1.5 rounded-lg bg-amber-500 text-white shrink-0 shadow-xs">
                      <Gift size={13} />
                    </span>
                    <div className="min-w-0">
                      {appliedOffer ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 truncate max-w-[150px]">
                            {appliedOffer.title}
                          </span>
                          <span className="text-[9px] bg-emerald-500 text-white font-bold px-1.5 py-0.2 rounded">
                            Applied ✓
                          </span>
                        </div>
                      ) : (
                        <div>
                          <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight flex items-center gap-1">
                            {eligibleOffers.length > 0 ? (
                              <span className="text-amber-600 dark:text-amber-400 font-extrabold flex items-center gap-1">
                                <Sparkles size={11} className="text-amber-500 shrink-0" />
                                {eligibleOffers.length} Store Offer{eligibleOffers.length > 1 ? "s" : ""} Available!
                              </span>
                            ) : (
                              <span>Store Promotional Offers</span>
                            )}
                          </p>
                          <p className="text-[9.5px] text-slate-500 dark:text-slate-400 truncate">
                            {eligibleOffers.length > 0
                              ? `Bill qualifies! Click Check Offers to apply`
                              : lockedOffers[0]
                              ? `Add ₹${Math.max(0, lockedOffers[0].minBillAmount - rawBaseForBillDiscount).toFixed(0)} more to unlock offer`
                              : `View store offers & schemes`}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1">
                    {appliedOffer ? (
                      <button
                        type="button"
                        onClick={handleRemoveAppliedOffer}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-obsidian-950 text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 transition"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowOffersModal(true)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition flex items-center gap-1 shadow-xs ${
                          eligibleOffers.length > 0
                            ? "bg-amber-500 text-white hover:bg-amber-600 shadow-amber-500/20 animate-pulse"
                            : "bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-amber-500"
                        }`}
                      >
                        <Tag size={11} />
                        <span>Check Offers</span>
                        {eligibleOffers.length > 0 && (
                          <span className="w-3.5 h-3.5 rounded-full bg-white text-amber-700 text-[9px] flex items-center justify-center font-black">
                            {eligibleOffers.length}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Overall Bill Discount & Offers */}
              <div className="pt-1.5 border-t border-dashed border-slate-200/80 dark:border-white/5 space-y-1.5">
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-xs">Bill Discount</span>
                    {/* Discount Mode Switcher */}
                    <div className="flex rounded-md bg-slate-100 dark:bg-white/5 p-0.5 border border-slate-200 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setBillDiscountType("flat")}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                          billDiscountType === "flat"
                            ? "bg-emerald-500 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        ₹ Flat
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillDiscountType("percentage")}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                          billDiscountType === "percentage"
                            ? "bg-emerald-500 text-white shadow-xs"
                            : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        % Off
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      value={billDiscountValue || ""}
                      onChange={(e) =>
                        setBillDiscountValue(Math.max(0, Number(e.target.value) || 0))
                      }
                      placeholder="0"
                      className="w-16 text-right bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                    {billDiscountType === "percentage" && (
                      <span className="text-[10px] text-slate-400 font-mono">
                        (= ₹{calculatedBillDiscount.toFixed(2)})
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Discount Chips */}
                <div className="flex items-center gap-1">
                  <span className="text-[9px] text-slate-400 font-medium">Quick:</span>
                  {(billDiscountType === "percentage"
                    ? [5, 10, 15, 20]
                    : [20, 50, 100, 200]
                  ).map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setBillDiscountValue(amt)}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition ${
                        billDiscountValue === amt
                          ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                          : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-500/50"
                      }`}
                    >
                      {billDiscountType === "percentage" ? `${amt}%` : `₹${amt}`}
                    </button>
                  ))}
                  {billDiscountValue > 0 && (
                    <button
                      type="button"
                      onClick={() => setBillDiscountValue(0)}
                      className="text-[9px] text-slate-400 hover:text-rose-500 ml-auto"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Bill Free Gift / Offer Note */}
                <div className="pt-0.5">
                  {!showBillOfferInput && !billOfferNote ? (
                    <button
                      type="button"
                      onClick={() => setShowBillOfferInput(true)}
                      className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <Gift size={11} /> + Add Free Gift / Offer Note (Prints on Invoice)
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={billOfferNote}
                          onChange={(e) => setBillOfferNote(e.target.value)}
                          placeholder="e.g. Free Steel Bottle on orders > ₹2000, Diwali Gift..."
                          className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg pl-6 pr-2 py-1 text-[11px] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                        />
                        <Gift size={12} className="absolute left-2 top-2 text-emerald-500" />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBillOfferNote("");
                          setShowBillOfferInput(false);
                        }}
                        className="text-slate-400 hover:text-rose-500 text-xs px-1"
                        title="Remove offer note"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Grand Total */}
              <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-white/10">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  Grand Total:
                </span>
                <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Payment Mode Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Payment Mode
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { mode: "Cash", icon: DollarSign },
                  { mode: "UPI", icon: QrCode },
                  { mode: "Card", icon: CreditCard },
                  { mode: "Udhar", icon: BookOpen },
                ].map(({ mode, icon: Icon }) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setPaymentMode(mode);
                      if (mode === "UPI" && cart.length > 0) {
                        setShowUpiModal(true);
                      }
                    }}
                    className={`py-2 px-1 text-[11px] font-semibold rounded-xl flex flex-col items-center justify-center gap-1 border transition ${
                      paymentMode === mode
                        ? "bg-emerald-500 text-white border-emerald-500 shadow-sm"
                        : "bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{mode}</span>
                  </button>
                ))}
              </div>

              {/* Udhar Mode Quick Notification Banner */}
              {paymentMode === "Udhar" && (
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs animate-fadeIn space-y-1">
                  {activeCustomerKhata ? (
                    (() => {
                      const oldBal = Number(activeCustomerKhata.currentBalance || 0);
                      const limit = Number(activeCustomerKhata.creditLimit || 0);
                      const totalAmt = Number((oldBal + grandTotal).toFixed(2));
                      const isExceeded = limit > 0 && totalAmt > limit;

                      return (
                        <div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-600 dark:text-slate-300">
                              Khata: <strong>{activeCustomerKhata.name}</strong>
                            </span>
                            <span className="font-mono text-slate-500">
                              Purana: ₹{oldBal.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[11px] font-bold pt-0.5 border-t border-amber-500/20">
                            <span>Kul Udhar Banega:</span>
                            <span
                              className={`font-mono ${
                                isExceeded
                                  ? "text-rose-600 dark:text-rose-400 underline font-black"
                                  : "text-amber-800 dark:text-amber-300"
                              }`}
                            >
                              ₹{totalAmt.toFixed(2)}
                            </span>
                          </div>
                          {isExceeded && (
                            <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 pt-0.5">
                              <AlertOctagon size={12} /> Limit (₹{limit}) se ₹{(totalAmt - limit).toFixed(2)} zyada!
                            </div>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300">
                      <Info size={12} className="shrink-0" />
                      <span>Udhar bill ke liye Customer ka Name aur Mobile number zaroori hai.</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Checkout Action Button */}
            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={handleCompleteBill}
              className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg ${
                cart.length === 0 || submitting
                  ? "bg-slate-200 dark:bg-white/10 text-slate-400 cursor-not-allowed"
                  : billingMode === "wholesale"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-purple-600/30 active:scale-[0.99]"
                  : isGstBill
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-emerald-500/30 active:scale-[0.99]"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-blue-500/30 active:scale-[0.99]"
              }`}
            >
              {submitting ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  <span>Processing Invoice...</span>
                </>
              ) : (
                <>
                  <Printer size={18} />
                  <span>
                    Print {billingMode === "wholesale" ? "📦 Wholesale " : ""}
                    {isGstBill ? "Tax Invoice" : "Bill"} (₹{grandTotal.toFixed(2)})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Credit Limit Exceeded & Repeat Udhar Alert Modal */}
      {creditAlertModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-obsidian-950/80 backdrop-blur-md animate-fadeIn">
          <div
            className="absolute inset-0"
            onClick={() => setCreditAlertModal((prev) => ({ ...prev, isOpen: false }))}
          />
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-obsidian-900 p-6 sm:p-7 shadow-2xl z-10 animate-pop">
            {/* Close button */}
            <button
              type="button"
              onClick={() => setCreditAlertModal((prev) => ({ ...prev, isOpen: false }))}
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/20 transition"
            >
              <X size={16} />
            </button>

            {/* Icon Header */}
            <div className="text-center">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border shadow-lg mb-3 ${
                  creditAlertModal.type === "EXCEEDED"
                    ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 shadow-rose-500/20"
                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 shadow-amber-500/20"
                }`}
              >
                {creditAlertModal.type === "EXCEEDED" ? (
                  <AlertOctagon className="h-7 w-7 text-rose-600 dark:text-rose-400 animate-pulse" />
                ) : (
                  <AlertTriangle className="h-7 w-7 text-amber-600 dark:text-amber-400" />
                )}
              </div>

              <h3 className="font-heading text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                {creditAlertModal.type === "EXCEEDED"
                  ? "⚠️ Credit Limit Exceeded!"
                  : "📋 Purana Udhar Reminder"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                {creditAlertModal.type === "EXCEEDED"
                  ? "क्रेडिट लिमिट से अधिक उधार बिल चेतावनी"
                  : "पिछला उधार बकाया (2nd Time Udhar Alert)"}
              </p>
            </div>

            {/* Customer Information Badge */}
            <div className="mt-4 p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <User size={15} />
                </div>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {creditAlertModal.customerName}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {creditAlertModal.customerPhone}
                  </span>
                </div>
              </div>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                Udhar Khata
              </span>
            </div>

            {/* Financial Breakdown Grid */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                  Credit Limit (उधार सीमा)
                </span>
                <span className="font-mono font-bold text-sm text-slate-800 dark:text-slate-200">
                  {creditAlertModal.creditLimit > 0
                    ? `₹${creditAlertModal.creditLimit.toFixed(2)}`
                    : "No Limit (Unlimited)"}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                  Purana Udhar (Old Dues)
                </span>
                <span className="font-mono font-bold text-sm text-amber-700 dark:text-amber-400">
                  ₹{creditAlertModal.oldBalance.toFixed(2)}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-medium">
                  Current Bill (Naya Bill)
                </span>
                <span className="font-mono font-bold text-sm text-blue-600 dark:text-blue-400">
                  ₹{creditAlertModal.billAmount.toFixed(2)}
                </span>
              </div>

              <div
                className={`p-2.5 rounded-xl border ${
                  creditAlertModal.type === "EXCEEDED"
                    ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300"
                    : "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300"
                }`}
              >
                <span className="text-[10px] block font-medium">
                  Kul Udhar Hoga (New Total)
                </span>
                <span className="font-mono font-black text-sm">
                  ₹{creditAlertModal.newBalance.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Exceeded Banner or Repeat Udhar Banner */}
            {creditAlertModal.type === "EXCEEDED" ? (
              <div className="mt-3 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-900 dark:text-rose-200 text-xs">
                <div className="flex items-center gap-1.5 font-black text-rose-600 dark:text-rose-400 uppercase tracking-wide text-[11px] mb-1">
                  <AlertOctagon size={14} />
                  <span>Limit Se Zyada: ₹{creditAlertModal.exceededBy.toFixed(2)}</span>
                </div>
                <p className="leading-relaxed text-[11.5px]">
                  Customer ki credit limit <strong>₹{creditAlertModal.creditLimit}</strong> hai. Naya bill banne ke baad kul udhar <strong>₹{creditAlertModal.newBalance.toFixed(2)}</strong> ho jayega.
                </p>
                <p className="mt-1 font-semibold text-[11.5px] text-rose-700 dark:text-rose-300">
                  Kya aap fir bhi Udhar me bill generate karna chahte hain?
                </p>
              </div>
            ) : (
              <div className="mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400 text-[11px] mb-1">
                  <AlertTriangle size={14} />
                  <span>Purana Udhar Note</span>
                </div>
                <p className="leading-relaxed text-[11.5px]">
                  Customer ka purana <strong>₹{creditAlertModal.oldBalance.toFixed(2)}</strong> baaki hai. Naya bill jodkar kul <strong>₹{creditAlertModal.newBalance.toFixed(2)}</strong> udhar ho jayega.
                </p>
                <p className="mt-1 font-semibold text-[11.5px] text-amber-800 dark:text-amber-300">
                  Kya aap is bill ko Udhar me confirm karna chahte hain?
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCreditAlertModal((prev) => ({ ...prev, isOpen: false }))}
                className="py-3 px-3 rounded-xl border border-slate-300 dark:border-white/20 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 font-bold text-xs transition text-center"
              >
                Nahi, Roko / Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreditAlertModal((prev) => ({ ...prev, isOpen: false }));
                  executeBillCreation(activeCustomerKhata);
                }}
                className={`py-3 px-3 rounded-xl font-bold text-xs text-white shadow-lg transition active:scale-[0.98] text-center flex items-center justify-center gap-1.5 ${
                  creditAlertModal.type === "EXCEEDED"
                    ? "bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 shadow-rose-600/30"
                    : "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-emerald-600/30"
                }`}
              >
                <CheckCircle2 size={15} />
                <span>
                  {creditAlertModal.type === "EXCEEDED"
                    ? "Haan, Udhar Banaye"
                    : "Confirm & Bill Banaye"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bill Receipt Modal */}
      {activeReceipt && (
        <BillReceiptModal
          invoice={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      )}

      {/* UPI QR Display Modal */}
      {showUpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/70 backdrop-blur-md">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl animate-scaleUp">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Customer UPI QR Code
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Ask customer to scan using GPay, PhonePe, Paytm, or BHIM
            </p>

            <div className="p-3 bg-white rounded-2xl border border-slate-200 inline-block shadow-sm">
              <img
                src={
                  upiQrUrl ||
                  "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi"
                }
                alt="UPI QR Code"
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="mt-4">
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                ₹{grandTotal.toFixed(2)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                VPA: {shopSettings?.upiId || "Not set in Settings"}
              </p>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                type="button"
                onClick={() => setShowUpiModal(false)}
                className="flex-1 btn text-xs py-2.5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUpiModal(false);
                  handleCompleteBill();
                }}
                className="flex-1 btn-primary text-xs py-2.5"
              >
                Payment Received
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Held / Parked Bills (Multi-Cart) Modal */}
      {showParkedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian-950/75 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 max-w-md w-full shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <PauseCircle size={18} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Held / Parked Bills
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {parkedBills.length} bill{parkedBills.length !== 1 ? "s" : ""} on hold
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowParkedModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[350px] overflow-y-auto space-y-2.5 pr-1 text-xs">
              {parkedBills.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <Clock size={32} className="mx-auto mb-2 opacity-40 text-amber-500" />
                  <p className="font-semibold">No bills on hold</p>
                </div>
              ) : (
                parkedBills.map((parked) => (
                  <div
                    key={parked.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 flex items-center justify-between gap-3 hover:border-amber-500/40 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {parked.customerName}
                        </p>
                        <span className="text-[10px] font-mono text-slate-400">
                          {parked.createdAt}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {parked.cart?.length || 0} item{parked.cart?.length !== 1 ? "s" : ""} •{" "}
                        {parked.cart?.[0]?.name}
                        {parked.cart?.length > 1 ? ` +${parked.cart.length - 1} more` : ""}
                      </p>
                      <p className="text-xs font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                        ₹{Number(parked.total || 0).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResumeParkedBill(parked)}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 transition flex items-center gap-1"
                        title="Resume this bill now"
                      >
                        <PlayCircle size={13} />
                        <span>Resume</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteParkedBill(parked.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition"
                        title="Discard held bill"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowParkedModal(false)}
                className="btn text-xs py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Available Store Offers Modal */}
      {showOffersModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg shadow-2xl my-4 sm:my-8 flex flex-col max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-4rem)] overflow-hidden">
            {/* Sticky Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between shrink-0 bg-white dark:bg-obsidian-900">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Gift size={18} />
                </span>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Available Store Offers & Schemes
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Current Cart Bill:{" "}
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      ₹{rawBaseForBillDiscount.toFixed(2)}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOffersModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 text-sm rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Offers List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {storeOffers.length === 0 ? (
                <div className="p-8 text-center text-slate-400 space-y-2">
                  <Gift size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="text-xs">No active store offers configured yet.</p>
                  <p className="text-[11px] text-slate-400">
                    Owner can add new promotional schemes from the "Offers & Schemes" menu in the sidebar!
                  </p>
                </div>
              ) : (
                storeOffers.map((offer) => {
                  const isEligible = rawBaseForBillDiscount >= (offer.minBillAmount || 0);
                  const isCurrentlyApplied = appliedOffer?._id === offer._id;
                  const shortfall = Math.max(
                    0,
                    (offer.minBillAmount || 0) - rawBaseForBillDiscount
                  );
                  const progressPct =
                    offer.minBillAmount > 0
                      ? Math.min(
                          100,
                          Math.round((rawBaseForBillDiscount / offer.minBillAmount) * 100)
                        )
                      : 100;

                  return (
                    <div
                      key={offer._id}
                      className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                        isCurrentlyApplied
                          ? "bg-emerald-500/10 border-emerald-500 shadow-sm"
                          : isEligible
                          ? "bg-white dark:bg-obsidian-950 border-amber-500/40 shadow-xs hover:border-amber-500"
                          : "bg-slate-50/70 dark:bg-white/[0.02] border-slate-200/60 dark:border-white/5 opacity-75"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                              {offer.title}
                            </span>
                            {offer.code && (
                              <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                                {offer.code}
                              </span>
                            )}
                          </div>
                          {offer.description && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {offer.description}
                            </p>
                          )}
                        </div>

                        {/* Benefit Tag */}
                        <div className="shrink-0 text-right">
                          {offer.discountType === "flat" && (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              ₹{offer.discountValue} FLAT OFF
                            </span>
                          )}
                          {offer.discountType === "percentage" && (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                              {offer.discountValue}% OFF
                            </span>
                          )}
                          {offer.discountType === "free_gift" && (
                            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              🎁 Free Gift
                            </span>
                          )}
                        </div>
                      </div>

                      {offer.freeGift && (
                        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-white/5">
                          <Gift size={12} className="shrink-0" />
                          <span>Includes Gift: {offer.freeGift}</span>
                        </div>
                      )}

                      {/* Threshold & Apply Row */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-white/5">
                        <div className="text-[10.5px]">
                          {isEligible ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 size={12} /> Eligible on ₹{offer.minBillAmount} min order
                            </span>
                          ) : (
                            <div>
                              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                Add ₹{shortfall.toFixed(0)} more to unlock!
                              </span>
                              <div className="w-28 h-1.5 bg-slate-200 dark:bg-white/10 rounded-full mt-1 overflow-hidden">
                                <div
                                  className="h-full bg-amber-500 rounded-full transition-all"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <div>
                          {isCurrentlyApplied ? (
                            <button
                              type="button"
                              onClick={handleRemoveAppliedOffer}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-white hover:bg-rose-600 transition flex items-center gap-1 shadow-xs group"
                            >
                              <span className="group-hover:hidden">Applied ✓</span>
                              <span className="hidden group-hover:inline">Remove ✕</span>
                            </button>
                          ) : isEligible ? (
                            <button
                              type="button"
                              onClick={() => handleApplyStoreOffer(offer)}
                              className="btn-primary text-xs py-1.5 px-3.5 font-bold shadow-md shadow-emerald-500/20 flex items-center gap-1"
                            >
                              <span>Apply Offer</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/5 text-slate-400 border border-slate-200 dark:border-white/10 cursor-not-allowed"
                            >
                              Locked (Min ₹{offer.minBillAmount})
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-obsidian-950/50 shrink-0 flex justify-end">
              <button
                type="button"
                onClick={() => setShowOffersModal(false)}
                className="btn text-xs py-2 px-4"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PosCounter;
