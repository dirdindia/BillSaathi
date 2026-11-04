import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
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

/**
 * Main App Layout with Navbar & Sidebar
 */
const AppLayout = () => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-obsidian-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Navbar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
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

