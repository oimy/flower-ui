import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import type { UserpassList, UserpassLogin, VaultLoginResponse } from './userpass.model';

export const postUserpassLogin = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => '/vault/auth/userpass/login')
    .setBody<UserpassLogin>()
    .setResponse<VaultLoginResponse>()
    .build();

export const getUserpassList = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => '/vault/auth/userpass/list')
    .setResponse<UserpassList>()
    .build();
