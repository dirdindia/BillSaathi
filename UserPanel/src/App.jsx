import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, NavLink } from "react-router-dom";
import { Zap, Receipt, BookOpen, Percent, Package, LayoutDashboard } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AlertProvider } from "./context/AlertContext";
import GlobalLoader from "./components/GlobalLoader";

// Components
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import PosCounter from "./pages/PosCounter";
import Inventory from "./pages/Inventory";
import Invoices from "./pages/Invoices";
import StaffManagement from "./pages/StaffManagement";
import Settings from "./pages/Settings";
import Offers from "./pages/Offers";
import GstReports from "./pages/GstReports";
import { CustomerKhata } from "./pages/CustomerKhata";
import { ByajKhata } from "./pages/ByajKhata";

/**
 * Mobile Bottom Navigation Bar (Visible only on mobile devices)
 */
const MobileBottomNav = () => {
  const { isOwner } = useAuth();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 dark:bg-obsidian-950/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/10 px-2 py-1.5 flex items-center justify-around shadow-lg">
      <NavLink
        to="/pos"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition ${
            isActive
              ? "text-emerald-600 dark:text-emerald-400 font-bold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`
        }
      >
        <Zap size={18} />
        <span className="text-[10px] mt-0.5">POS</span>
      </NavLink>

      <NavLink
        to="/invoices"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition ${
            isActive
              ? "text-teal-600 dark:text-teal-400 font-bold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`
        }
      >
        <Receipt size={18} />
        <span className="text-[10px] mt-0.5">Bills</span>
      </NavLink>

      <NavLink
        to="/khata"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition ${
            isActive
              ? "text-amber-600 dark:text-amber-400 font-bold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`
        }
      >
        <BookOpen size={18} />
        <span className="text-[10px] mt-0.5">Khata</span>
      </NavLink>

      <NavLink
        to="/loans"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition ${
            isActive
              ? "text-purple-600 dark:text-purple-400 font-bold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`
        }
      >
        <Percent size={18} />
        <span className="text-[10px] mt-0.5">Byaj (ब्याज)</span>
      </NavLink>

      <NavLink
        to={isOwner ? "/dashboard" : "/inventory"}
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-xl transition ${
            isActive
              ? "text-indigo-600 dark:text-indigo-400 font-bold"
              : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          }`
        }
      >
        {isOwner ? <LayoutDashboard size={18} /> : <Package size={18} />}
        <span className="text-[10px] mt-0.5">{isOwner ? "Admin" : "Stock"}</span>
      </NavLink>
    </nav>
  );
};

/**
 * Main App Layout with Navbar, Sidebar & Mobile Bottom Nav
 */
const AppLayout = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-obsidian-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Navbar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          <Outlet />
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
};

/**
 * Root Index Redirector based on user role
 */
const RootRedirect = () => {
  const { isAuthenticated, isOwner } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isOwner ? "/dashboard" : "/pos"} replace />;
};

export const App = () => {
  return (
    <AlertProvider>
      <GlobalLoader />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Login Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected Routes wrapped in AppLayout */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<RootRedirect />} />
              <Route path="/pos" element={<PosCounter />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/invoices" element={<Invoices />} />
              <Route path="/khata" element={<CustomerKhata />} />
              <Route path="/customers" element={<CustomerKhata />} />
              <Route path="/loans" element={<ByajKhata />} />
              <Route path="/byaj-khata" element={<ByajKhata />} />

              {/* Owner Only Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requireOwner>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/gst-reports"
                element={
                  <ProtectedRoute requireOwner>
                    <GstReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/offers"
                element={
                  <ProtectedRoute requireOwner>
                    <Offers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff"
                element={
                  <ProtectedRoute requireOwner>
                    <StaffManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute requireOwner>
                    <Settings />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </AlertProvider>
  );
};

export default App;

