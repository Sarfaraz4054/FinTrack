import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  withCredentials: true, // send the HTTP-only cookies
});

// The CSRF token lives only in memory (never in localStorage).
let csrfToken = null;
export const setCsrfToken = (token) => {
  csrfToken = token;
};

api.interceptors.request.use((config) => {
  if (csrfToken && ["post", "put", "patch", "delete"].includes(config.method)) {
    config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

// If the session expires, AuthContext registers a function here to log the user out.
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    if (error.response?.status === 401 && !url.startsWith("/auth/")) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error.response?.data;
  if (!data) {
    return error.request ? "Cannot reach the server. Is the backend running?" : fallback;
  }
  if (data.errors) {
    return Object.entries(data.errors)
      .map(([field, message]) => (field === "form" ? message : `${field}: ${message}`))
      .join(" | ");
  }
  return typeof data.detail === "string" ? data.detail : fallback;
}

export default api;
