import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface VaultUser {
    name: string;
    token: string;
}

interface VaultUserState {
    user: VaultUser | null;
    setUser: (name: string, token: string) => void;
    clearToken: () => void;
}

export const useVaultTokenStore = create<VaultUserState>()(
    persist(
        (set) => ({
            user: null,
            setUser: (name, token) => set({ user: { name, token } }),
            clearToken: () => set({ user: null }),
        }),
        {
            name: 'oia-vault-token-storage',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ user: state.user }),
        },
    ),
);
