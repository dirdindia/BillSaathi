import React, { useState, useEffect, useRef } from "react";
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
  CheckCircle,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  AlertTriangle
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";
import { INITIAL_PRODUCTS, INITIAL_INVOICES } from "../data/mockData";
import BillReceiptModal from "../components/BillReceiptModal";
import api from "../api";

export const PosCounter = () => {
  const { user, shopSettings } = useAuth();
  const { alert } = useAlert();
  const searchInputRef = useRef(null);

  // Products state (persisted or from mock)
  const [products, setProducts] = useState(() => {
    try {
      const stored = localStorage.getItem("billsaathi_products");
      return stored ? JSON.parse(stored) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // Selected Category filter
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Search query
  const [searchQuery, setSearchQuery] = useState("");

  // Cart state
  const [cart, setCart] = useState([]);

  // Customer info
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Discount
  const [discountAmount, setDiscountAmount] = useState(0);

  // Payment mode: "Cash" | "UPI" | "Card" | "Udhar"
  const [paymentMode, setPaymentMode] = useState("Cash");

  // Receipt Modal state
  const [activeReceipt, setActiveReceipt] = useState(null);

  // UPI QR Dialog
  const [showUpiModal, setShowUpiModal] = useState(false);

  // Focus search input on mount
  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  // Save products to localStorage on change
  useEffect(() => {
    localStorage.setItem("billsaathi_products", JSON.stringify(products));
  }, [products]);

  // Extract unique categories
  const categories = ["All", ...Array.from(new Set(products.map((p) => p.category)))];

  // Filter products by category and query
  const filteredProducts = products.filter((prod) => {
    const matchesCategory = selectedCategory === "All" || prod.category === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      prod.name.toLowerCase().includes(query) ||
      prod.barcode.toLowerCase().includes(query) ||
      (prod.hsn && prod.hsn.includes(query));
    return matchesCategory && matchesSearch;
  });

  // Barcode quick add (if exact barcode scanned)
  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      const matchedByBarcode = products.find(
        (p) => p.barcode === searchQuery.trim() || p.id.toLowerCase() === searchQuery.trim().toLowerCase()
      );
      if (matchedByBarcode) {
        addToCart(matchedByBarcode);
        setSearchQuery("");
      }
    }
  };

  // Add item to Cart
  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert.warning(`"${product.name}" is out of stock!`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          alert.warning(`Only ${product.stock} units available in stock!`);
          return prev;
        }
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          gstRate: product.gstRate || 0,
          hsn: product.hsn,
          quantity: 1,
          maxStock: product.stock,
        },
      ];
    });
  };

  // Update item quantity
  const updateQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            if (newQty > item.maxStock) {
              alert.warning(`Max available stock is ${item.maxStock}`);
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  // Remove single item from cart
  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  // Clear Cart
  const clearCart = async () => {
    if (cart.length === 0) return;
    const confirm = await alert.confirm("Do you want to clear all items in the current cart?", "Clear Cart");
    if (confirm) {
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setDiscountAmount(0);
    }
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Compute GST breakdown
  const taxAmount = cart.reduce((sum, item) => {
    const itemTotal = item.price * item.quantity;
    const rate = Number(item.gstRate || 0);
    // Exclusive or inclusive? Standard: if inclusive, tax = total - (total / (1 + rate/100))
    // Here we compute standard sales GST:
    return sum + (itemTotal * rate) / 100;
  }, 0);

  const grandTotal = Math.max(0, subtotal + taxAmount - Number(discountAmount || 0));

  // Complete and Print Bill
  const handleCompleteBill = () => {
    if (cart.length === 0) {
      alert.warning("Please add at least one product to the cart!");
      return;
    }

    // Generate unique invoice number
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `BS-${dateStr}-${randomSuffix}`;

    const newInvoice = {
      id: invoiceNumber,
      invoiceNumber,
      customer: {
        name: customerName.trim() || "Walk-in Customer",
        phone: customerPhone.trim() || "N/A",
      },
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
        gstRate: item.gstRate,
        total: item.price * item.quantity,
      })),
      subtotal,
      taxAmount,
      discount: Number(discountAmount) || 0,
      totalAmount: grandTotal,
      paymentMethod: paymentMode,
      paymentStatus: paymentMode === "Udhar" ? "pending" : "paid",
      shop: user?.shop || "672772591e1d3e8a94cb0001",
      billedBy: user?.name || "Cashier",
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    // Deduct stock in products
    setProducts((prev) =>
      prev.map((prod) => {
        const cartItem = cart.find((c) => c.id === prod.id);
        if (cartItem) {
          return {
            ...prod,
            stock: Math.max(0, prod.stock - cartItem.quantity),
          };
        }
        return prod;
      })
    );

    // Save invoice to storage
    try {
      const storedInvoices = localStorage.getItem("billsaathi_invoices");
      const currentInvoices = storedInvoices ? JSON.parse(storedInvoices) : INITIAL_INVOICES;
      const updated = [newInvoice, ...currentInvoices];
      localStorage.setItem("billsaathi_invoices", JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    // Dynamic API Sync with Backend (Triggers Global Loader & Interceptors)
    try {
      const validGstRates = [0, 5, 12, 18, 28];
      api
        .post("/bills", {
          shop: user?.shop,
          customer: {
            name: customerName.trim() || "Walk-in Customer",
            phone: customerPhone.trim() || "",
          },
          items: cart.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            unitPrice: i.price,
            gstRate: validGstRates.includes(Number(i.gstRate)) ? Number(i.gstRate) : 18,
          })),
          discount: Number(discountAmount) || 0,
          paymentMethod: paymentMode === "Udhar" ? "Credit/Khata" : paymentMode,
          paymentStatus: paymentMode === "Udhar" ? "pending" : "paid",
          notes: `Billed by ${user?.name || "Cashier"}`,
        })
        .then((res) => {
          if (res.data?.bill?.invoiceNumber) {
            console.log("Invoice synced with backend server:", res.data.bill.invoiceNumber);
          }
        })
        .catch((err) => {
          console.warn("Backend invoice sync fallback to local:", err.message);
        });
    } catch (apiErr) {
      console.error("API error during bill creation:", apiErr);
    }

    // Reset cart
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setDiscountAmount(0);

    // Open receipt modal
    setActiveReceipt(newInvoice);
    alert.success(`Bill #${invoiceNumber} completed successfully!`);
  };

  // UPI QR Data
  const upiQrData = shopSettings.upiId
    ? `upi://pay?pa=${shopSettings.upiId}&pn=${encodeURIComponent(shopSettings.upiName || shopSettings.storeName)}&am=${grandTotal.toFixed(2)}&cu=INR`
    : "";
  const upiQrUrl = upiQrData
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(upiQrData)}`
    : "";

  return (
    <div className="p-3 sm:p-6 space-y-4 max-w-7xl mx-auto">
      
      {/* Top Banner / Rapid Billing Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent p-4 rounded-2xl border border-emerald-500/20">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Rapid POS Counter</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
              15s Billing
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scan barcode or search product to add instantly to customer cart
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (searchInputRef.current) searchInputRef.current.focus();
            }}
            className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50 transition flex items-center gap-1.5"
          >
            <Barcode size={15} className="text-emerald-500" />
            <span>Barcode Ready [F2]</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: Left (Catalog) + Right (Cart & Checkout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left Column: Product Search, Category Filter, Product Grid (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Search Bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search size={18} />
            </span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search by product name, barcode scan, or HSN code..."
              className="input pl-10 pr-24 py-3 text-sm shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-12 pr-2 flex items-center text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                Clear
              </button>
            )}
            <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <Barcode size={20} className="text-emerald-500" />
            </span>
          </div>

          {/* Category Pills Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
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

          {/* Products Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[580px] overflow-y-auto pr-1">
            {filteredProducts.map((product) => {
              const isOutOfStock = product.stock <= 0;
              const isLowStock = product.stock > 0 && product.stock <= 10;

              return (
                <div
                  key={product.id}
                  onClick={() => !isOutOfStock && addToCart(product)}
                  className={`p-3.5 rounded-2xl border transition-all text-left flex flex-col justify-between group select-none ${
                    isOutOfStock
                      ? "bg-slate-100/50 dark:bg-white/[0.02] border-slate-200/50 dark:border-white/5 opacity-50 cursor-not-allowed"
                      : "bg-white dark:bg-obsidian-900 border-slate-200/80 dark:border-white/10 hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/10 cursor-pointer active:scale-[0.98]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 truncate">
                        {product.category}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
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

                    <h3 className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 group-hover:text-emerald-500 transition line-clamp-2">
                      {product.name}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400">₹</span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {product.price}
                      </span>
                      <span className="text-[10px] text-slate-400 ml-1">
                        /{product.unit || "unit"}
                      </span>
                    </div>

                    <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition">
                      <Plus size={14} />
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-400 dark:text-slate-500">
                <p className="text-sm">No products found matching "{searchQuery}"</p>
                <p className="text-xs mt-1">Check barcode or add a new item in Inventory</p>
              </div>
            )}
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

            {/* Quick Customer Info (Optional) */}
            <div className="grid grid-cols-2 gap-2 my-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/5 text-xs">
              <div className="relative">
                <Phone size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="Cust Phone (WhatsApp)"
                  className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl pl-7 pr-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="relative">
                <User size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name"
                  className="w-full bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-xl pl-7 pr-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Cart Items List */}
            <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1 my-2">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-slate-400 dark:text-slate-500">
                  <ShoppingBag size={32} className="mx-auto mb-2 opacity-40 text-emerald-500" />
                  <p className="text-xs font-semibold">Cart is currently empty</p>
                  <p className="text-[11px] mt-0.5">Click products or scan barcode to add</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-slate-100 dark:border-white/5 text-xs"
                  >
                    <div className="flex-1 pr-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {item.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        ₹{item.price} each {item.gstRate ? `(GST ${item.gstRate}%)` : ""}
                      </p>
                    </div>

                    {/* Quantity Stepper */}
                    <div className="flex items-center gap-1.5 bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="w-6 text-center font-bold text-xs text-slate-800 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-5 h-5 flex items-center justify-center rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <Plus size={11} />
                      </button>
                    </div>

                    {/* Total item amount */}
                    <div className="w-16 text-right font-bold text-slate-900 dark:text-white pl-2">
                      ₹{(item.price * item.quantity).toFixed(1)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="ml-2 text-slate-300 hover:text-rose-500 transition"
                      title="Remove item"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Cart Bottom: Calculations, Payment Mode & Checkout */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/5 space-y-3">
            
            {/* Bill Summary */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>GST Tax (calculated)</span>
                <span>₹{taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                <span>Discount (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                  placeholder="0"
                  className="w-20 text-right bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-0.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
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
            </div>

            {/* Checkout Action Button */}
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleCompleteBill}
              className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg ${
                cart.length === 0
                  ? "bg-slate-200 dark:bg-white/10 text-slate-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-emerald-500/30 active:scale-[0.99]"
              }`}
            >
              <Printer size={18} />
              <span>Complete & Print Thermal Bill (₹{grandTotal.toFixed(2)})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Instant Thermal Receipt Modal */}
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
                src={upiQrUrl || "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=upi"}
                alt="UPI QR Code"
                className="w-48 h-48 mx-auto"
              />
            </div>

            <div className="mt-4">
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                ₹{grandTotal.toFixed(2)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                VPA: {shopSettings.upiId || "Not set in Settings"}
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
    </div>
  );
};

export default PosCounter;

