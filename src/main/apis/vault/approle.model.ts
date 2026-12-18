export interface RoleId {
    roleId?: string;
}

export interface WrappedSecretId {
    token?: string;
    accessor?: string;
    ttl?: number;
    creationTime?: string;
    creationPath?: string;
    wrappedAccessor?: string;
}

export interface AppRoleReadRoleIdResponse {
    auth?: unknown;
    warnings?: unknown;
    wrapInfo?: unknown;
    data?: RoleId;
    leaseDuration?: number;
    renewable?: boolean;
    leaseId?: string;
}

export interface AppRoleGenerateSecretIdResponse {
    requestId?: string;
    leaseId?: string;
    renewable?: boolean;
    data?: Record<string, unknown>;
    wrapInfo?: WrappedSecretId;
    warnings?: unknown;
    auth?: unknown;
    mountType?: string;
}
