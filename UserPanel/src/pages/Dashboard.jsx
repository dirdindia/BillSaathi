import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  Receipt,
  Users,
  Plus,
  ArrowUpRight,
  ArrowRight,
  Zap,
  CreditCard,
  QrCode,
  DollarSign,
  Package,
  Calendar,
  BarChart3,
  LineChart,
  RefreshCw,
  Clock,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";
import BillReceiptModal from "../components/BillReceiptModal";
import api from "../api";

export const Dashboard = () => {
  const { user, shopSettings } = useAuth();
  const { alert } = useAlert();

  // Data States
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loadingInventory, setLoadingInventory] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [restockingId, setRestockingId] = useState(null);

  // Revenue Analytics Graph & Real KPI State
  const [graphPeriod, setGraphPeriod] = useState("week"); // 'week' | 'month' | 'year'
  const [chartType, setChartType] = useState("area"); // 'area' | 'bar'
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [kpiTimeframe, setKpiTimeframe] = useState("today"); // 'today' | 'yesterday' | 'month' | 'allTime'
  const [kpiStats, setKpiStats] = useState({
    today: { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
    yesterday: { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
    month: { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
    allTime: { revenue: 0, billsCount: 0, cash: 0, upi: 0, udhar: 0 },
  });
  const [analyticsData, setAnalyticsData] = useState({
    totalPeriodRevenue: 0,
    totalPeriodBills: 0,
    maxRevenue: 0,
    avgDailyRevenue: 0,
    dataPoints: [],
  });

  // 1. Fetch Live Inventory for accurate Low Stock & Total Stock alerts
  const fetchInventory = () => {
    setLoadingInventory(true);
    api
      .get("/inventory?limit=100")
      .then((res) => {
        if (res.data?.products && Array.isArray(res.data.products)) {
          setProducts(res.data.products);
        }
      })
      .catch((err) => {
        console.warn("Dashboard inventory fetch skipped:", err.message);
      })
      .finally(() => setLoadingInventory(false));
  };

  // 2. Fetch Latest Invoices for recent sales list
  const fetchRecentInvoices = () => {
    api
      .get("/bills?limit=6")
      .then((res) => {
        if (res.data?.bills && Array.isArray(res.data.bills)) {
          const apiBills = res.data.bills.map((b) => ({
            id: b._id || b.invoiceNumber,
            _id: b._id,
            invoiceNumber: b.invoiceNumber,
            billType: b.billType || (Number(b.taxAmount || 0) > 0 ? "gst" : "non-gst"),
            isGstBill: b.isGstBill ?? (b.billType === "gst" || Number(b.taxAmount || 0) > 0),
            shopSnapshot: b.shopSnapshot,
            shop: b.shop,
            customer: b.customer || { name: "Walk-in Customer", phone: "" },
            items: b.items || [],
            subtotal: b.subtotal || b.totalAmount,
            taxAmount: b.taxAmount || 0,
            discount: b.discount || 0,
            totalAmount: b.totalAmount,
            paymentMethod: b.paymentMethod === "Credit/Khata" ? "Udhar" : b.paymentMethod,
            paymentStatus: b.paymentStatus || "paid",
            billedBy: b.createdBy?.name || "Counter POS",
            createdAt: b.createdAt
              ? new Date(b.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Today",
          }));
          setInvoices(apiBills);
        }
      })
      .catch((err) => {
        console.warn("Dashboard bills fetch skipped:", err.message);
      });
  };

  // 3. Fetch Revenue Analytics for Graph (Week, Month, Year) & Live Store KPIs
  const fetchAnalytics = (period = graphPeriod) => {
    setLoadingAnalytics(true);
    api
      .get(`/bills/analytics?period=${period}`)
      .then((res) => {
        if (res.data?.success) {
          setAnalyticsData({
            totalPeriodRevenue: res.data.totalPeriodRevenue || 0,
            totalPeriodBills: res.data.totalPeriodBills || 0,
            maxRevenue: res.data.maxRevenue || 0,
            avgDailyRevenue: res.data.avgDailyRevenue || 0,
            dataPoints: res.data.dataPoints || [],
          });
          if (res.data.kpiSummary) {
            setKpiStats(res.data.kpiSummary);
          }
        }
      })
      .catch((err) => {
        console.warn("Analytics fetch error, calculating locally:", err.message);
      })
      .finally(() => setLoadingAnalytics(false));
  };

  useEffect(() => {
    fetchInventory();
    fetchRecentInvoices();
  }, []);

  useEffect(() => {
    fetchAnalytics(graphPeriod);
  }, [graphPeriod]);

  // Quick Restock (+10 units) handler from Dashboard
  const handleQuickRestock = async (product, delta = 10) => {
    setRestockingId(product._id || product.id);
    try {
      const res = await api.patch(`/inventory/${product._id || product.id}/stock`, {
        delta,
      });
      if (res.data?.success) {
        alert.success(`Restocked +${delta} ${product.unit || "units"} for ${product.name}!`);
        // Update local products list
        setProducts((prev) =>
          prev.map((p) =>
            (p._id || p.id) === (product._id || product.id)
              ? { ...p, stock: (p.stock || 0) + delta }
              : p
          )
        );
      }
    } catch (err) {
      alert.error(err.response?.data?.message || "Failed to update stock");
    } finally {
      setRestockingId(null);
    }
  };

  // Accurate Low Stock & Out of Stock Classification
  const { lowStockProducts, outOfStockCount, lowStockCount } = useMemo(() => {
    const list = products.filter((p) => {
      const threshold = Number(p.minStockAlert ?? 10);
      return Number(p.stock) <= threshold;
    });

    // Sort: 0 stock items first, then lowest stock
    list.sort((a, b) => Number(a.stock) - Number(b.stock));

    const outCount = list.filter((p) => Number(p.stock) <= 0).length;
    const lowCount = list.filter((p) => Number(p.stock) > 0).length;

    return {
      lowStockProducts: list,
      outOfStockCount: outCount,
      lowStockCount: lowCount,
    };
  }, [products]);

  // Live KPI Calculations from Backend Aggregation
  const activeKpi = kpiStats[kpiTimeframe] || kpiStats.today;
  const currentRevenue = Number(activeKpi.revenue || 0);
  const currentBills = Number(activeKpi.billsCount || 0);
  const currentCash = Number(activeKpi.cash || 0);
  const currentUpi = Number(activeKpi.upi || 0);
  const currentUdhar = Number(activeKpi.udhar || 0);

  // SVG Chart Dimensions & Coordinates
  const chartPoints = analyticsData.dataPoints;
  const maxVal = Math.max(analyticsData.maxRevenue, 100);
  const chartHeight = 240;
  const chartWidth = 720;
  const paddingX = 45;
  const paddingY = 32;

  const pointsCoords = useMemo(() => {
    if (!chartPoints.length) return [];
    const count = chartPoints.length;
    return chartPoints.map((pt, i) => {
      const x =
        count === 1
          ? chartWidth / 2
          : paddingX + (i / (count - 1)) * (chartWidth - paddingX * 2);
      const y =
        chartHeight -
        paddingY -
        (pt.revenue / maxVal) * (chartHeight - paddingY * 2);
      return { ...pt, x, y };
    });
  }, [chartPoints, maxVal]);

  // Generate SVG Path for Area & Line
  const areaSvgPath = useMemo(() => {
    if (pointsCoords.length < 2) return "";
    let d = `M ${pointsCoords[0].x} ${pointsCoords[0].y}`;
    for (let i = 1; i < pointsCoords.length; i++) {
      const prev = pointsCoords[i - 1];
      const curr = pointsCoords[i];
      const cp1x = prev.x + (curr.x - prev.x) / 2;
      const cp1y = prev.y;
      const cp2x = prev.x + (curr.x - prev.x) / 2;
      const cp2y = curr.y;
      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${curr.x} ${curr.y}`;
    }
    const bottomY = chartHeight - paddingY;
    const closed = `${d} L ${pointsCoords[pointsCoords.length - 1].x} ${bottomY} L ${pointsCoords[0].x} ${bottomY} Z`;
    return { linePath: d, areaPath: closed };
  }, [pointsCoords]);

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-xl shadow-emerald-500/15">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold mb-3">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              <span>Shop Owner Admin HQ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Namaste, {user?.name || "Store Owner"}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mt-1">
              Live business analytics for <strong>{shopSettings.storeName}</strong>. Revenue graphs, stock warnings & POS billing are active.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/pos"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-emerald-700 font-bold text-xs sm:text-sm hover:bg-emerald-50 transition shadow-lg active:scale-95"
            >
              <Zap size={18} className="fill-emerald-600 text-emerald-600" />
              <span>Launch 15s POS Billing</span>
            </Link>
          </div>
        </div>

        {/* Decorative background shapes */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      </div>

      {/* Real KPI Header & Timeframe Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Store Performance Metrics</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              Live Real-Time
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real POS billing volume, revenue figures and payment mode split
          </p>
        </div>

        {/* Timeframe Switcher Tabs */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 text-xs font-bold shadow-xs">
          <button
            type="button"
            onClick={() => setKpiTimeframe("today")}
            className={`px-3 py-1.5 rounded-xl transition ${
              kpiTimeframe === "today"
                ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setKpiTimeframe("yesterday")}
            className={`px-3 py-1.5 rounded-xl transition ${
              kpiTimeframe === "yesterday"
                ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Yesterday
          </button>
          <button
            type="button"
            onClick={() => setKpiTimeframe("month")}
            className={`px-3 py-1.5 rounded-xl transition ${
              kpiTimeframe === "month"
                ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setKpiTimeframe("allTime")}
            className={`px-3 py-1.5 rounded-xl transition ${
              kpiTimeframe === "allTime"
                ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm font-black"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            All-Time
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Revenue */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {kpiTimeframe === "today"
                ? "Today's Revenue"
                : kpiTimeframe === "yesterday"
                ? "Yesterday's Revenue"
                : kpiTimeframe === "month"
                ? "This Month's Revenue"
                : "All-Time Revenue"}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              ₹{currentRevenue.toLocaleString("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </p>
            {/* Quick Multi-Timeframe Snapshot */}
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-white/5 flex flex-wrap gap-x-2 gap-y-1 text-[10.5px]">
              <span className="text-slate-500">
                Today: <strong className="text-slate-800 dark:text-slate-200">₹{Number(kpiStats.today.revenue).toLocaleString("en-IN")}</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-slate-500">
                Yest: <strong className="text-slate-800 dark:text-slate-200">₹{Number(kpiStats.yesterday.revenue).toLocaleString("en-IN")}</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-slate-500">
                Month: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">₹{Number(kpiStats.month.revenue).toLocaleString("en-IN")}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Metric 2: Total Bills */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {kpiTimeframe === "today"
                ? "Today's Bills"
                : kpiTimeframe === "yesterday"
                ? "Yesterday's Bills"
                : kpiTimeframe === "month"
                ? "Month's Bills"
                : "Total Bills"}
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Receipt size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {currentBills} Bills
            </p>
            {/* Quick Multi-Timeframe Bills Snapshot */}
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-white/5 flex flex-wrap gap-x-2 gap-y-1 text-[10.5px]">
              <span className="text-slate-500">
                Today: <strong className="text-slate-800 dark:text-slate-200">{kpiStats.today.billsCount}</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-slate-500">
                Yest: <strong className="text-slate-800 dark:text-slate-200">{kpiStats.yesterday.billsCount}</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="text-slate-500">
                Month: <strong className="text-teal-600 dark:text-teal-400 font-bold">{kpiStats.month.billsCount}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Metric 3: Cash vs Digital */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Payment Mode Split
            </span>
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <QrCode size={18} />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">💵 Cash:</span>
              <span className="font-bold text-slate-800 dark:text-white">
                ₹{currentCash.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">📱 UPI / Card:</span>
              <span className="font-bold text-slate-800 dark:text-white">
                ₹{currentUpi.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              </span>
            </div>
            {currentUdhar > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-amber-600 dark:text-amber-400">📒 Udhar:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  ₹{currentUdhar.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                </span>
              </div>
            )}
            <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all"
                style={{
                  width:
                    currentRevenue > 0
                      ? `${Math.min(100, Math.max(0, (currentCash / currentRevenue) * 100))}%`
                      : "50%",
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Metric 4: Low Stock Alert (Accurate & Synchronized) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Stock Warnings
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                outOfStockCount > 0
                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              <AlertTriangle size={18} />
            </div>
          </div>
          <div className="mt-4">
            <p
              className={`text-2xl sm:text-3xl font-black ${
                outOfStockCount > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {lowStockProducts.length} Items
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 font-semibold">
              {outOfStockCount > 0 && (
                <span className="text-rose-600 font-bold">
                  {outOfStockCount} Out of Stock •{" "}
                </span>
              )}
              <span>{lowStockCount} Low Stock</span>
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DYNAMIC REVENUE ANALYTICS GRAPH (Week, Month, Year Switcher)             */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        {/* Graph Header with Period Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <TrendingUp size={18} />
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Revenue & Sales Analytics
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Live sales performance trends across{" "}
              <strong className="text-slate-700 dark:text-slate-200">
                {graphPeriod === "week"
                  ? "Last 7 Days"
                  : graphPeriod === "month"
                  ? "Current Month"
                  : "Annual (12 Months)"}
              </strong>
            </p>
          </div>

          {/* Controls: Period Tabs & Chart Type Toggle */}
          <div className="flex items-center gap-2">
            {/* Chart Type Icon Toggle (Area vs Bar) */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/5">
              <button
                type="button"
                onClick={() => setChartType("area")}
                className={`p-1.5 rounded-lg transition ${
                  chartType === "area"
                    ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                }`}
                title="Area Chart"
              >
                <LineChart size={15} />
              </button>
              <button
                type="button"
                onClick={() => setChartType("bar")}
                className={`p-1.5 rounded-lg transition ${
                  chartType === "bar"
                    ? "bg-white dark:bg-obsidian-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-white"
                }`}
                title="Bar Chart"
              >
                <BarChart3 size={15} />
              </button>
            </div>

            {/* Week / Month / Year Switcher Tabs */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setGraphPeriod("week")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  graphPeriod === "week"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Week (7 Days)
              </button>
              <button
                type="button"
                onClick={() => setGraphPeriod("month")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  graphPeriod === "month"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Month (4 Weeks)
              </button>
              <button
                type="button"
                onClick={() => setGraphPeriod("year")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  graphPeriod === "year"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Year (12 Months)
              </button>
            </div>
          </div>
        </div>

        {/* Metrics Bar above Chart */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-white/[0.02] p-3 rounded-2xl border border-slate-100 dark:border-white/5 text-xs">
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">
              Period Total Revenue
            </span>
            <strong className="text-base font-black text-slate-900 dark:text-white font-mono">
              ₹
              {Number(analyticsData.totalPeriodRevenue).toLocaleString("en-IN", {
                minimumFractionDigits: 0,
              })}
            </strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">
              Invoices Generated
            </span>
            <strong className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {analyticsData.totalPeriodBills} Bills
            </strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">
              Average Rate
            </span>
            <strong className="text-base font-black text-slate-800 dark:text-slate-200 font-mono">
              ₹
              {Number(analyticsData.avgDailyRevenue).toLocaleString("en-IN", {
                minimumFractionDigits: 0,
              })}
            </strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">
              Peak Sales
            </span>
            <strong className="text-base font-black text-teal-600 dark:text-teal-400 font-mono">
              ₹
              {Number(analyticsData.maxRevenue).toLocaleString("en-IN", {
                minimumFractionDigits: 0,
              })}
            </strong>
          </div>
        </div>

        {/* SVG Interactive Chart Canvas */}
        <div className="relative pt-6 pb-2 overflow-x-auto">
          {loadingAnalytics ? (
            <div className="h-64 flex items-center justify-center text-slate-400">
              <RefreshCw size={20} className="animate-spin text-emerald-500 mr-2" />
              <span className="text-xs">Loading sales trends...</span>
            </div>
          ) : (
            <div className="min-w-[620px] relative">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-64 select-none"
              >
                <defs>
                  {/* Emerald Gradient for Area Fill */}
                  <linearGradient
                    id="emeraldAreaGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                    <stop offset="60%" stopColor="#059669" stopOpacity="0.1" />
                    <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                  </linearGradient>

                  {/* Bar Fill Gradient */}
                  <linearGradient
                    id="barGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#0d9488" />
                  </linearGradient>
                </defs>

                {/* Horizontal Guide Grid Lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
                  const y =
                    chartHeight -
                    paddingY -
                    pct * (chartHeight - paddingY * 2);
                  const guideVal = Math.round(maxVal * pct);
                  return (
                    <g key={idx}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={chartWidth - paddingX}
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-white/5"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={paddingX - 6}
                        y={y + 3}
                        textAnchor="end"
                        className="text-[9px] fill-slate-400 font-mono"
                      >
                        ₹{guideVal >= 1000 ? `${(guideVal / 1000).toFixed(0)}k` : guideVal}
                      </text>
                    </g>
                  );
                })}

                {/* Area / Line Chart View */}
                {chartType === "area" && areaSvgPath && (
                  <>
                    {/* Shaded Area Fill */}
                    <path
                      d={areaSvgPath.areaPath}
                      fill="url(#emeraldAreaGradient)"
                    />
                    {/* Smooth Stroke Line */}
                    <path
                      d={areaSvgPath.linePath}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </>
                )}

                {/* Bar Chart View */}
                {chartType === "bar" && (
                  <g>
                    {pointsCoords.map((pt, idx) => {
                      const barWidth = Math.max(
                        16,
                        Math.min(
                          48,
                          (chartWidth - paddingX * 2) / pointsCoords.length - 12
                        )
                      );
                      const barHeight = Math.max(
                        3,
                        (pt.revenue / maxVal) * (chartHeight - paddingY * 2)
                      );
                      const barY = chartHeight - paddingY - barHeight;
                      const barX = pt.x - barWidth / 2;

                      return (
                        <rect
                          key={idx}
                          x={barX}
                          y={barY}
                          width={barWidth}
                          height={barHeight}
                          rx="6"
                          fill="url(#barGradient)"
                          className="hover:opacity-85 transition cursor-pointer"
                          onMouseEnter={() => setHoveredPoint(pt)}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />
                      );
                    })}
                  </g>
                )}

                {/* Data Points (Dots & Hover Rings for Line Mode) */}
                {chartType === "area" &&
                  pointsCoords.map((pt, idx) => (
                    <g
                      key={idx}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredPoint(pt)}
                      onMouseLeave={() => setHoveredPoint(null)}
                    >
                      {/* Transparent Hover Hitbox */}
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />

                      {/* Outer Glow on Hover */}
                      {hoveredPoint?.label === pt.label && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="9"
                          fill="#10b981"
                          fillOpacity="0.25"
                        />
                      )}

                      {/* Center Dot */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="4.5"
                        fill="#ffffff"
                        stroke="#059669"
                        strokeWidth="2.5"
                      />
                    </g>
                  ))}

                {/* X-Axis Labels */}
                {pointsCoords.map((pt, idx) => (
                  <text
                    key={idx}
                    x={pt.x}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    className="text-[10px] font-bold fill-slate-500 dark:fill-slate-400 select-none"
                  >
                    {pt.shortLabel || pt.label}
                  </text>
                ))}
              </svg>

              {/* Hover Floating Tooltip with Smart Boundary Clamping (Zero Cut-Off) */}
              {hoveredPoint && (() => {
                const isNearTop = hoveredPoint.y < 90;
                const isNearLeft = hoveredPoint.x < 110;
                const isNearRight = hoveredPoint.x > chartWidth - 110;

                let transformClass = "-translate-x-1/2";
                if (isNearLeft) transformClass = "translate-x-2";
                else if (isNearRight) transformClass = "-translate-x-[96%]";

                const verticalClass = isNearTop
                  ? "translate-y-3"
                  : "-translate-y-full -translate-y-3";

                return (
                  <div
                    className={`absolute pointer-events-none z-30 bg-slate-900/95 backdrop-blur-md text-white p-3 rounded-2xl shadow-2xl border border-slate-700/80 text-xs transition-all duration-150 ${transformClass} ${verticalClass}`}
                    style={{
                      left: `${(hoveredPoint.x / chartWidth) * 100}%`,
                      top: `${(hoveredPoint.y / chartHeight) * 100}%`,
                      minWidth: "150px",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 mb-1.5">
                      <span className="font-bold text-[11px] text-emerald-400">
                        {hoveredPoint.label}
                      </span>
                      {hoveredPoint.dateStr && hoveredPoint.dateStr !== hoveredPoint.label && (
                        <span className="text-[9.5px] text-slate-400 font-mono">
                          {hoveredPoint.dateStr}
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[10px] text-slate-400">Revenue:</span>
                      <span className="text-sm font-black font-mono text-white">
                        ₹{Number(hoveredPoint.revenue).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 mt-0.5">
                      <span className="text-[10px] text-slate-400">Bills:</span>
                      <span className="text-[11px] font-bold text-emerald-400 font-mono">
                        {hoveredPoint.billsCount} bill{hoveredPoint.billsCount !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Two Column Layout: Recent Bills + Accurately Fixed Low Stock Warnings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Recent Invoices (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
            <div>
              <h2 className="font-black text-base text-slate-900 dark:text-white tracking-tight">
                Recent Sales & Invoices
              </h2>
              <p className="text-xs text-slate-500">Live invoices from all counters</p>
            </div>
            <Link
              to="/invoices"
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-white/5 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="pb-2.5">Invoice #</th>
                  <th className="pb-2.5">Customer</th>
                  <th className="pb-2.5">Items</th>
                  <th className="pb-2.5">Payment</th>
                  <th className="pb-2.5 text-right">Amount</th>
                  <th className="pb-2.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-400">
                      No invoices created yet. Start billing at POS!
                    </td>
                  </tr>
                ) : (
                  invoices.slice(0, 6).map((inv) => (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition"
                    >
                      <td className="py-3 font-mono font-bold text-slate-900 dark:text-white">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300 font-medium">
                        {inv.customer?.name || "Walk-in"}
                      </td>
                      <td className="py-3 text-slate-500">
                        {inv.items?.length || 1} items
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${
                            inv.paymentMethod === "Udhar"
                              ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          }`}
                        >
                          {inv.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 text-right font-black font-mono text-slate-950 dark:text-white">
                        ₹{Number(inv.totalAmount).toFixed(1)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(inv)}
                          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          Slip
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Low Stock Warnings (5 cols) - ACCURATELY FIXED */}
        <div className="lg:col-span-5 bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-white/10 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
            <div>
              <h2 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
                <span>Low Stock Warning</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    outOfStockCount > 0
                      ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                      : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  }`}
                >
                  {lowStockProducts.length} Items
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Products needing immediate supplier reorder
              </p>
            </div>
            <Link
              to="/inventory"
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Inventory</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {loadingInventory ? (
              <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2">
                <RefreshCw size={16} className="animate-spin text-emerald-500" />
                <span className="text-xs">Checking inventory stock levels...</span>
              </div>
            ) : lowStockProducts.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 size={24} />
                </div>
                <p className="font-bold text-sm text-slate-800 dark:text-white">
                  Stock Levels Healthy!
                </p>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  All products are currently above their reorder threshold.
                </p>
              </div>
            ) : (
              lowStockProducts.map((p) => {
                const stockVal = Number(p.stock || 0);
                const isOut = stockVal <= 0;
                const unit = p.unit || "Piece";
                const isRestocking = restockingId === (p._id || p.id);

                return (
                  <div
                    key={p._id || p.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border text-xs transition ${
                      isOut
                        ? "bg-rose-500/5 border-rose-500/25"
                        : "bg-amber-500/5 border-amber-500/25"
                    }`}
                  >
                    <div className="space-y-0.5 max-w-[180px] sm:max-w-[220px]">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {p.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {p.category || "General"} • Selling: ₹{p.price}
                      </p>
                      <p className="text-[9px] text-slate-500 font-mono">
                        Alert Threshold: {p.minStockAlert || 10} {unit}
                      </p>
                    </div>

                    <div className="text-right flex flex-col items-end gap-1.5">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-lg border ${
                          isOut
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
                        }`}
                      >
                        {isOut ? "OUT OF STOCK" : `${stockVal} ${unit} left`}
                      </span>

                      {/* Quick +10 Restock Button */}
                      <button
                        type="button"
                        disabled={isRestocking}
                        onClick={() => handleQuickRestock(p, 10)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white dark:bg-obsidian-950 border border-slate-200 dark:border-white/10 hover:border-emerald-500 text-emerald-600 dark:text-emerald-400 transition shadow-xs active:scale-95 disabled:opacity-50"
                        title="Quickly add +10 stock"
                      >
                        <Plus size={10} />
                        <span>{isRestocking ? "Adding..." : "+10 Stock"}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Printable Receipt Preview Modal */}
      {selectedReceipt && (
        <BillReceiptModal
          invoice={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
};

export default Dashboard;
