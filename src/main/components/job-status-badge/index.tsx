import type { JobStatus } from '@apis/app/job.model';

const JOB_STATUS_LABELS: Record<JobStatus, string> = {
    PENDING: '대기',
    PROGRESS: '진행 중',
    SUCCESS: '성공',
    FAIL: '실패',
};

const JOB_STATUS_CLASSES: Record<JobStatus, string> = {
    PENDING: 'bg-[#f1f4ee] text-[#636c61]',
    PROGRESS: 'bg-[#e8f0f7] text-[#4d6c83]',
    SUCCESS: 'bg-[#e8f1e4] text-[#58704f]',
    FAIL: 'bg-[#fbefec] text-[#8c5e57]',
};

export default function JobStatusBadge({ status }: { status: JobStatus }) {
    return (
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${JOB_STATUS_CLASSES[status]}`}>
            {JOB_STATUS_LABELS[status]}
        </span>
    );
}
