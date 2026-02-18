import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { User } from "../types";

const TOKEN_KEY = "pokerlingo_token";
const REFRESH_TOKEN_KEY = "pokerlingo_refresh_token";

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  isLoading: boolean;
  setTokens: (access: string, refresh: string) => Promise<void>;
  clearTokens: () => Promise<void>;
  loadTokens: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  refreshToken: null,
  user: null,
  isLoading: true,

  setTokens: async (access: string, refresh: string) => {
    await AsyncStorage.multiSet([
      [TOKEN_KEY, access],
      [REFRESH_TOKEN_KEY, refresh],
    ]);
    set({ token: access, refreshToken: refresh });
  },

  clearTokens: async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY]);
    set({ token: null, refreshToken: null, user: null });
  },

  loadTokens: async () => {
    const pairs = await AsyncStorage.multiGet([TOKEN_KEY, REFRESH_TOKEN_KEY]);
    const token = pairs[0][1] ?? null;
    const refreshToken = pairs[1][1] ?? null;
    set({ token, refreshToken, isLoading: false });
  },

  setUser: (user: User) => {
    set({ user });
  },
}));
