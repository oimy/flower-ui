import type { BuildJob } from '@apis/app/build.model';
import type { DeployJob, DeployStep } from '@apis/app/deploy.model';
import JobFailForm from '@components/job-fail-form';
import JobStatusBadge from '@components/job-status-badge';
import JobSteps, { type JobStep, type JobStepState } from '@components/job-steps';
import { isActiveJob } from '@utils/job';
import { Box, Clock3, Play, RotateCw } from 'lucide-react';
import { getRetryMessage } from '../deploy-job.util';

interface DeployJobDetailProps {
    deployJob: DeployJob;
    applicationName: string;
    buildJob: BuildJob | undefined;
    isFailing: boolean;
    isCreating: boolean;
    onFail: (deployJobSrl: number, reason: string) => void;
    onRedeploy: (buildJob: BuildJob) => void;
}

// FAILED, UNKNOWN, TERMINATING은 어느 단계에서 일어났는지 알 수 없어 순서가 없다
const DEPLOY_STEP_INDEXES: Partial<Record<DeployStep, number>> = {
    PENDING: 0,
    WAITING: 0,
    CONTAINER_CREATING: 1,
    IMAGE_PULL_BACK_OFF: 1,
    RUNNING: 2,
    CRASH_LOOP_BACK_OFF: 2,
    SUCCEEDED: 2,
};

function getStepState(deployJob: DeployJob, currentIndex: number, stepIndex: number): JobStepState {
    const { status } = deployJob;
    if (status === 'SUCCESS') return 'done';
    if (status === 'PENDING' || stepIndex > currentIndex) return 'waiting';
    if (stepIndex < currentIndex) return 'done';
    if (status === 'FAIL') return 'failed';
    return getRetryMessage(deployJob) ? 'retrying' : 'active';
}

function getDeploySteps(deployJob: DeployJob): [JobStep, JobStep, JobStep] | null {
    const currentIndex = deployJob.status === 'SUCCESS' ? 2 : DEPLOY_STEP_INDEXES[deployJob.step];
    if (currentIndex === undefined) return null;
    return [
        { label: '배포 준비', icon: Clock3, state: getStepState(deployJob, currentIndex, 0) },
        { label: '컨테이너 생성', icon: Box, state: getStepState(deployJob, currentIndex, 1) },
        { label: '실행', icon: Play, state: getStepState(deployJob, currentIndex, 2) },
    ];
}

export default function DeployJobDetail({
    deployJob,
    applicationName,
    buildJob,
    isFailing,
    isCreating,
    onFail,
    onRedeploy,
}: DeployJobDetailProps) {
    const { srl, status, step, buildJobSrl, message, reason } = deployJob;
    const steps = getDeploySteps(deployJob);
    const retryMessage = getRetryMessage(deployJob);

    return (
        <article className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)] sm:p-7">
            <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-lg font-bold break-all text-[#44513f]">{applicationName}</h3>
                <JobStatusBadge status={status} />
            </div>
            <p className="mt-1.5 text-sm break-all text-[#596653]">
                {buildJob && <span className="mr-2 font-mono">{buildJob.imageTag}</span>}
                <span className="text-xs text-[#636a5f]">
                    배포 #{srl} · 빌드 #{buildJobSrl}
                </span>
            </p>

            {steps && <JobSteps title="배포 단계" steps={steps} />}
            {step === 'UNKNOWN' && isActiveJob(deployJob) && (
                <p className="mt-6 text-sm leading-6 text-[#5a6155]">지금 어느 단계인지 확인할 수 없습니다.</p>
            )}
            {step === 'TERMINATING' && isActiveJob(deployJob) && (
                <p className="mt-6 text-sm leading-6 text-[#5a6155]">컨테이너를 종료하고 있습니다.</p>
            )}

            {retryMessage && (
                <p className="mt-6 -mb-3 rounded-xl bg-[#fbf4d9] px-4 py-3 text-sm leading-6 text-[#6b5413]">
                    {retryMessage}
                </p>
            )}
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
            {status === 'FAIL' && buildJob?.status === 'SUCCESS' && (
                <div className="mt-6 flex justify-end">
                    <button
                        type="button"
                        onClick={() => onRedeploy(buildJob)}
                        disabled={isCreating}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#edf3e8] px-4 py-2.5 text-sm font-semibold text-[#4f6744] transition hover:bg-[#e1ebd9] disabled:cursor-wait disabled:opacity-60"
                    >
                        <RotateCw className="h-4 w-4" aria-hidden="true" />
                        같은 빌드로 다시 배포
                    </button>
                </div>
            )}
            {isActiveJob(deployJob) && (
                <JobFailForm isSubmitting={isFailing} onSubmit={(failReason) => onFail(srl, failReason)} />
            )}
        </article>
    );
}
