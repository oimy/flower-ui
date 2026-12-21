import { useEffect } from 'react';
import { useVaultTokenStore } from './use-vault-token-store';

export default function useVaultAuthRequired() {
    const user = useVaultTokenStore((state) => state.user);
    const requireVaultAuth = useVaultTokenStore((state) => state.requireVaultAuth);
    const getValidUser = useVaultTokenStore((state) => state.getValidUser);

    useEffect(() => {
        if (!getValidUser()) requireVaultAuth();

        if (user?.expiresAtMs === undefined) return;
        const timeoutMs = Math.max(0, user.expiresAtMs - Date.now());
        const timeout = window.setTimeout(() => requireVaultAuth(), timeoutMs);
        return () => window.clearTimeout(timeout);
    }, [getValidUser, requireVaultAuth, user?.expiresAtMs]);

    return getValidUser();
}
