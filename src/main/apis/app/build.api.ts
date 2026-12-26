import { FlowerApiRequestBuilder } from '@apis/base/api-request.instance';
import { BuildJob, BuildJobSave } from './build.model';

export const postBuildJob = FlowerApiRequestBuilder()
    .setMethod('POST')
    .setPath(() => '/build/jobs')
    .setBody<BuildJobSave>()
    .setResponse<BuildJob>()
    .setAudit()
    .build();

export const getBuildJobs = FlowerApiRequestBuilder()
    .setMethod('GET')
    .setPath(() => `/build/jobs`)
    .setResponse<BuildJob[]>()
    .build();

export const postFailBuildJob = FlowerApiRequestBuilder()
    .setMethod('PATCH')
    .setPath<{ srl: number }>(({ srl }) => `/build/jobs/${srl}/fail`)
    .setBody<{ reason: string }>()
    .setAudit()
    .build();
