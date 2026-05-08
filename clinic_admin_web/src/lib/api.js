// src/lib/api.js
import { auth } from "./firebase";
import { onAuthStateChanged } from "firebase/auth";

const BASE = import.meta.env.VITE_API_BASE_URL;

// Giữ các key để khỏi vỡ code chỗ khác, nhưng sẽ không còn dùng để auth nữa
const KEY_ADMIN = "admin_token";
const KEY_DOCTOR = "doctor_token";
const KEY_FALLBACK = "api_token";

export function getApiToken(role = "") {
  if (role === "admin") return localStorage.getItem(KEY_ADMIN) || "";
  if (role === "doctor") return localStorage.getItem(KEY_DOCTOR) || "";
  return localStorage.getItem(KEY_FALLBACK) || "";
}

export function setApiToken(token, role = "") {
  // ❗Không còn dùng JWT nữa, nhưng giữ hàm để code cũ không lỗi
  if (role === "admin") localStorage.setItem(KEY_ADMIN, token);
  else if (role === "doctor") localStorage.setItem(KEY_DOCTOR, token);
  else localStorage.setItem(KEY_FALLBACK, token);
}

export function clearApiToken(role = "") {
  if (role === "admin") localStorage.removeItem(KEY_ADMIN);
  else if (role === "doctor") localStorage.removeItem(KEY_DOCTOR);
  else localStorage.removeItem(KEY_FALLBACK);
}

export function clearAllTokens() {
  localStorage.removeItem(KEY_ADMIN);
  localStorage.removeItem(KEY_DOCTOR);
  localStorage.removeItem(KEY_FALLBACK);
}

// ===== FIX MISSING_TOKEN khi reload/tab mới: đợi Firebase restore xong =====
let _authReadyPromise = null;

function waitForAuthReady() {
  if (_authReadyPromise) return _authReadyPromise;

  _authReadyPromise = new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => {
      unsub();
      resolve(user);
    });
  });

  return _authReadyPromise;
}

async function getFirebaseIdTokenSafe() {
  await waitForAuthReady();

  const user = auth.currentUser;
  if (!user) return "";

  try {
    return await user.getIdToken(false);
  } catch {
    return "";
  }
}

export async function apiFetch(path, options = {}) {
  const idToken = await getFirebaseIdTokenSafe();

  const headers = {
    ...(options.headers || {}),
    ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
  };

  const hasBody = options.body !== undefined && options.body !== null;
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (hasBody && !isFormData && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) throw new Error(data?.message || `HTTP_${res.status}`);
  return data;
}