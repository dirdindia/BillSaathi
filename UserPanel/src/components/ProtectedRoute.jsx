import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * ProtectedRoute: Guards routes against unauthenticated users and enforces role permissions
 */
export const ProtectedRoute = ({ children, requireOwner = false }) => {
  const { isAuthenticated, isOwner } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    // Redirect to login page with return url
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If page requires Owner role but currently logged in as Staff
  if (requireOwner && !isOwner) {
    return <Navigate to="/pos" replace />;
  }

  return children;
};

export default ProtectedRoute;

