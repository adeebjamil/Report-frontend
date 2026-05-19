"use client";

import { create } from "zustand";
import { authApi, token, User } from "./api";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login:   (email: string, password: string) => Promise<void>;
  logout:  () => Promise<void>;
  hydrate: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuth = create<AuthState>((set) => ({
  user:            null,
  isLoading:       true,
  isAuthenticated: false,
  setUser:         (user) => set({ user }),

  hydrate: async () => {
    const tok = token.get();
    if (!tok) { set({ isLoading: false }); return; }
    try {
      const { user } = await authApi.me();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch {
      token.clear();
      set({ isLoading: false });
    }
  },

  login: async (email, password) => {
    const { user, accessToken, refreshToken } = await authApi.login({ email, password });
    token.set(accessToken);
    token.setRef(refreshToken);
    set({ user, isAuthenticated: true });
  },

  logout: async () => {
    try { await authApi.logout(); } catch { /* noop */ }
    token.clear();
    set({ user: null, isAuthenticated: false });
    window.location.href = "/login";
  },
}));
