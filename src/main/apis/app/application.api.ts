import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import { Application, ApplicationCreate, ApplicationFetch } from './application.model';

export const postApplication = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => '/applications')
    .setBody<ApplicationCreate>()
    .setAudit()
    .build();

export const getApplications = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => `/applications`)
    .setResponse<Application[]>()
    .build();

export const getApplication = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath<{ srl: number }>(({ srl }) => `/applications/${srl}`)
    .setResponse<ApplicationFetch>()
    .build();

export const deleteApplication = FlowerApiRequestBuilder()
    .setMethod('DELETE')
    .setPath<{ srl: number }>(({ srl }) => `/applications/${srl}`)
    .setAudit()
    .build();
