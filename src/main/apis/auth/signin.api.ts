import { EdgeApiRequestBuilder } from '@apis/base/api-request.instance';
import { Session, Sign } from './signin.model';

export const postSignIn = EdgeApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => `/sign/user/in`)
    .setBody<Sign>()
    .setResponse<Session>()
    .build();

export const postSignOut = EdgeApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => `/sign/user/out`)
    .build();
