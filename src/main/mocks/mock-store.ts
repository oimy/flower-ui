import type { ApplicationFetch } from '@apis/app/application.model';
import type { BuildJob } from '@apis/app/build.model';
import type { DeployJob } from '@apis/app/deploy.model';

const MINUTE_MS = 60_000;
const FIRST_ISSUED_SRL = 1001;

function minutesAgo(minutes: number): string {
    return new Date(Date.now() - minutes * MINUTE_MS).toISOString();
}

let nextSrl = FIRST_ISSUED_SRL;

export function issueSrl(): number {
    return nextSrl++;
}

const PAST_BUILD_JOBS = Array.from({ length: 12 }, (_, index): BuildJob => {
    const startedMinutesAgo = 1500 + (12 - index) * 700;
    return {
        srl: 89 + index,
        applicationSrl: (index % 2) + 1,
        // 이 이미지로 배포하면 컨테이너가 계속 종료되어 실패한다
        imageTag: index === 10 ? '1.2.2-crash' : `1.${Math.floor(index / 4)}.${index % 4}`,
        status: 'SUCCESS',
        reason: null,
        step: 'PUSH',
        message: '이미지를 레지스트리에 올렸습니다.',
        startedAt: minutesAgo(startedMinutesAgo),
        endedAt: minutesAgo(startedMinutesAgo - 5),
    };
});

const PAST_DEPLOY_JOBS = PAST_BUILD_JOBS.slice(0, 8).map(({ srl, applicationSrl }, index): DeployJob => ({
    srl: 193 + index,
    buildJobSrl: srl,
    applicationSrl,
    status: 'SUCCESS',
    reason: null,
    step: 'RUNNING',
    message: '모든 파드가 실행 중입니다.',
    roleId: 'mock-role-id',
    secretId: `mock-wrapped-secret-id-${193 + index}`,
}));

interface MockStore {
    applications: ApplicationFetch[];
    buildJobs: BuildJob[];
    deployJobs: DeployJob[];
    vaultUsernames: string[];
    vaultApplicationNames: string[];
}

// 화면에서 바꾼 내용은 메모리에만 남고, 새로고침하면 아래 샘플로 돌아간다
export const mockStore: MockStore = {
    applications: [
        {
            srl: 1,
            name: 'rose-api',
            namespace: 'garden',
            comment: '주문과 결제를 처리하는 API 서버',
            version: '1.4.2',
            labels: [
                { srl: 11, locationType: 'DEPLOYMENT', field: 'app', value: 'rose-api' },
                { srl: 12, locationType: 'SELECTOR', field: 'app', value: 'rose-api' },
                { srl: 13, locationType: 'TEMPLATE', field: 'app', value: 'rose-api' },
                { srl: 14, locationType: 'SERVICE', field: 'tier', value: 'backend' },
            ],
            deployment: {
                srl: 21,
                replicas: 3,
                terminationGracePeriodSeconds: 30,
                etcMap: {
                    strategy: { type: 'RollingUpdate', rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } },
                },
                containers: [
                    {
                        srl: 31,
                        deploymentSrl: 21,
                        name: 'rose-api',
                        image: 'registry.example.com/garden/rose-api',
                        imagePullPolicy: 'IF_NOT_PRESENT',
                        initialized: false,
                        entrypoints: ['java'],
                        args: ['-jar', '/app/rose-api.jar'],
                        resourceMap: {
                            requests: { cpu: '250m', memory: '512Mi' },
                            limits: { cpu: '1', memory: '1Gi' },
                        },
                        probeMap: {
                            readinessProbe: {
                                httpGet: { path: '/actuator/health/readiness', port: 8080 },
                                initialDelaySeconds: 10,
                                periodSeconds: 10,
                            },
                            livenessProbe: {
                                httpGet: { path: '/actuator/health/liveness', port: 8080 },
                                initialDelaySeconds: 30,
                                failureThreshold: 3,
                            },
                        },
                        etcMap: { ports: [{ containerPort: 8080 }] },
                    },
                    {
                        srl: 32,
                        deploymentSrl: 21,
                        name: 'log-agent',
                        image: 'registry.example.com/garden/log-agent:2.1.0',
                        imagePullPolicy: 'ALWAYS',
                        initialized: false,
                        entrypoints: [],
                        args: ['--config', '/etc/agent/agent.yaml'],
                        resourceMap: { requests: { cpu: '50m', memory: '64Mi' } },
                        probeMap: {},
                        etcMap: {},
                    },
                ],
            },
            volumes: [
                {
                    srl: 41,
                    name: 'agent-config',
                    sourceType: 'CONFIG_MAP',
                    sourceName: 'rose-agent-config',
                    sourceKey: 'agent.yaml',
                    mounts: [
                        {
                            srl: 51,
                            containerSrl: 32,
                            volumeSrl: 41,
                            path: '/etc/agent/agent.yaml',
                            subPath: 'agent.yaml',
                            readOnly: true,
                        },
                    ],
                },
                {
                    srl: 42,
                    name: 'upload-storage',
                    sourceType: 'PERSISTENT_VOLUME_CLAIM',
                    sourceName: 'rose-upload-pvc',
                    sourceKey: '',
                    mounts: [
                        {
                            srl: 52,
                            containerSrl: 31,
                            volumeSrl: 42,
                            path: '/var/lib/rose/uploads',
                            subPath: '',
                            readOnly: false,
                        },
                    ],
                },
            ],
            services: [
                {
                    srl: 61,
                    name: 'rose-api',
                    serviceType: 'CLUSTER_IP',
                    protocolType: 'TCP',
                    port: 80,
                    targetPort: 8080,
                    nodePort: null,
                },
            ],
            environments: [
                { srl: 71, name: 'SPRING_PROFILES_ACTIVE', value: 'production' },
                { srl: 72, name: 'TZ', value: 'Asia/Seoul' },
            ],
            secretStorages: [
                { srl: 81, name: 'database', path: 'garden/rose-api/database', fileName: 'database', formType: 'YAML' },
            ],
            project: {
                srl: 91,
                name: 'rose-api',
                owner: 'flower-garden',
                branch: 'main',
                dockerfilePath: './Dockerfile',
            },
        },
        {
            srl: 2,
            name: 'tulip-web',
            namespace: 'garden',
            comment: '고객이 사용하는 웹 화면',
            version: '2.0.1',
            labels: [
                { srl: 15, locationType: 'SELECTOR', field: 'app', value: 'tulip-web' },
                { srl: 16, locationType: 'TEMPLATE', field: 'app', value: 'tulip-web' },
            ],
            deployment: {
                srl: 22,
                replicas: 2,
                terminationGracePeriodSeconds: 10,
                etcMap: {},
                containers: [
                    {
                        srl: 33,
                        deploymentSrl: 22,
                        name: 'tulip-web',
                        image: 'registry.example.com/garden/tulip-web',
                        imagePullPolicy: 'IF_NOT_PRESENT',
                        initialized: false,
                        entrypoints: [],
                        args: [],
                        resourceMap: { limits: { cpu: '200m', memory: '128Mi' } },
                        probeMap: { readinessProbe: { httpGet: { path: '/', port: 'http' } } },
                        etcMap: { ports: [{ name: 'http', containerPort: 80 }] },
                    },
                ],
            },
            volumes: [],
            services: [
                {
                    srl: 62,
                    name: 'tulip-web',
                    serviceType: 'NODE_PORT',
                    protocolType: 'TCP',
                    port: 80,
                    targetPort: 80,
                    nodePort: 30080,
                },
            ],
            environments: [],
            secretStorages: [],
            project: {
                srl: 92,
                name: 'tulip-web',
                owner: 'flower-garden',
                branch: 'develop',
                dockerfilePath: './docker/Dockerfile',
            },
        },
        {
            srl: 3,
            name: 'lavender-batch',
            namespace: 'nursery',
            comment: '매일 새벽 통계를 모으는 배치 작업',
            version: '0.3.0',
            labels: [],
            deployment: null,
            volumes: [],
            services: [],
            environments: [{ srl: 73, name: 'BATCH_SIZE', value: '500' }],
            secretStorages: [],
            project: null,
        },
    ],
    buildJobs: [
        ...PAST_BUILD_JOBS,
        {
            srl: 101,
            applicationSrl: 1,
            imageTag: '1.4.1',
            status: 'SUCCESS',
            reason: null,
            step: 'PUSH',
            message: '이미지를 레지스트리에 올렸습니다.',
            startedAt: minutesAgo(1500),
            endedAt: minutesAgo(1494),
        },
        {
            srl: 102,
            applicationSrl: 2,
            imageTag: '2.0.1',
            status: 'SUCCESS',
            reason: null,
            step: 'PUSH',
            message: '이미지를 레지스트리에 올렸습니다.',
            startedAt: minutesAgo(320),
            endedAt: minutesAgo(317),
        },
        {
            srl: 103,
            applicationSrl: 3,
            imageTag: '0.3.0',
            status: 'FAIL',
            reason: '의존성을 내려받지 못했습니다.',
            step: 'BUILD',
            message: 'npm ci 실행 중 오류가 발생했습니다.',
            startedAt: minutesAgo(180),
            endedAt: minutesAgo(178),
        },
        {
            srl: 104,
            applicationSrl: 1,
            imageTag: '1.4.2',
            status: 'SUCCESS',
            reason: null,
            step: 'PUSH',
            message: '이미지를 레지스트리에 올렸습니다.',
            startedAt: minutesAgo(60),
            endedAt: minutesAgo(54),
        },
        {
            srl: 105,
            applicationSrl: 2,
            imageTag: '2.1.0-rc.1',
            status: 'PENDING',
            reason: null,
            step: 'DOWNLOAD',
            message: null,
            startedAt: null,
            endedAt: null,
        },
        {
            srl: 106,
            applicationSrl: 1,
            imageTag: '1.5.0-rc.1',
            status: 'PROGRESS',
            reason: null,
            step: 'BUILD',
            message: '이미지를 빌드하고 있습니다.',
            startedAt: minutesAgo(2),
            endedAt: null,
        },
    ],
    deployJobs: [
        ...PAST_DEPLOY_JOBS,
        {
            srl: 201,
            buildJobSrl: 101,
            applicationSrl: 1,
            status: 'SUCCESS',
            reason: null,
            step: 'RUNNING',
            message: '모든 파드가 실행 중입니다.',
            roleId: 'mock-role-id-rose-api',
            secretId: 'mock-wrapped-secret-id-201',
        },
        {
            srl: 202,
            buildJobSrl: 102,
            applicationSrl: 2,
            status: 'FAIL',
            reason: '이미지를 가져오지 못했습니다.',
            step: 'IMAGE_PULL_BACK_OFF',
            message: '레지스트리 응답이 없어 다시 시도하고 있습니다.',
            roleId: 'mock-role-id-tulip-web',
            secretId: 'mock-wrapped-secret-id-202',
        },
        {
            srl: 203,
            buildJobSrl: 102,
            applicationSrl: 2,
            status: 'PENDING',
            reason: null,
            step: 'WAITING',
            message: null,
            roleId: 'mock-role-id-tulip-web',
            secretId: 'mock-wrapped-secret-id-203',
        },
        {
            srl: 204,
            buildJobSrl: 104,
            applicationSrl: 1,
            status: 'PROGRESS',
            reason: null,
            step: 'CONTAINER_CREATING',
            message: '새 파드 3개 중 1개가 준비됐습니다.',
            roleId: 'mock-role-id-rose-api',
            secretId: 'mock-wrapped-secret-id-204',
        },
    ],
    vaultUsernames: ['gardener', 'florist', 'beekeeper'],
    vaultApplicationNames: ['rose-api', 'tulip-web'],
};
