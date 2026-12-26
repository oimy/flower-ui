import { parseServerTimeMillis } from '@utils/server-time';
import type { VaultLoginResponse } from './userpass.model';

export const getTokenHeader = (token: string) => {
    return { 'X-Vault-Token': token };
};

interface VaultLoginResult {
    token: string;
    expiresAtMs?: number;
}

function parseExpirationMillis(value: unknown): number | undefined {
    if (value instanceof Date) {
        const millis = value.getTime();
        return Number.isNaN(millis) ? undefined : millis;
    }
    if (typeof value === 'number') {
        return value < 1_000_000_000_000 ? value * 1000 : value;
    }
    if (typeof value !== 'string') return undefined;
    const millis = parseServerTimeMillis(value);
    return Number.isNaN(millis) ? undefined : millis;
}

export function parseVaultLoginResponse(response: VaultLoginResponse): VaultLoginResult | null {
    if (typeof response === 'string') {
        return response ? { token: response } : null;
    }
    if (!response || typeof response !== 'object') return null;

    const token =
        response.token ||
        response.auth?.client_token ||
        response.data?.token;
    if (!token) return null;

    const expirationValue =
        response.expiresAt ??
        response.expiredAt ??
        response.expiration ??
        response.expirationTime ??
        response.auth?.expiresAt ??
        response.auth?.expiredAt ??
        response.auth?.expiration ??
        response.auth?.expirationTime ??
        response.data?.expiresAt ??
        response.data?.expiredAt ??
        response.data?.expiration ??
        response.data?.expirationTime;
    const expiresAtMs = parseExpirationMillis(expirationValue);
    if (expiresAtMs !== undefined) return { token, expiresAtMs };

    const leaseDuration =
        response.leaseDuration ??
        response.lease_duration ??
        response.auth?.lease_duration ??
        response.data?.leaseDuration ??
        response.data?.lease_duration;
    if (typeof leaseDuration === 'number' && leaseDuration > 0) {
        return { token, expiresAtMs: Date.now() + leaseDuration * 1000 };
    }

    return { token };
}
