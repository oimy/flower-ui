import type { BuildJob, BuildJobSave, BuildStep } from '@apis/app/build.model';
import type { DeployJob, DeployJobSave } from '@apis/app/deploy.model';
import { http, HttpResponse } from 'msw/http';
import { findBySrl, FLOWER_API_URL, respondOk } from '../mock-response';
import { issueSrl, mockStore } from '../mock-store';

const BUILD_JOBS_URL = `${FLOWER_API_URL}/build/jobs`;
const DEPLOY_JOBS_URL = `${FLOWER_API_URL}/deploy/jobs`;

const BUILD_STEP_START_MS: Record<BuildStep, number> = { DOWNLOAD: 4_000, BUILD: 12_000, PUSH: 24_000 };
const BUILD_FAILURE_MS = 20_000;
const BUILD_END_MS = 32_000;
const buildStartTimesMs = new Map<number, number>();

// 조회할 때마다 지난 시간만큼 빌드를 진행시킨다. 이미지 태그에 fail이 들어 있으면 빌드 단계에서 실패한다
function advanceBuildJob(buildJob: BuildJob): void {
    if (buildJob.status !== 'PENDING' && buildJob.status !== 'PROGRESS') return;

    const nowMs = Date.now();
    const initialElapsedMs = buildJob.status === 'PROGRESS' ? BUILD_STEP_START_MS[buildJob.step] : 0;
    const startTimeMs = buildStartTimesMs.get(buildJob.srl) ?? nowMs - initialElapsedMs;
    buildStartTimesMs.set(buildJob.srl, startTimeMs);
    const elapsedMs = nowMs - startTimeMs;
    if (elapsedMs < BUILD_STEP_START_MS.DOWNLOAD) return;

    buildJob.startedAt ??= new Date(nowMs).toISOString();
    if (buildJob.imageTag.includes('fail') && elapsedMs >= BUILD_FAILURE_MS) {
        buildJob.status = 'FAIL';
        buildJob.step = 'BUILD';
        buildJob.reason = '이미지를 빌드하지 못했습니다.';
        buildJob.message = 'Dockerfile 실행 중 오류가 발생했습니다.';
        buildJob.endedAt = new Date(nowMs).toISOString();
    } else if (elapsedMs >= BUILD_END_MS) {
        buildJob.status = 'SUCCESS';
        buildJob.step = 'PUSH';
        buildJob.message = '이미지를 레지스트리에 올렸습니다.';
        buildJob.endedAt = new Date(nowMs).toISOString();
    } else {
        buildJob.status = 'PROGRESS';
        if (elapsedMs >= BUILD_STEP_START_MS.PUSH) {
            buildJob.step = 'PUSH';
            buildJob.message = '이미지를 올리고 있습니다.';
        } else if (elapsedMs >= BUILD_STEP_START_MS.BUILD) {
            buildJob.step = 'BUILD';
            buildJob.message = '이미지를 빌드하고 있습니다.';
        } else {
            buildJob.step = 'DOWNLOAD';
            buildJob.message = '소스를 내려받고 있습니다.';
        }
    }
}

const DEPLOY_CREATING_MS = 5_000;
const DEPLOY_RUNNING_MS = 13_000;
const DEPLOY_END_MS = 22_000;
const deployStartTimesMs = new Map<number, number>();

// 조회할 때마다 지난 시간만큼 배포를 진행시킨다. 빌드의 이미지 태그에 crash가 들어 있으면 재시작을 되풀이하다 실패한다
function advanceDeployJob(deployJob: DeployJob): void {
    if (deployJob.status !== 'PENDING' && deployJob.status !== 'PROGRESS') return;

    const nowMs = Date.now();
    const initialElapsedMs = deployJob.status === 'PROGRESS' ? DEPLOY_CREATING_MS : 0;
    const startTimeMs = deployStartTimesMs.get(deployJob.srl) ?? nowMs - initialElapsedMs;
    deployStartTimesMs.set(deployJob.srl, startTimeMs);
    const elapsedMs = nowMs - startTimeMs;
    if (elapsedMs < DEPLOY_CREATING_MS) return;

    const isCrashing = mockStore.buildJobs.some(
        ({ srl, imageTag }) => srl === deployJob.buildJobSrl && imageTag.includes('crash'),
    );
    deployJob.status = 'PROGRESS';
    if (elapsedMs < DEPLOY_RUNNING_MS) {
        deployJob.step = 'CONTAINER_CREATING';
        deployJob.message = '새 파드를 만들고 있습니다.';
    } else if (isCrashing) {
        deployJob.step = 'CRASH_LOOP_BACK_OFF';
        deployJob.message = '컨테이너가 종료 코드 1로 끝났습니다.';
        if (elapsedMs < DEPLOY_END_MS) return;
        deployJob.status = 'FAIL';
        deployJob.reason = '컨테이너가 정상적으로 실행되지 않았습니다.';
    } else {
        deployJob.step = 'RUNNING';
        deployJob.message = '새 파드가 준비되기를 기다리고 있습니다.';
        if (elapsedMs < DEPLOY_END_MS) return;
        deployJob.status = 'SUCCESS';
        deployJob.message = '모든 파드가 실행 중입니다.';
    }
}

export const jobHandlers = [
    http.get(BUILD_JOBS_URL, () => {
        mockStore.buildJobs.forEach(advanceBuildJob);
        return HttpResponse.json(mockStore.buildJobs);
    }),
    http.post<never, BuildJobSave>(BUILD_JOBS_URL, async ({ request }) => {
        const buildJob: BuildJob = {
            ...(await request.json()),
            srl: issueSrl(),
            status: 'PENDING',
            reason: null,
            step: 'DOWNLOAD',
            message: null,
            startedAt: null,
            endedAt: null,
        };
        mockStore.buildJobs.push(buildJob);
        return HttpResponse.json(buildJob);
    }),
    http.patch<{ srl: string }, { reason: string }>(`${BUILD_JOBS_URL}/:srl/fail`, async ({ params, request }) => {
        const buildJob = findBySrl(mockStore.buildJobs, params.srl);
        buildJob.reason = (await request.json()).reason;
        buildJob.status = 'FAIL';
        buildJob.endedAt = new Date().toISOString();
        return respondOk();
    }),
    http.get(DEPLOY_JOBS_URL, () => {
        mockStore.deployJobs.forEach(advanceDeployJob);
        return HttpResponse.json(mockStore.deployJobs);
    }),
    http.post<never, DeployJobSave>(DEPLOY_JOBS_URL, async ({ request }) => {
        mockStore.deployJobs.push({
            ...(await request.json()),
            srl: issueSrl(),
            status: 'PENDING',
            reason: null,
            step: 'WAITING',
            message: null,
        });
        return respondOk();
    }),
    http.patch<{ srl: string }, { reason: string }>(`${DEPLOY_JOBS_URL}/:srl/fail`, async ({ params, request }) => {
        const deployJob = findBySrl(mockStore.deployJobs, params.srl);
        deployJob.reason = (await request.json()).reason;
        deployJob.status = 'FAIL';
        deployJob.step = 'FAILED';
        return respondOk();
    }),
];
