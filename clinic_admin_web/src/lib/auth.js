// src/lib/auth.js
import {
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
} from "firebase/auth";
import { auth } from "./firebase";
import { clearApiToken, clearAllTokens, apiFetch } from "./api";

const PROFILE_ADMIN = "admin_profile";
const PROFILE_DOCTOR = "doctor_profile";
const TAB_ROLE_KEY = "tab_role";

function setTabRole(role) {
  sessionStorage.setItem(TAB_ROLE_KEY, role);
}
function getTabRole() {
  return sessionStorage.getItem(TAB_ROLE_KEY) || "";
}

function getProfileKeyByRole(role) {
  if (role === "admin") return PROFILE_ADMIN;
  if (role === "doctor") return PROFILE_DOCTOR;
  return "";
}

export function getLocalSession() {
  const role = getTabRole();
  const key = getProfileKeyByRole(role);
  if (!key) return null;

  // ✅ đổi sang sessionStorage để mỗi tab 1 profile riêng
  const raw = sessionStorage.getItem(key);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    sessionStorage.removeItem(key);
    return null;
  }
}

export function isAuthedAdmin() {
  const s = getLocalSession();
  return !!s && s.role === "admin";
}

export function isAuthedDoctor() {
  const s = getLocalSession();
  return !!s && s.role === "doctor";
}

export async function logout() {
  const s = getLocalSession();
  const role = s?.role || getTabRole();

  // ✅ dọn profile theo tab (sessionStorage)
  if (role === "admin") sessionStorage.removeItem(PROFILE_ADMIN);
  if (role === "doctor") sessionStorage.removeItem(PROFILE_DOCTOR);

  // dọn token cũ nếu còn (dù giờ bạn xài Firebase ID token)
  if (role === "admin") clearApiToken("admin");
  else if (role === "doctor") clearApiToken("doctor");
  else clearApiToken();

  sessionStorage.removeItem(TAB_ROLE_KEY);

  await signOut(auth);
  return true;
}

/**
 * ✅ LOGIN:
 * 1) signIn Firebase (persistence đã là session per-tab)
 * 2) lấy Firebase ID token
 * 3) gọi /auth/firebase-login => backend upsert user + trả profile (role)
 * 4) lưu profile vào sessionStorage theo role
 */
export async function login(email, password) {
  // ✅ không clear localStorage nữa để khỏi đá tab khác
  // chỉ clear session tab hiện tại
  clearAllTokens();
  sessionStorage.removeItem(PROFILE_ADMIN);
  sessionStorage.removeItem(PROFILE_DOCTOR);
  sessionStorage.removeItem(TAB_ROLE_KEY);

  const res = await signInWithEmailAndPassword(auth, email, password);
  if (!res.user.emailVerified) {
    await signOut(auth);
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  const idToken = await res.user.getIdToken(true);

  const data = await apiFetch("/auth/firebase-login", {
    method: "POST",
    body: JSON.stringify({ idToken }),
  });

  const profile = data?.profile || null;
  const role = String(profile?.role || "").trim();

  if (!role) {
    await signOut(auth);
    throw new Error("INVALID_LOGIN");
  }

  // Web chỉ cho admin/doctor
  if (role !== "admin" && role !== "doctor") {
    await signOut(auth);
    throw new Error("FORBIDDEN_ROLE");
  }

  setTabRole(role);

  if (role === "admin") {
    sessionStorage.setItem(PROFILE_ADMIN, JSON.stringify(profile));
    sessionStorage.removeItem(PROFILE_DOCTOR);
  } else {
    sessionStorage.setItem(PROFILE_DOCTOR, JSON.stringify(profile));
    sessionStorage.removeItem(PROFILE_ADMIN);
  }

  return profile;
}

export async function resendVerifyEmail(email, password) {
  const res = await signInWithEmailAndPassword(auth, email, password);
  await sendEmailVerification(res.user);
  await signOut(auth);
  return true;
}

export async function updateMyProfile(payload) {
  const s = getLocalSession();
  const role = s?.role || getTabRole();

  const endpoint = role === "admin" ? "/admin/me" : "/doctor/me";

  const data = await apiFetch(endpoint, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

  const newProfile = data?.profile || data;

  if (role === "admin")
    sessionStorage.setItem(PROFILE_ADMIN, JSON.stringify(newProfile));
  if (role === "doctor")
    sessionStorage.setItem(PROFILE_DOCTOR, JSON.stringify(newProfile));

  return newProfile;
}