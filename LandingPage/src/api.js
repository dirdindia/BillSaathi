import axios from "axios";

// Local and Live Base URLs
const LOCAL_URL = "http://localhost:5000/api";
const LIVE_URL =
  import.meta.env.VITE_LIVE_API_URL || "https://billsaathi-7j3y.onrender.com/api";

/**
 * URL Params ya environment ke anusar automatic Base URL choose karega:
 * - ?api=live ya ?env=live  => Live URL
 * - ?api=local ya ?env=local => Local URL
 * - Default: localhost par Local, production par Live
 */
const getBaseURL = () => {
  if (typeof window === "undefined") return LOCAL_URL;

  const params = new URLSearchParams(window.location.search);
  const envParam = (params.get("api") || params.get("env") || "").toLowerCase();

  if (envParam === "live" || envParam === "prod") return LIVE_URL;
  if (envParam === "local" || envParam === "dev") return LOCAL_URL;

  const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  return isLocal ? LOCAL_URL : LIVE_URL;
};

// Axios Instance
const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: Dynamic base URL support
api.interceptors.request.use((config) => {
  config.baseURL = getBaseURL();
  return config;
});

export default api;
