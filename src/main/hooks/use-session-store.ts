import { Session } from '@apis/auth/signin.model';
import { parseServerTimeMillis } from '@utils/server-time';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface SessionInfo {
    name: string;
    expiredAt: string;
    expiresAtMs: number;
}

interface SessionState {
    session: SessionInfo | null;
    setSession: (data: Session) => void;
    clearSession: () => void;
    isExpired: (nowMs?: number) => boolean;
}

function parseExpiredAtMillis(expiredAt: string): number {
    const parsed = parseServerTimeMillis(expiredAt);
    return Number.isNaN(parsed) ? 0 : parsed;
}

export const useSessionStore = create<SessionState>()(
    persist(
        (set, get) => ({
            session: null,

            setSession: ({ name, expiredAt }) => {
                set({
                    session: {
                        name,
                        expiredAt,
                        expiresAtMs: parseExpiredAtMillis(expiredAt),
                    },
                });
            },

            clearSession: () => {
                set({ session: null });
            },

            isExpired: (nowMs = Date.now()) => {
                const current = get().session;
                if (!current) return true;
                return current.expiresAtMs <= nowMs;
            },
        }),
        {
            name: 'oia-session-storage',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({ session: state.session }),
        },
    ),
);
