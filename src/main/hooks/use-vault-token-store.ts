import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface VaultUser {
    name: string;
    token: string;
    expiresAtMs?: number;
}

interface VaultUserState {
    user: VaultUser | null;
    isLoginModalOpen: boolean;
    setUser: (name: string, token: string, expiresAtMs?: number) => void;
    clearToken: () => void;
    isExpired: (nowMs?: number) => boolean;
    getValidUser: () => VaultUser | null;
    requireVaultAuth: () => VaultUser | null;
    openLoginModal: () => void;
    closeLoginModal: () => void;
}

export const useVaultTokenStore = create<VaultUserState>()(
    persist(
        (set, get) => ({
            user: null,
            isLoginModalOpen: false,
            setUser: (name, token, expiresAtMs) =>
                set({
                    user: { name, token, expiresAtMs },
                    isLoginModalOpen: false,
                }),
            clearToken: () => set({ user: null }),
            isExpired: (nowMs = Date.now()) => {
                const current = get().user;
                return current?.expiresAtMs !== undefined && current.expiresAtMs <= nowMs;
            },
            getValidUser: () => {
                const current = get().user;
                if (!current || get().isExpired()) return null;
                return current;
            },
            requireVaultAuth: () => {
                const current = get().getValidUser();
                if (current) return current;
                set({ user: null, isLoginModalOpen: true });
                return null;
            },
            openLoginModal: () => set({ isLoginModalOpen: true }),
            closeLoginModal: () => set({ isLoginModalOpen: false }),
        }),
        {
            name: 'oia-vault-token-storage',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ user: state.user }),
        },
    ),
);
