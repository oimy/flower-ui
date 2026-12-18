import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import { DeployJob, DeployJobSave } from './deploy.model';

export const postDeployJob = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => '/deploy/jobs')
    .setBody<DeployJobSave>()
    .setAudit()
    .build();

export const getDeployJobs = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => `/deploy/jobs`)
    .setResponse<DeployJob[]>()
    .build();

export const postFailDeployJob = FlowerApiRequestBuilder()
    .setMethod('PATCH')
    .setPath<{ srl: number }>(({ srl }) => `/deploy/jobs/${srl}/fail`)
    .setBody<{ reason: string }>()
    .setAudit()
    .build();
