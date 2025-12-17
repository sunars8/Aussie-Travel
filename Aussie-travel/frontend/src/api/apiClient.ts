// src/api/apiClient.ts
import { awsConfig } from "../aws-config";

type HeaderMap = Record<string, string>;

type RequestOptions = Omit<RequestInit, "headers"> & {
  headers?: HeaderMap;
};

const API_BASE_URL = awsConfig.apiBaseUrl;

// ---------- Admin Basic Auth (stored as base64(username:password)) ----------
const ADMIN_AUTH_STORAGE = "ate_admin_basic";

export function getAdminAuth(): string | null {
  try {
    return localStorage.getItem(ADMIN_AUTH_STORAGE);
  } catch {
    return null;
  }
}

export function setAdminCredentials(username: string, password: string) {
  const token = btoa(`${username}:${password}`);
  try {
    localStorage.setItem(ADMIN_AUTH_STORAGE, token);
  } catch {
    // ignore
  }
}

export function clearAdminAuth() {
  try {
    localStorage.removeItem(ADMIN_AUTH_STORAGE);
  } catch {
    // ignore
  }
}

// Backward-compatible exports (so existing UI imports don't crash if any remain)
export function getAdminKey() {
  return getAdminAuth();
}
export function setAdminKey(key: string) {
  try {
    localStorage.setItem(ADMIN_AUTH_STORAGE, key);
  } catch {}
}
export function clearAdminKey() {
  clearAdminAuth();
}

// ---------- User auth (token-based) ----------
const USER_TOKEN_STORAGE = "ate_user_token";
const USER_PROFILE_STORAGE = "ate_user_profile";

export type UserProfile = {
  username: string;
  name?: string;
  role?: "user" | "admin";
};

export function getUserToken(): string | null {
  try {
    return localStorage.getItem(USER_TOKEN_STORAGE);
  } catch {
    return null;
  }
}

export function setUserSession(token: string, profile: UserProfile) {
  try {
    localStorage.setItem(USER_TOKEN_STORAGE, token);
    localStorage.setItem(USER_PROFILE_STORAGE, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function clearUserSession() {
  try {
    localStorage.removeItem(USER_TOKEN_STORAGE);
    localStorage.removeItem(USER_PROFILE_STORAGE);
  } catch {
    // ignore
  }
}

export function getUserProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

// ---------- Visitor identity (only used if user not logged in) ----------
export type Visitor = {
  id: string;
  name: string;
};

function createVisitor(): Visitor {
  const id = "u_" + Math.random().toString(36).slice(2, 10);
  const adjectives = ["Curious", "Sunny", "Wild", "Chill", "Happy", "Brave"];
  const animals = ["Koala", "Kangaroo", "Dingo", "Wombat", "Quokka", "Pelican"];

  const name =
    adjectives[Math.floor(Math.random() * adjectives.length)] +
    " " +
    animals[Math.floor(Math.random() * animals.length)];

  return { id, name };
}

export function getOrCreateVisitor(): Visitor {
  const key = "ate_visitor";
  try {
    const stored = localStorage.getItem(key);
    if (stored) return JSON.parse(stored) as Visitor;
  } catch {
    // ignore
  }

  const visitor = createVisitor();
  try {
    localStorage.setItem(key, JSON.stringify(visitor));
  } catch {
    // ignore
  }
  return visitor;
}

// ---------- Generic request helper ----------
async function request(
  path: string,
  options: RequestOptions = {},
  extra?: { admin?: boolean; user?: boolean }
) {
  const url = `${API_BASE_URL}${path}`;
  const headers: HeaderMap = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  // Admin routes use Basic Auth
  if (extra?.admin) {
    const token = getAdminAuth();
    if (token) headers["Authorization"] = `Basic ${token}`;
  }

  // User routes use Bearer token
  if (extra?.user) {
    const token = getUserToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

// ---------- Types ----------
export type Destination = {
  id: string;
  title: string;
  location: string;
  summary: string;
  description: string;
  category?: string;
  imageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type Comment = {
  destinationId: string;
  commentId: string;
  authorName: string;
  text: string;
  createdAt: string;
};

// ---------- API ----------
export const api = {
  // public
  getDestinations: () => request("/destinations"),
  getDestination: (id: string) => request(`/destinations/${id}`),
  getComments: (id: string) => request(`/destinations/${id}/comments`),

  // user auth
  signup: (payload: { username: string; password: string; name?: string }) =>
    request(
      "/auth/signup",
      { method: "POST", body: JSON.stringify(payload) },
      {}
    ),
  login: (payload: { username: string; password: string }) =>
    request(
      "/auth/login",
      { method: "POST", body: JSON.stringify(payload) },
      {}
    ),
  me: () => request("/auth/me", { method: "GET" }, { user: true }),

  // comments (requires login)
  addComment: (id: string, text: string) => {
    const profile = getUserProfile();
    const visitor = getOrCreateVisitor();
    const authorName = profile?.name || profile?.username || visitor.name;

    return request(
      `/destinations/${id}/comments`,
      {
        method: "POST",
        body: JSON.stringify({ text, authorName }),
      },
      { user: true }
    );
  },

  // admin: destinations
  createDestination: (payload: Partial<Destination>) =>
    request(
      "/destinations",
      { method: "POST", body: JSON.stringify(payload) },
      { admin: true }
    ),
  updateDestination: (id: string, payload: Partial<Destination>) =>
    request(
      `/destinations/${id}`,
      { method: "PUT", body: JSON.stringify(payload) },
      { admin: true }
    ),
  deleteDestination: (id: string) =>
    request(`/destinations/${id}`, { method: "DELETE" }, { admin: true }),

  // image upload (admin only)
  getUploadUrl: (contentType: string, extension: string) =>
    request(
      "/upload-url",
      { method: "POST", body: JSON.stringify({ contentType, extension }) },
      { admin: true }
    ),
};
