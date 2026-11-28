import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AddressItem, UserSummary } from '../types';

const TOKEN_KEY = 'hc_access_token';
const REFRESH_KEY = 'hc_refresh_token';
const USER_KEY = 'hc_user_summary';

async function saveItem(key: string, value: string) {
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  } catch {
    // Ignore storage errors on restricted devices
  }
}

async function getItem(key: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function removeItem(key: string) {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  } catch {
    // Ignore storage errors
  }
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: UserSummary | null;
  selectedAddress: AddressItem | null;
  isDarkMode: boolean;
  hydrated: boolean;
  setSession: (accessToken: string, refreshToken: string, user: UserSummary) => Promise<void>;
  setSelectedAddress: (address: AddressItem | null) => void;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<void>;
  toggleTheme: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  refreshToken: null,
  user: null,
  selectedAddress: null,
  isDarkMode: false,
  hydrated: false,

  setSession: async (accessToken, refreshToken, user) => {
    await saveItem(TOKEN_KEY, accessToken);
    await saveItem(REFRESH_KEY, refreshToken);
    await saveItem(USER_KEY, JSON.stringify(user));
    set({ accessToken, refreshToken, user });
  },

  setSelectedAddress: (selectedAddress) => set({ selectedAddress }),

  clearSession: async () => {
    await removeItem(TOKEN_KEY);
    await removeItem(REFRESH_KEY);
    await removeItem(USER_KEY);
    set({ accessToken: null, refreshToken: null, user: null, selectedAddress: null });
  },

  hydrate: async () => {
    const [accessToken, refreshToken, userRaw] = await Promise.all([
      getItem(TOKEN_KEY),
      getItem(REFRESH_KEY),
      getItem(USER_KEY),
    ]);
    let user: UserSummary | null = null;
    if (userRaw) {
      try {
        user = JSON.parse(userRaw);
      } catch {
        user = null;
      }
    }
    set({ accessToken, refreshToken, user, hydrated: true });
  },

  toggleTheme: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
}));
