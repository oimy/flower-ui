export type JobStatus = 'PENDING' | 'PROGRESS' | 'SUCCESS' | 'FAIL';

export type DeployStep =
    | 'PENDING'
    | 'RUNNING'
    | 'SUCCEEDED'
    | 'FAILED'
    | 'UNKNOWN'
    | 'CONTAINER_CREATING'
    | 'TERMINATING'
    | 'CRASH_LOOP_BACK_OFF'
    | 'IMAGE_PULL_BACK_OFF';

export interface DeployJob {
    srl: number;
    buildJobSrl: number;
    applicationSrl: number;
    status: JobStatus;
    reason: string | null;
    step: DeployStep;
    message: string | null;
    roleId: string;
    secretId: string;
}

export interface DeployJobSave {
    buildJobSrl: number;
    applicationSrl: number;
    roleId: string;
    secretId: string;
}
