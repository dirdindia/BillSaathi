import axios from "axios";

/**
 * 1. Base URL Management (Auto Switch Local / Live or via URL params)
 */
const LOCAL_URL = "http://localhost:5000/api";
const LIVE_URL = "https://billsaathi-7j3y.onrender.com/api";

// const LIVE_URL = "https://billsaathi-7j3y.onrender.com/api";

export const getBaseURL = () => {
  if (typeof window === "undefined") return LOCAL_URL;

  const params = new URLSearchParams(window.location.search);
  const envParam = (params.get("api") || params.get("env") || "").toLowerCase();

  // Explicit URL query overrides (e.g. ?api=live or ?api=local)
  if (envParam === "live" || envParam === "prod") return LIVE_URL;
  if (envParam === "local" || envParam === "dev") return LOCAL_URL;

  // Auto-detect localhost vs production host
  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.startsWith("192.168.");

  return isLocal ? LOCAL_URL : LIVE_URL;
};

/**
 * 2. Global Loader State & Subscriber System
 */
let activeRequestsCount = 0;
const loadingListeners = new Set();

export const subscribeToLoading = (callback) => {
  loadingListeners.add(callback);
  // Return cleanup unsubscribe function
  return () => {
    loadingListeners.delete(callback);
  };
};

const notifyLoadingState = (isLoading) => {
  loadingListeners.forEach((callback) => {
    try {
      callback(isLoading, activeRequestsCount);
    } catch (err) {
      console.error("Error in loading listener:", err);
    }
  });

  // Also dispatch browser CustomEvent for external listeners
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("billsaathi:global-loading", {
        detail: { isLoading, activeRequests: activeRequestsCount },
      }),
    );
  }
};

/**
 * 3. Axios Instance Creation
 */
const api = axios.create({
  baseURL: getBaseURL(),
  timeout: 20000, // 20s timeout
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

/**
 * 4. Request Interceptor: Attach Token & Trigger Global Loader
 */
api.interceptors.request.use(
  (config) => {
    // Dynamic BaseURL evaluation on each request
    config.baseURL = getBaseURL();

    // Increment active requests & trigger loader
    activeRequestsCount++;
    if (activeRequestsCount === 1) {
      notifyLoadingState(true);
    }

    // Attach JWT Authorization Bearer token from localStorage
    const token =
      localStorage.getItem("billsaathi_token") ||
      localStorage.getItem("userpanel_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    // Decrement request count on request config error
    activeRequestsCount = Math.max(0, activeRequestsCount - 1);
    if (activeRequestsCount === 0) {
      notifyLoadingState(false);
    }
    return Promise.reject(error);
  },
);

/**
 * 5. Response Interceptor: Handle Global Loader & Errors (401, 403, 500)
 */
api.interceptors.response.use(
  (response) => {
    // Decrement active requests & stop loader when 0
    activeRequestsCount = Math.max(0, activeRequestsCount - 1);
    if (activeRequestsCount === 0) {
      notifyLoadingState(false);
    }
    return response;
  },
  (error) => {
    activeRequestsCount = Math.max(0, activeRequestsCount - 1);
    if (activeRequestsCount === 0) {
      notifyLoadingState(false);
    }

    // Handle 401 Unauthorized (Expired / Invalid Token)
    if (error.response && error.response.status === 401) {
      const isLoginUrl =
        error.config?.url?.includes("/auth/login") ||
        error.config?.url?.includes("/auth/staff-login");
      if (!isLoginUrl && typeof window !== "undefined") {
        console.warn(
          "Session expired or unauthorized. Clearing stored auth token.",
        );
        localStorage.removeItem("billsaathi_token");
        localStorage.removeItem("billsaathi_user");
        // Optionally redirect if not already on login page
        if (!window.location.pathname.includes("/login")) {
          window.location.href = "/login?expired=true";
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
