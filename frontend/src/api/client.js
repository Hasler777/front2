import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken");
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshing = null;

function clearTokens() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/refresh") &&
      !originalRequest.url?.includes("/auth/register")
    ) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem("refreshToken");
      const accessToken = localStorage.getItem("accessToken");
      if (!refreshToken || !accessToken) {
        clearTokens();
        return Promise.reject(error);
      }
      try {
        if (!refreshing) {
          refreshing = axios.post(`${API_BASE}/api/auth/refresh`, {
            refreshToken,
          });
        }
        const response = await refreshing;
        refreshing = null;
        const { accessToken: newAccess, refreshToken: newRefresh } =
          response.data;
        localStorage.setItem("accessToken", newAccess);
        localStorage.setItem("refreshToken", newRefresh);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        refreshing = null;
        clearTokens();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (email, password) =>
    apiClient.post("/auth/login", { email, password }).then((r) => r.data),
  register: (data) =>
    apiClient.post("/auth/register", data).then((r) => r.data),
  me: () => apiClient.get("/auth/me").then((r) => r.data),
};

export const productsApi = {
  list: () => apiClient.get("/products").then((r) => r.data),
  get: (id) => apiClient.get(`/products/${id}`).then((r) => r.data),
  create: (data) => apiClient.post("/products", data).then((r) => r.data),
  update: (id, data) =>
    apiClient.put(`/products/${id}`, data).then((r) => r.data),
  remove: (id) => apiClient.delete(`/products/${id}`).then((r) => r.data),
};

export const usersApi = {
  list: () => apiClient.get("/users").then((r) => r.data),
  get: (id) => apiClient.get(`/users/${id}`).then((r) => r.data),
  update: (id, data) => apiClient.put(`/users/${id}`, data).then((r) => r.data),
  block: (id) => apiClient.delete(`/users/${id}`).then((r) => r.data),
};
