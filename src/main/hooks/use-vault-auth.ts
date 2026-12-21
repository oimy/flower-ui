import { useVaultTokenStore } from './use-vault-token-store';

export default function useVaultAuth() {
    const user = useVaultTokenStore((state) => state.getValidUser());
    const requireAuth = useVaultTokenStore((state) => state.requireVaultAuth);
    const clearAuth = useVaultTokenStore((state) => state.clearToken);

    return { user, requireAuth, clearAuth };
}
