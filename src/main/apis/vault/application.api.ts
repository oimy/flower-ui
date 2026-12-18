import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import type { ApplicationCreate, ApplicationList } from './application.model';

export const postApplication = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath<{ name: string }>(({ name }) => `/vault/application/${name}`)
    .setBody<ApplicationCreate>()
    .build();

export const getApplicationList = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => '/vault/application/list')
    .setResponse<ApplicationList>()
    .build();

export const deleteApplication = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ name: string }>(({ name }) => `/vault/application/${name}`)
    .build();
