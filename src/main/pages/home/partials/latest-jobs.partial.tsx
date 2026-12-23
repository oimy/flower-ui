import { getApplications } from '@apis/app/application.api';
import { getBuildJobs } from '@apis/app/build.api';
import type { BuildJob } from '@apis/app/build.model';
import { getDeployJobs } from '@apis/app/deploy.api';
import type { DeployJob } from '@apis/app/deploy.model';
import type { JobStatus } from '@apis/app/job.model';
import JobStatusBadge from '@components/job-status-badge';
import useMount from '@hooks/use-mount';
import useRequest from '@hooks/use-request';
import { useState } from 'react';
import { Link } from 'react-router';

interface LatestJobs {
    build?: BuildJob;
    deploy?: DeployJob;
    applicationNamesBySrl: Map<number, string>;
}

const BUILD_STATUS_MESSAGES: Record<JobStatus, string> = {
    PENDING: '심을 차례를 기다리고 있어요.',
    PROGRESS: '새 빌드가 자라는 중이에요.',
    SUCCESS: '빌드가 튼튼하게 자랐어요.',
    FAIL: '빌드가 자라지 못했어요.',
};

const DEPLOY_STATUS_MESSAGES: Record<JobStatus, string> = {
    PENDING: '피어날 차례를 기다리고 있어요.',
    PROGRESS: '꽃봉오리가 열리는 중이에요.',
    SUCCESS: '배포가 활짝 피었어요.',
    FAIL: '배포가 피어나지 못했어요.',
};

function findLatestJob<Job extends { srl: number }>(jobs: Job[]): Job | undefined {
    return jobs.reduce<Job | undefined>((latest, job) => (!latest || job.srl > latest.srl ? job : latest), undefined);
}

export default function LatestJobsPartial() {
    const { fetch: fetchApplications } = useRequest(getApplications);
    const { fetch: fetchBuildJobs } = useRequest(getBuildJobs);
    const { fetch: fetchDeployJobs } = useRequest(getDeployJobs);
    const [latestJobs, setLatestJobs] = useState<LatestJobs | null>(null);
    const [hasError, setHasError] = useState(false);

    useMount(() => {
        Promise.all([fetchApplications({}), fetchBuildJobs({}), fetchDeployJobs({})])
            .then(([applications, buildJobs, deployJobs]) =>
                setLatestJobs({
                    build: findLatestJob(buildJobs),
                    deploy: findLatestJob(deployJobs),
                    applicationNamesBySrl: new Map(applications.map(({ srl, name }) => [srl, name])),
                }),
            )
            .catch(() => setHasError(true));
    });

    const panels = [
        {
            title: '최근 빌드',
            href: '/build',
            job: latestJobs?.build,
            messages: BUILD_STATUS_MESSAGES,
            positionClass: 'md:left-[3%]',
        },
        {
            title: '최근 배포',
            href: '/deploy',
            job: latestJobs?.deploy,
            messages: DEPLOY_STATUS_MESSAGES,
            positionClass: 'md:right-[3%]',
        },
    ];

    return (
        <section
            className="pointer-events-none absolute inset-x-3 bottom-24 z-40 grid grid-cols-2 gap-2 md:inset-0 md:block"
            aria-label="빌드와 배포 현황"
        >
            {panels.map(({ title, href, job, messages, positionClass }) => (
                <Link
                    key={href}
                    to={href}
                    className={`bloom-panel pointer-events-auto min-w-0 rounded-3xl bg-white/80 p-4 shadow-[0_18px_48px_rgba(74,91,67,0.12)] backdrop-blur-xl md:absolute md:top-[42%] md:w-60 md:p-5 ${positionClass}`}
                >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#626c5b]">{title}</span>
                        {job && <JobStatusBadge status={job.status} />}
                    </span>
                    <span className="mt-2 block truncate text-sm font-bold text-[#455141]">
                        {job
                            ? (latestJobs?.applicationNamesBySrl.get(job.applicationSrl) ??
                              `애플리케이션 ${job.applicationSrl}`)
                            : hasError
                              ? '현황을 불러오지 못했어요'
                              : latestJobs
                                ? '아직 작업이 없어요'
                                : '불러오는 중...'}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#626c5b]">
                        {job ? messages[job.status] : '눌러서 자세히 확인하세요.'}
                    </span>
                </Link>
            ))}
        </section>
    );
}
