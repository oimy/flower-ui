import { getApplications } from '@apis/app/application.api';
import type { Application } from '@apis/app/application.model';
import { getBuildJobs } from '@apis/app/build.api';
import type { BuildJob } from '@apis/app/build.model';
import { getDeployJobs, postDeployJob, postFailDeployJob } from '@apis/app/deploy.api';
import type { DeployJob } from '@apis/app/deploy.model';
import type { JobStatus } from '@apis/app/job.model';
import { postAppRoleId, postAppSecretId } from '@apis/vault/approle.api';
import { getTokenHeader } from '@apis/vault/vault.util';
import JobBed from '@components/job-bed';
import JobHistory from '@components/job-history';
import JobWatchButton from '@components/job-watch-button';
import PageHeader from '@components/page-header';
import { useToast } from '@components/toast';
import useJobWatch from '@hooks/use-job-watch';
import useMount from '@hooks/use-mount';
import useRequest from '@hooks/use-request';
import useVaultAuth from '@hooks/use-vault-auth';
import { getErrorMessage } from '@utils/error-message';
import { getApplicationName } from '@utils/job';
import { isAxiosError } from 'axios';
import {
    Check,
    CircleAlert,
    Clock3,
    Flower2,
    LoaderCircle,
    RotateCw,
    Sprout,
    Wind,
    X,
    type LucideIcon,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import DeployFlower from './deploy-flower.component';
import DeployForm from './deploy-form.component';
import DeployJobDetail from './deploy-job-detail.component';
import { getRetryMessage } from './deploy-job.util';

const RECENT_DEPLOY_COUNT = 5;

interface FlowerStatus {
    label: string;
    icon: LucideIcon;
    className: string;
}

const FLOWER_STATUSES: Record<JobStatus, FlowerStatus> = {
    PENDING: { label: '대기', icon: Clock3, className: 'text-[#5f5646]' },
    PROGRESS: { label: '진행 중', icon: Flower2, className: 'text-[#35566b]' },
    SUCCESS: { label: '성공', icon: Check, className: 'text-[#3f5f35]' },
    FAIL: { label: '실패', icon: X, className: 'text-[#87443a]' },
};
const RETRYING_FLOWER_STATUS: FlowerStatus = { label: '재시도 중', icon: RotateCw, className: 'text-[#6b5413]' };

export default function DeployPage() {
    const toast = useToast();
    const { fetch: fetchApplications, loading: isLoadingApplications } = useRequest(getApplications);
    const { fetch: fetchBuildJobs, loading: isLoadingBuildJobs } = useRequest(getBuildJobs);
    const { fetch: fetchDeployJobs, loading: isLoadingDeployJobs } = useRequest(getDeployJobs);
    const { fetch: failDeployJob, loading: isFailingDeployJob } = useRequest(postFailDeployJob);
    const { fetch: fetchRoleId, loading: isFetchingRoleId } = useRequest(postAppRoleId);
    const { fetch: fetchSecretId, loading: isFetchingSecretId } = useRequest(postAppSecretId);
    const { fetch: createDeployJob, loading: isCreatingDeployJob } = useRequest(postDeployJob);
    const { user: vaultUser, requireAuth: requireVaultAuth, clearAuth: clearVaultToken } = useVaultAuth();
    const [applications, setApplications] = useState<Application[]>([]);
    const [buildJobs, setBuildJobs] = useState<BuildJob[]>([]);
    const [chosenDeployJobSrl, setChosenDeployJobSrl] = useState<number | null>(null);
    const [loadError, setLoadError] = useState('');

    const applicationNamesBySrl = useMemo(
        () => new Map(applications.map((application) => [application.srl, application.name])),
        [applications],
    );

    const {
        jobs: deployJobs,
        lastLoadedSrl,
        refreshJobs: refreshDeployJobs,
        isWatching,
        remainingSeconds,
        pollCount,
        startWatch,
        stopWatch,
    } = useJobWatch({
        fetchJobs: useCallback(() => fetchDeployJobs({}), [fetchDeployJobs]),
        onFinish: ({ status, applicationSrl }) => {
            const applicationName = getApplicationName(applicationNamesBySrl, applicationSrl);
            if (status === 'SUCCESS') toast.success(`${applicationName} 배포에 나비와 벌이 찾아왔습니다.`);
            else toast.error(`${applicationName} 배포가 실패했습니다.`);
        },
        onPollError: (error) =>
            toast.error('배포 현황을 불러오지 못해 자동 업데이트를 멈췄습니다.', { error: getErrorMessage(error) }),
    });

    const loadDeployPage = useCallback(async () => {
        setLoadError('');
        try {
            const [applicationList, buildJobList] = await Promise.all([
                fetchApplications({}),
                fetchBuildJobs({}),
                refreshDeployJobs(),
            ]);
            setApplications(applicationList);
            setBuildJobs(buildJobList);
        } catch (error) {
            const message = getErrorMessage(error);
            setLoadError(message);
            toast.error('배포 현황을 불러오지 못했습니다.', { error: message });
        }
    }, [fetchApplications, fetchBuildJobs, refreshDeployJobs, toast]);

    useMount(() => {
        void loadDeployPage();
    });

    const handleCreateDeployJob = async (buildJob: BuildJob) => {
        const applicationName = applicationNamesBySrl.get(buildJob.applicationSrl);
        if (!applicationName) {
            toast.error('선택한 빌드의 애플리케이션 정보를 찾지 못했습니다.');
            return;
        }

        const authenticatedVaultUser = requireVaultAuth();
        if (!authenticatedVaultUser) {
            toast.error('Vault 로그인이 필요합니다.');
            return;
        }

        const approleName = `${applicationName}-app`;
        try {
            const headers = getTokenHeader(authenticatedVaultUser.token);
            const [roleIdResponse, secretIdResponse] = await Promise.all([
                fetchRoleId({ path: { approleName }, headers }),
                fetchSecretId({ path: { approleName }, headers }),
            ]);
            const roleId = roleIdResponse.data?.roleId;
            const secretId = secretIdResponse.wrapInfo?.token;
            if (typeof roleId !== 'string' || typeof secretId !== 'string') {
                throw new Error('AppRole 인증 정보 응답 형식이 올바르지 않습니다.');
            }
            if (!roleId || !secretId) throw new Error('AppRole 인증 정보를 모두 받아오지 못했습니다.');

            await createDeployJob({
                body: { buildJobSrl: buildJob.srl, applicationSrl: buildJob.applicationSrl, roleId, secretId },
            });
        } catch (error) {
            if (isAxiosError(error) && error.response?.status === 401) {
                clearVaultToken();
                requireVaultAuth();
            }
            toast.error('배포 작업을 생성하지 못했습니다.', { error: getErrorMessage(error) });
            return;
        }
        toast.success('배포할 꽃을 심었습니다.');
        setChosenDeployJobSrl(null);
        await loadDeployPage();
        startWatch();
    };

    const handleFailDeployJob = async (deployJobSrl: number, reason: string) => {
        try {
            await failDeployJob({ path: { srl: deployJobSrl }, body: { reason } });
        } catch (error) {
            toast.error('배포 작업을 실패 처리하지 못했습니다.', { error: getErrorMessage(error) });
            return;
        }
        toast.success('배포 작업을 실패 처리했습니다.');
        await loadDeployPage();
    };

    const buildJobsBySrl = useMemo(() => new Map(buildJobs.map((buildJob) => [buildJob.srl, buildJob])), [buildJobs]);
    const completedBuildJobs = useMemo(
        () => buildJobs.filter(({ status }) => status === 'SUCCESS').sort((left, right) => right.srl - left.srl),
        [buildJobs],
    );
    const sortedDeployJobs = useMemo(
        () => [...(deployJobs ?? [])].sort((left, right) => right.srl - left.srl),
        [deployJobs],
    );
    const recentDeployJobs = sortedDeployJobs.slice(0, RECENT_DEPLOY_COUNT);
    const pastDeployJobs = sortedDeployJobs.slice(RECENT_DEPLOY_COUNT);
    const selectedDeployJob = recentDeployJobs.find(({ srl }) => srl === chosenDeployJobSrl) ?? recentDeployJobs[0];
    const isAuthenticating = isFetchingRoleId || isFetchingSecretId;

    const renderDeployJobDetail = (deployJob: DeployJob) => (
        <DeployJobDetail
            key={deployJob.srl}
            deployJob={deployJob}
            applicationName={getApplicationName(applicationNamesBySrl, deployJob.applicationSrl)}
            buildJob={buildJobsBySrl.get(deployJob.buildJobSrl)}
            isFailing={isFailingDeployJob}
            isCreating={isAuthenticating || isCreatingDeployJob}
            onFail={(deployJobSrl, reason) => void handleFailDeployJob(deployJobSrl, reason)}
            onRedeploy={(buildJob) => void handleCreateDeployJob(buildJob)}
        />
    );

    return (
        <div className="min-h-full overflow-y-auto bg-[#f7f9f5] text-[#354132]">
            <PageHeader
                title="배포"
                isRefreshing={isLoadingApplications || isLoadingBuildJobs || (isLoadingDeployJobs && !isWatching)}
                onRefresh={() => void loadDeployPage()}
            />

            <main className="mx-auto max-w-295 px-5 py-8 sm:px-8 sm:py-12">
                <h1 className="text-3xl font-bold tracking-[-1.2px] text-[#354132] sm:text-4xl">배포 정원</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#636a60]">
                    완료된 빌드를 배포하면 핀 꽃이 심어지고, 성공하면 나비와 벌이 날아듭니다.
                </p>

                <section className="mt-8" aria-label="새 배포 작업">
                    <DeployForm
                        completedBuildJobs={completedBuildJobs}
                        applicationNamesBySrl={applicationNamesBySrl}
                        vaultUserName={vaultUser?.name}
                        progress={isAuthenticating ? 'authenticating' : isCreatingDeployJob ? 'creating' : 'idle'}
                        onCreate={(buildJob) => void handleCreateDeployJob(buildJob)}
                    />
                </section>

                <section className="mt-10" aria-labelledby="recent-deploy-title">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 id="recent-deploy-title" className="text-lg font-bold text-[#465342]">
                            최근 배포
                        </h2>
                        {selectedDeployJob && (
                            <JobWatchButton
                                icon={Wind}
                                watchingMessage="배포 현황을 자동으로 업데이트하고 있습니다."
                                isWatching={isWatching}
                                remainingSeconds={remainingSeconds}
                                onStart={startWatch}
                                onStop={stopWatch}
                            />
                        )}
                    </div>

                    {selectedDeployJob ? (
                        <>
                            <JobBed
                                title="최근 배포"
                                ground="meadow"
                                jobs={recentDeployJobs}
                                selectedJobSrl={selectedDeployJob.srl}
                                getLabel={(deployJob) => {
                                    const { srl, applicationSrl, status } = deployJob;
                                    const applicationName = getApplicationName(applicationNamesBySrl, applicationSrl);
                                    return {
                                        applicationName,
                                        accessibleName: `${applicationName} 배포 ${srl}`,
                                        status: getRetryMessage(deployJob)
                                            ? RETRYING_FLOWER_STATUS
                                            : FLOWER_STATUSES[status],
                                    };
                                }}
                                renderPlant={(deployJob, isSelected) => (
                                    <DeployFlower
                                        deployJob={deployJob}
                                        isSelected={isSelected}
                                        isWatching={isWatching}
                                        pollCount={pollCount}
                                        shouldPlant={deployJob.srl > lastLoadedSrl}
                                    />
                                )}
                                onSelect={setChosenDeployJobSrl}
                            />
                            <div className="mt-4">{renderDeployJobDetail(selectedDeployJob)}</div>
                        </>
                    ) : loadError ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-center"
                            role="alert"
                        >
                            <CircleAlert className="h-7 w-7 text-[#ad786f]" aria-hidden="true" />
                            <p className="text-sm font-semibold text-[#626b5c]">배포 현황을 불러오지 못했습니다.</p>
                            <p className="max-w-md text-xs break-all text-[#656a62]">{loadError}</p>
                            <button
                                type="button"
                                onClick={() => void loadDeployPage()}
                                className="mt-1 rounded-full bg-[#edf3e8] px-4 py-2 text-xs font-semibold text-[#5c6c55]"
                            >
                                다시 시도
                            </button>
                        </div>
                    ) : deployJobs === null ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-[#636a5f]"
                            role="status"
                        >
                            <LoaderCircle className="h-6 w-6 animate-spin text-[#7a8c6d] motion-reduce:animate-none" />
                            배포 현황을 확인하고 있어요...
                        </div>
                    ) : (
                        <div className="flex min-h-64 flex-col items-center justify-center text-center">
                            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#edf3e8] text-[#7a8c6d]">
                                <Sprout className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-4 text-sm font-bold text-[#5b6655]">아직 만든 배포가 없습니다.</h3>
                            <p className="mt-2 text-xs text-[#656b63]">
                                위에서 완료된 빌드를 골라 첫 배포를 시작하세요.
                            </p>
                        </div>
                    )}
                </section>

                {pastDeployJobs.length > 0 && (
                    <JobHistory
                        title="지난 배포"
                        jobs={pastDeployJobs}
                        renderSummary={({ srl, applicationSrl, buildJobSrl }) => (
                            <>
                                <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                                    <span className="block truncate text-sm font-semibold text-[#44513f]">
                                        {getApplicationName(applicationNamesBySrl, applicationSrl)}
                                    </span>
                                    <span className="block truncate font-mono text-xs text-[#596653]">
                                        {buildJobsBySrl.get(buildJobSrl)?.imageTag ?? `빌드 #${buildJobSrl}`}
                                    </span>
                                </span>
                                <span className="hidden text-xs text-[#636a5f] sm:block">배포 #{srl}</span>
                            </>
                        )}
                        renderDetail={renderDeployJobDetail}
                    />
                )}
            </main>
        </div>
    );
}
