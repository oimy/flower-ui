import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import type { AppRoleGenerateSecretIdResponse, AppRoleReadRoleIdResponse } from './approle.model';

export const postAppRoleId = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ approleName: string }>(
        ({ approleName }) => `/vault/auth/approle/${encodeURIComponent(approleName)}/role-id`,
    )
    .setResponse<AppRoleReadRoleIdResponse>()
    .build();

export const postAppSecretId = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ approleName: string }>(
        ({ approleName }) => `/vault/auth/approle/${encodeURIComponent(approleName)}/secret-id`,
    )
    .setResponse<AppRoleGenerateSecretIdResponse>()
    .build();
