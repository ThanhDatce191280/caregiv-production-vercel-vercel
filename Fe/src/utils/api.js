/**
 * CareGiv Platform — Central HTTP API Service Client
 * Handles Authorization headers, JSON requests, and multipart/form-data binary uploads.
 */

import { getToken, clearStoredAuth } from "./auth";
import toast from "./toast";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getToken();

  const headers = {
    ...(options.headers || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // If not multipart FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const res = await fetch(url, config);

    // 401 Unauthorized handling
    if (res.status === 401) {
      if (token) {
        clearStoredAuth();
        toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.", {
          duration: 1500,
        });
      }
      throw new Error("Unauthorized");
    }

    // Try parsing JSON response
    let data = null;
    const contentType = res.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (!res.ok) {
      let errMsg = "Có lỗi xảy ra, vui lòng thử lại.";
      if (typeof data === "object" && data !== null) {
        if (data.errors && typeof data.errors === "object" && Object.keys(data.errors).length > 0) {
          errMsg = Object.values(data.errors).join("; ");
        } else if (data.message) {
          errMsg = data.message;
        } else if (data.error) {
          errMsg = data.error;
        }
      }
      throw new Error(errMsg);
    }

    return data;
  } catch (error) {
    if (error.message === "Failed to fetch") {
      throw new Error("Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra kết nối mạng hoặc cấu hình CORS/API.");
    }
    if (error.message !== "Unauthorized") {
      console.error(`API Error [${endpoint}]:`, error.message);
    }
    throw error;
  }
}

export const api = {
  get: (endpoint) => request(endpoint, { method: "GET" }),

  post: (endpoint, body) =>
    request(endpoint, {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  put: (endpoint, body) =>
    request(endpoint, {
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  patch: (endpoint, body) =>
    request(endpoint, {
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),

  delete: (endpoint) => request(endpoint, { method: "DELETE" }),

  upload: (endpoint, formData) =>
    request(endpoint, {
      method: "POST",
      body: formData,
    }),
};

export default api;
