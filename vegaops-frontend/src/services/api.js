import axios from "axios";

// Backend gateway base URL. In dev, the React app runs on :3000 but the gateway runs on :8080.
// You can override with VITE_API_URL in .env.
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Helper functions for token management
const getToken = () => {
  return (
    localStorage.getItem("accessToken") || sessionStorage.getItem("accessToken")
  );
};

const getRefreshToken = () => {
  return (
    localStorage.getItem("refreshToken") ||
    sessionStorage.getItem("refreshToken")
  );
};

const setTokens = (accessToken, refreshToken) => {
  // Check where the refresh token currently exists to deciding where to update
  if (localStorage.getItem("refreshToken")) {
    if (accessToken) localStorage.setItem("accessToken", accessToken);
    if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
  } else {
    // Default to sessionStorage (or update existing)
    if (accessToken) sessionStorage.setItem("accessToken", accessToken);
    if (refreshToken) sessionStorage.setItem("refreshToken", refreshToken);
  }
};

const clearTokens = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("refreshToken");
};

// Decode JWT payload (no signature verification — gateway already verified)
const decodeJwtPayload = (token) => {
  try {
    return JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
  } catch {
    return null;
  }
};

// Request interceptor - add token to requests
api.interceptors.request.use(
  async (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;

      // Inject X-User-Id and X-User-Role so downstream services can apply
      // role-based filtering without parsing the JWT themselves.
      const payload = decodeJwtPayload(token);
      if (payload) {
        config.headers["X-User-Id"] = payload.sub || "system";

        const roles = payload.realm_access?.roles || [];
        const ROLE_PRIORITY = ["SUPER_ADMIN", "ADMIN", "IT_SUPPORT"];
        const role =
          ROLE_PRIORITY.find((r) =>
            roles.map((x) => x.toUpperCase()).includes(r),
          ) ||
          roles[0] ||
          "IT_SUPPORT";
        config.headers["X-User-Role"] = role;
        config.headers["X-User-Name"] =
          payload.name || payload.preferred_username || "Unknown";
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor - handle token refresh and errors
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = getRefreshToken();

      if (!refreshToken) {
        // No refresh token, redirect to login
        clearTokens();
        // Let the caller handle the redirect
        return Promise.reject(error);
      }

      try {
        // Attempt to refresh the token using @RequestParam as expected by Spring AuthController
        const response = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          null,
          {
            params: { refreshToken: refreshToken },
          },
        );

        const { accessToken, refreshToken: newRefreshToken } =
          response.data.data || response.data;

        setTokens(accessToken, newRefreshToken);

        // Update authorization header
        api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(null, accessToken);

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearTokens();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // For other errors, just reject
    return Promise.reject(error);
  },
);

// Export token helpers for use in AuthContext
export { getToken, getRefreshToken, setTokens, clearTokens };

export default api;
