import { createContext, useContext, useState, useCallback, useEffect } from "react";
import CustomAlert from "../components/CustomAlert.jsx";

const AlertContext = createContext(null);

export function AlertProvider({ children }) {
  // Toasts / Floating notifications (success, error, warning)
  const [toasts, setToasts] = useState([]);

  // Confirmation Modal state
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    type: "confirm", // 'confirm' | 'warning' | 'danger'
    resolve: null,
  });

  // Remove toast by id
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Show Toast Notification (success, error, warning)
  const showToast = useCallback(
    (type, message, title = "", duration = 4500) => {
      const id = Date.now() + Math.random().toString(36).substring(2, 6);
      const newToast = {
        id,
        type,
        title: title || (type === "success" ? "Success" : type === "error" ? "Error" : "Notice"),
        message,
        duration,
      };

      setToasts((prev) => [...prev, newToast]);
      return id;
    },
    []
  );

  // Success Alert
  const success = useCallback(
    (message, title = "Success!", duration = 4500) => {
      return showToast("success", message, title, duration);
    },
    [showToast]
  );

  // Error Alert
  const error = useCallback(
    (message, title = "Something Went Wrong", duration = 5000) => {
      return showToast("error", message, title, duration);
    },
    [showToast]
  );

  // Warning Alert
  const warning = useCallback(
    (message, title = "Warning / Attention", duration = 5000) => {
      return showToast("warning", message, title, duration);
    },
    [showToast]
  );

  // Interactive Confirm Dialog (Returns Promise<boolean>)
  const confirm = useCallback(
    ({
      title = "Are you sure?",
      message = "Please confirm your action to proceed.",
      confirmText = "Yes, Proceed",
      cancelText = "Cancel",
      type = "confirm",
    }) => {
      return new Promise((resolve) => {
        setConfirmState({
          isOpen: true,
          title,
          message,
          confirmText,
          cancelText,
          type,
          resolve,
        });
      });
    },
    []
  );

  const handleConfirmAction = (accepted) => {
    if (confirmState.resolve) {
      confirmState.resolve(accepted);
    }
    setConfirmState((prev) => ({ ...prev, isOpen: false, resolve: null }));
  };

  // Expose to window for global or debug usage
  useEffect(() => {
    window.customAlert = {
      success,
      error,
      warning,
      confirm,
    };
  }, [success, error, warning, confirm]);

  return (
    <AlertContext.Provider
      value={{
        success,
        error,
        warning,
        confirm,
        removeToast,
      }}
    >
      {children}
      {/* Visual Component Render */}
      <CustomAlert
        toasts={toasts}
        onCloseToast={removeToast}
        confirmState={confirmState}
        onConfirmAction={handleConfirmAction}
      />
    </AlertContext.Provider>
  );
}

export const useAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error("useAlert must be used within an AlertProvider");
  }
  return context;
};

export default AlertContext;

