import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import type { UserpassList, UserpassLogin } from './userpass.model';

export const postUserpassLogin = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => '/vault/auth/userpass/login')
    .setBody<UserpassLogin>()
    .setResponse<string>()
    .build();

export const getUserpassList = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => '/vault/auth/userpass/list')
    .setResponse<UserpassList>()
    .build();
