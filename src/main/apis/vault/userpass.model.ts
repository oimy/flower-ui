export interface UserpassLogin {
    username: string;
    password: string;
}

export interface VaultLoginResponseData {
    token?: string;
    expiresAt?: string | number | Date;
    expiredAt?: string | number | Date;
    expiration?: string | number | Date;
    expirationTime?: string | number | Date;
    leaseDuration?: number;
    lease_duration?: number;
    auth?: {
        client_token?: string;
        expiresAt?: string | number | Date;
        expiredAt?: string | number | Date;
        expiration?: string | number | Date;
        expirationTime?: string | number | Date;
        lease_duration?: number;
    };
    data?: {
        token?: string;
        expiresAt?: string | number | Date;
        expiredAt?: string | number | Date;
        expiration?: string | number | Date;
        expirationTime?: string | number | Date;
        leaseDuration?: number;
        lease_duration?: number;
    };
}

export type VaultLoginResponse = string | VaultLoginResponseData;

export interface UserpassList {
    data: {
        keys: string[];
    };
}
