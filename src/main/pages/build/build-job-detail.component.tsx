import type { BuildJob, BuildStep } from '@apis/app/build.model';
import JobFailForm from '@components/job-fail-form';
import JobStatusBadge from '@components/job-status-badge';
import JobSteps, { type JobStep, type JobStepState } from '@components/job-steps';
import { isActiveJob } from '@utils/job';
import { Download, Flower2, Hammer, PackageCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { formatBuildDate, formatDuration } from './build-job.util';

interface BuildJobDetailProps {
    buildJob: BuildJob;
    applicationName: string;
    isFailing: boolean;
    onFail: (buildJobSrl: number, reason: string) => void;
}

const BUILD_STEP_ORDER: BuildStep[] = ['DOWNLOAD', 'BUILD', 'PUSH'];

function getStepState({ status, step }: BuildJob, stepIndex: number): JobStepState {
    const currentIndex = BUILD_STEP_ORDER.indexOf(step);
    if (status === 'SUCCESS') return 'done';
    if (status === 'PENDING' || stepIndex > currentIndex) return 'waiting';
    if (stepIndex < currentIndex) return 'done';
    return status === 'FAIL' ? 'failed' : 'active';
}

function getBuildSteps(buildJob: BuildJob): [JobStep, JobStep, JobStep] {
    return [
        { label: '다운로드', icon: Download, state: getStepState(buildJob, 0) },
        { label: '빌드', icon: Hammer, state: getStepState(buildJob, 1) },
        { label: '푸시', icon: PackageCheck, state: getStepState(buildJob, 2) },
    ];
}

function ElapsedTime({ startedAt }: { startedAt: string }) {
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(interval);
    }, []);

    return <span className="tabular-nums">{formatDuration(nowMs - Date.parse(startedAt))}째</span>;
}

export default function BuildJobDetail({ buildJob, applicationName, isFailing, onFail }: BuildJobDetailProps) {
    const { srl, status, imageTag, message, reason, startedAt, endedAt } = buildJob;

    return (
        <article className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)] sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-lg font-bold break-all text-[#44513f]">{applicationName}</h3>
                        <JobStatusBadge status={status} />
                    </div>
                    <p className="mt-1.5 text-sm break-all text-[#596653]">
                        <span className="font-mono">{imageTag}</span>
                        <span className="ml-2 text-xs text-[#636a5f]">#{srl}</span>
                    </p>
                </div>
                <dl className="flex gap-6 text-sm text-[#4f5a4a]">
                    <div>
                        <dt className="text-xs text-[#636a5f]">시작</dt>
                        <dd className="mt-1">{formatBuildDate(startedAt)}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-[#636a5f]">걸린 시간</dt>
                        <dd className="mt-1">
                            {startedAt && status === 'PROGRESS' ? (
                                <ElapsedTime startedAt={startedAt} />
                            ) : startedAt && endedAt ? (
                                formatDuration(Date.parse(endedAt) - Date.parse(startedAt))
                            ) : (
                                '-'
                            )}
                        </dd>
                    </div>
                </dl>
            </div>

            <JobSteps title="빌드 단계" steps={getBuildSteps(buildJob)} />

            {status === 'FAIL' && reason && (
                <p className="mt-6 -mb-3 rounded-xl bg-[#fbefec] px-4 py-3 text-sm leading-6 break-all text-[#87443a]">
                    실패 사유: {reason}
                </p>
            )}
            {message && (
                <p className="mt-6 rounded-xl bg-[#f6f7f3] px-4 py-3 text-sm leading-6 break-all text-[#5a6155]">
                    {message}
                </p>
            )}
            {status === 'SUCCESS' && (
                <div className="mt-4 flex justify-end">
                    <Link
                        to="/deploy"
                        className="inline-flex items-center gap-2 rounded-full bg-[#edf3e8] px-4 py-2.5 text-sm font-semibold text-[#4f6744] transition hover:bg-[#e1ebd9]"
                    >
                        <Flower2 className="h-4 w-4" aria-hidden="true" />
                        배포하러 가기
                    </Link>
                </div>
            )}
            {isActiveJob(buildJob) && (
                <JobFailForm isSubmitting={isFailing} onSubmit={(failReason) => onFail(srl, failReason)} />
            )}
        </article>
    );
}
