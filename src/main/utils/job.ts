import type { JobStatus } from '@apis/app/job.model';

export function isActiveJob({ status }: { status: JobStatus }): boolean {
    return status === 'PENDING' || status === 'PROGRESS';
}

export function getApplicationName(applicationNamesBySrl: Map<number, string>, applicationSrl: number): string {
    return applicationNamesBySrl.get(applicationSrl) ?? `애플리케이션 ${applicationSrl}`;
}
