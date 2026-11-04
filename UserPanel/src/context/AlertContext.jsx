import { createContext, useContext, useState, useCallback, useEffect } from "react";
import CustomAlert from "../components/CustomAlert.jsx";

const AlertContext = createContext(null);

export function AlertProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    type: "confirm",
    resolve: null,
  });

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type, message, title = "", duration = 4500) => {
      const id = Date.now() + Math.random().toString(36).substring(2, 6);
      const newToast = {
        id,
        type,
        title: title || (type === "success" ? "Success" : type === "error" ? "Error" : type === "warning" ? "Warning" : "Notice"),
        message,
        duration,
      };

      setToasts((prev) => [...prev, newToast]);
      return id;
    },
    []
  );

  const success = useCallback(
    (message, title = "Success!", duration = 4500) => showToast("success", message, title, duration),
    [showToast]
  );

  const error = useCallback(
    (message, title = "Error", duration = 5000) => showToast("error", message, title, duration),
    [showToast]
  );

  const warning = useCallback(
    (message, title = "Warning", duration = 5000) => showToast("warning", message, title, duration),
    [showToast]
  );

  const info = useCallback(
    (message, title = "Notice", duration = 4500) => showToast("info", message, title, duration),
    [showToast]
  );

  const confirm = useCallback(
    (optionsOrMessage, title = "Are you sure?") => {
      let opts = {};
      if (typeof optionsOrMessage === "string") {
        opts = {
          title: title || "Are you sure?",
          message: optionsOrMessage,
          confirmText: "Yes, Continue",
          cancelText: "Cancel",
          type: "confirm",
        };
      } else {
        opts = {
          title: optionsOrMessage?.title || "Are you sure?",
          message: optionsOrMessage?.message || "Please confirm to proceed.",
          confirmText: optionsOrMessage?.confirmText || "Yes, Continue",
          cancelText: optionsOrMessage?.cancelText || "Cancel",
          type: optionsOrMessage?.type || "confirm",
        };
      }

      return new Promise((resolve) => {
        setConfirmState({
          isOpen: true,
          ...opts,
          resolve,
        });
      });
    },
    []
  );

  const handleConfirmAction = (accepted) => {
    if (confirmState.resolve) confirmState.resolve(accepted);
    setConfirmState((prev) => ({ ...prev, isOpen: false, resolve: null }));
  };

  const alertObject = {
    success,
    error,
    warning,
    info,
    confirm,
    removeToast,
  };

  useEffect(() => {
    window.customAlert = alertObject;
  }, [success, error, warning, info, confirm]);

  return (
    <AlertContext.Provider
      value={{
        ...alertObject,
        alert: alertObject,
      }}
    >
      {children}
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
  if (!context) throw new Error("useAlert must be used within an AlertProvider");
  return {
    ...context,
    alert: context.alert || context,
  };
};

export default AlertContext;
