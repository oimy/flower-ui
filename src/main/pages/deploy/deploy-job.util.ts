import type { DeployJob, DeployStep } from '@apis/app/deploy.model';
import { isActiveJob } from '@utils/job';

const RETRY_MESSAGES: Partial<Record<DeployStep, string>> = {
    IMAGE_PULL_BACK_OFF: '이미지를 가져오지 못해 다시 시도하고 있습니다.',
    CRASH_LOOP_BACK_OFF: '컨테이너가 계속 종료되어 다시 시작하고 있습니다.',
};

/** 아직 끝나지 않았지만 같은 단계를 되풀이하고 있으면 그 이유를 돌려준다. */
export function getRetryMessage(deployJob: DeployJob): string | undefined {
    return isActiveJob(deployJob) ? RETRY_MESSAGES[deployJob.step] : undefined;
}
