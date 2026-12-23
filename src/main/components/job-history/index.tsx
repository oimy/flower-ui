import type { JobStatus } from '@apis/app/job.model';
import JobStatusBadge from '@components/job-status-badge';
import { isActiveJob } from '@utils/job';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface JobHistoryProps<Job> {
    title: string;
    jobs: Job[];
    renderSummary: (job: Job) => ReactNode;
    renderDetail: (job: Job) => ReactNode;
}

const HISTORY_PAGE_SIZE = 10;

export default function JobHistory<Job extends { srl: number; status: JobStatus }>({
    title,
    jobs,
    renderSummary,
    renderDetail,
}: JobHistoryProps<Job>) {
    const [isOpen, setIsOpen] = useState(false);
    const [visibleCount, setVisibleCount] = useState(HISTORY_PAGE_SIZE);
    const [expandedJobSrl, setExpandedJobSrl] = useState<number | null>(null);
    const activeCount = jobs.filter(isActiveJob).length;

    return (
        <section className="mt-6 pb-12">
            <h2>
                <button
                    type="button"
                    onClick={() => setIsOpen((wasOpen) => !wasOpen)}
                    aria-expanded={isOpen}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-[#55614f] transition hover:bg-[#eaf0e5]"
                >
                    {title} {jobs.length}개
                    {activeCount > 0 && <span className="text-[#35566b]">(진행 중 {activeCount}개)</span>}
                    <ChevronDown
                        className={`h-4 w-4 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                    />
                </button>
            </h2>
            {isOpen && (
                <>
                    <ul className="mt-2 divide-y divide-[#e7ece3]">
                        {jobs.slice(0, visibleCount).map((job) => {
                            const isExpanded = job.srl === expandedJobSrl;
                            return (
                                <li key={job.srl}>
                                    <button
                                        type="button"
                                        onClick={() => setExpandedJobSrl(isExpanded ? null : job.srl)}
                                        aria-expanded={isExpanded}
                                        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-3.5 text-left transition hover:bg-[#eff3eb]"
                                    >
                                        {renderSummary(job)}
                                        <JobStatusBadge status={job.status} />
                                    </button>
                                    {isExpanded && <div className="pb-4">{renderDetail(job)}</div>}
                                </li>
                            );
                        })}
                    </ul>
                    {jobs.length > visibleCount && (
                        <button
                            type="button"
                            onClick={() => setVisibleCount((count) => count + HISTORY_PAGE_SIZE)}
                            className="mt-3 w-full cursor-pointer rounded-full bg-[#edf3e8] py-2.5 text-sm font-semibold text-[#55614f] transition hover:bg-[#e1ebd9]"
                        >
                            {Math.min(HISTORY_PAGE_SIZE, jobs.length - visibleCount)}개 더 보기
                        </button>
                    )}
                </>
            )}
        </section>
    );
}
