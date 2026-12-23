import type { JobStatus } from './job.model';

export type BuildStep = 'DOWNLOAD' | 'BUILD' | 'PUSH';

export interface BuildJob {
    srl: number;
    applicationSrl: number;
    imageTag: string;
    status: JobStatus;
    reason: string | null;
    step: BuildStep;
    message: string | null;
    startedAt: string | null;
    endedAt: string | null;
}

export interface BuildJobSave {
    applicationSrl: number;
    imageTag: string;
}
