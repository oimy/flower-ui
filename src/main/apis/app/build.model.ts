export type JobStatus = 'PENDING' | 'PROGRESS' | 'SUCCESS' | 'FAIL';

export type BuildStep = 'DOWNLOAD' | 'BUILD' | 'PUSH';

export interface BuildJob {
    srl: number;
    applicationSrl: number;
    imageTag: string;
    status: JobStatus;
    reason: string | null;
    step: BuildStep;
    message: string | null;
    startedAt: string;
    endedAt: string;
}

export interface BuildJobSave {
    applicationSrl: number;
    imageTag: string;
}
