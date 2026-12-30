import { getApplications } from '@apis/app/application.api';
import type { Application } from '@apis/app/application.model';
import { getBuildJobs, postBuildJob, postFailBuildJob } from '@apis/app/build.api';
import type { BuildJob, BuildJobSave } from '@apis/app/build.model';
import type { JobStatus } from '@apis/app/job.model';
import JobBed from '@components/job-bed';
import JobHistory from '@components/job-history';
import JobWatchButton from '@components/job-watch-button';
import PageHeader from '@components/page-header';
import { useToast } from '@components/toast';
import { useAutoDeployStore } from '@hooks/use-auto-deploy-store';
import useJobWatch from '@hooks/use-job-watch';
import useMount from '@hooks/use-mount';
import useRequest from '@hooks/use-request';
import useVaultAuth from '@hooks/use-vault-auth';
import { getErrorMessage } from '@utils/error-message';
import { getApplicationName } from '@utils/job';
import { Check, CircleAlert, Clock3, CloudRain, LoaderCircle, Sprout, X, type LucideIcon } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { formatBuildDate } from './build-job.util';
import BuildJobDetail from './components/build-job-detail.component';
import BuildPlant from './components/build-plant.component';
import BuildForm from './form/build.form';

const RECENT_BUILD_COUNT = 5;

const PLANT_STATUSES: Record<JobStatus, { label: string; icon: LucideIcon; className: string }> = {
    PENDING: { label: '대기', icon: Clock3, className: 'text-[#5f5646]' },
    PROGRESS: { label: '진행 중', icon: Sprout, className: 'text-[#35566b]' },
    SUCCESS: { label: '성공', icon: Check, className: 'text-[#3f5f35]' },
    FAIL: { label: '실패', icon: X, className: 'text-[#87443a]' },
};

export default function BuildPage() {
    const toast = useToast();
    const { fetch: fetchApplications, loading: isLoadingApplications } = useRequest(getApplications);
    const { fetch: fetchBuildJobs, loading: isLoadingBuildJobs } = useRequest(getBuildJobs);
    const { fetch: createBuildJob, loading: isCreatingBuildJob } = useRequest(postBuildJob);
    const { fetch: failBuildJob, loading: isFailingBuildJob } = useRequest(postFailBuildJob);
    const { user: vaultUser, requireAuth: requireVaultAuth } = useVaultAuth();
    const { reservations, addReservation, removeReservation } = useAutoDeployStore();
    const [applications, setApplications] = useState<Application[]>([]);
    const [chosenBuildJobSrl, setChosenBuildJobSrl] = useState<number | null>(null);
    const [loadError, setLoadError] = useState('');

    const applicationNamesBySrl = useMemo(
        () => new Map(applications.map((application) => [application.srl, application.name])),
        [applications],
    );

    const {
        jobs: buildJobs,
        lastLoadedSrl,
        refreshJobs: refreshBuildJobs,
        isWatching,
        remainingSeconds,
        pollCount,
        startWatch,
        stopWatch,
    } = useJobWatch({
        fetchJobs: useCallback(() => fetchBuildJobs({}), [fetchBuildJobs]),
        onFinish: ({ status, applicationSrl }) => {
            const applicationName = getApplicationName(applicationNamesBySrl, applicationSrl);
            if (status === 'SUCCESS') toast.success(`${applicationName} 빌드가 꽃을 피웠습니다.`);
            else toast.error(`${applicationName} 빌드가 실패했습니다.`);
        },
        onPollError: (error) =>
            toast.error('빌드 현황을 불러오지 못해 자동 업데이트를 멈췄습니다.', { error: getErrorMessage(error) }),
    });

    const loadBuildPage = useCallback(async () => {
        setLoadError('');
        try {
            const [applicationList] = await Promise.all([fetchApplications({}), refreshBuildJobs()]);
            setApplications(applicationList);
        } catch (error) {
            const message = getErrorMessage(error);
            setLoadError(message);
            toast.error('빌드 현황을 불러오지 못했습니다.', { error: message });
        }
    }, [fetchApplications, refreshBuildJobs, toast]);

    useMount(() => {
        void loadBuildPage();
    });

    const handleCreateBuildJob = async (buildJobSave: BuildJobSave, shouldAutoDeploy: boolean) => {
        // 빌드가 끝난 뒤 로그인 때문에 멈추지 않도록 먼저 확인한다
        if (shouldAutoDeploy && !requireVaultAuth()) {
            toast.error('자동 배포를 하려면 Vault 로그인이 필요합니다.');
            return false;
        }
        try {
            const { srl, applicationSrl } = await createBuildJob({ body: buildJobSave });
            if (shouldAutoDeploy) {
                addReservation({
                    buildJobSrl: srl,
                    applicationName: getApplicationName(applicationNamesBySrl, applicationSrl),
                });
            }
        } catch (error) {
            toast.error('빌드 작업을 생성하지 못했습니다.', { error: getErrorMessage(error) });
            return false;
        }
        toast.success(
            shouldAutoDeploy ? '빌드 씨앗을 심었습니다. 꽃이 피면 바로 배포합니다.' : '빌드 씨앗을 심었습니다.',
        );
        setChosenBuildJobSrl(null);
        await loadBuildPage();
        startWatch();
        return true;
    };

    const handleFailBuildJob = async (buildJobSrl: number, reason: string) => {
        try {
            await failBuildJob({ path: { srl: buildJobSrl }, body: { reason } });
        } catch (error) {
            toast.error('빌드 작업을 실패 처리하지 못했습니다.', { error: getErrorMessage(error) });
            return;
        }
        toast.success('빌드 작업을 실패 처리했습니다.');
        await loadBuildPage();
    };

    const sortedBuildJobs = useMemo(
        () => [...(buildJobs ?? [])].sort((left, right) => right.srl - left.srl),
        [buildJobs],
    );
    const recentBuildJobs = sortedBuildJobs.slice(0, RECENT_BUILD_COUNT);
    const pastBuildJobs = sortedBuildJobs.slice(RECENT_BUILD_COUNT);
    const selectedBuildJob = recentBuildJobs.find(({ srl }) => srl === chosenBuildJobSrl) ?? recentBuildJobs[0];

    const renderBuildJobDetail = (buildJob: BuildJob) => (
        <BuildJobDetail
            key={buildJob.srl}
            buildJob={buildJob}
            applicationName={getApplicationName(applicationNamesBySrl, buildJob.applicationSrl)}
            isFailing={isFailingBuildJob}
            isAutoDeployReserved={reservations.some(({ buildJobSrl }) => buildJobSrl === buildJob.srl)}
            hasVaultUser={vaultUser !== null}
            onVaultLogin={requireVaultAuth}
            onCancelAutoDeploy={() => removeReservation(buildJob.srl)}
            onFail={(buildJobSrl, reason) => void handleFailBuildJob(buildJobSrl, reason)}
        />
    );

    return (
        <div className="min-h-full overflow-y-auto bg-[#f7f9f5] text-[#354132]">
            <PageHeader
                title="빌드"
                isRefreshing={isLoadingApplications || (isLoadingBuildJobs && !isWatching)}
                onRefresh={() => void loadBuildPage()}
            />

            <main className="mx-auto max-w-295 px-5 py-8 sm:px-8 sm:py-12">
                <h1 className="text-3xl font-bold tracking-[-1.2px] text-[#354132] sm:text-4xl">빌드 정원</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#636a60]">
                    빌드를 만들면 씨앗이 심어지고, 단계가 끝날 때마다 자라 성공하면 꽃이 핍니다.
                </p>

                <section className="mt-8" aria-label="새 빌드 작업">
                    <BuildForm
                        applications={applications}
                        isCreating={isCreatingBuildJob}
                        vaultUserName={vaultUser?.name}
                        onCreate={handleCreateBuildJob}
                    />
                </section>

                <section className="mt-10" aria-labelledby="recent-build-title">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 id="recent-build-title" className="text-lg font-bold text-[#465342]">
                            최근 빌드
                        </h2>
                        {selectedBuildJob && (
                            <JobWatchButton
                                icon={CloudRain}
                                watchingMessage="빌드 현황을 자동으로 업데이트하고 있습니다."
                                isWatching={isWatching}
                                remainingSeconds={remainingSeconds}
                                onStart={startWatch}
                                onStop={stopWatch}
                            />
                        )}
                    </div>

                    {selectedBuildJob ? (
                        <>
                            <JobBed
                                title="최근 빌드"
                                ground="soil"
                                jobs={recentBuildJobs}
                                selectedJobSrl={selectedBuildJob.srl}
                                getLabel={({ applicationSrl, imageTag, status }) => {
                                    const applicationName = getApplicationName(applicationNamesBySrl, applicationSrl);
                                    return {
                                        applicationName,
                                        accessibleName: `${applicationName} ${imageTag} 빌드`,
                                        status: PLANT_STATUSES[status],
                                    };
                                }}
                                renderPlant={(buildJob, isSelected) => (
                                    <BuildPlant
                                        buildJob={buildJob}
                                        isSelected={isSelected}
                                        isWatching={isWatching}
                                        pollCount={pollCount}
                                        shouldDropSeed={buildJob.srl > lastLoadedSrl}
                                    />
                                )}
                                onSelect={setChosenBuildJobSrl}
                            />
                            <div className="mt-4">{renderBuildJobDetail(selectedBuildJob)}</div>
                        </>
                    ) : loadError ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-center"
                            role="alert"
                        >
                            <CircleAlert className="h-7 w-7 text-[#ad786f]" aria-hidden="true" />
                            <p className="text-sm font-semibold text-[#626b5c]">빌드 현황을 불러오지 못했습니다.</p>
                            <p className="max-w-md text-xs break-all text-[#656a62]">{loadError}</p>
                            <button
                                type="button"
                                onClick={() => void loadBuildPage()}
                                className="mt-1 rounded-full bg-[#edf3e8] px-4 py-2 text-xs font-semibold text-[#5c6c55]"
                            >
                                다시 시도
                            </button>
                        </div>
                    ) : buildJobs === null ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-[#636a5f]"
                            role="status"
                        >
                            <LoaderCircle className="h-6 w-6 animate-spin text-[#7a8c6d] motion-reduce:animate-none" />
                            빌드 현황을 확인하고 있어요...
                        </div>
                    ) : (
                        <div className="flex min-h-64 flex-col items-center justify-center text-center">
                            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#edf3e8] text-[#7a8c6d]">
                                <Sprout className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-4 text-sm font-bold text-[#5b6655]">아직 심은 빌드가 없습니다.</h3>
                            <p className="mt-2 text-xs text-[#656b63]">
                                위에서 애플리케이션과 이미지 태그를 선택해 첫 빌드를 시작하세요.
                            </p>
                        </div>
                    )}
                </section>

                {pastBuildJobs.length > 0 && (
                    <JobHistory
                        title="지난 빌드"
                        jobs={pastBuildJobs}
                        renderSummary={({ applicationSrl, imageTag, startedAt }) => (
                            <>
                                <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                                    <span className="block truncate text-sm font-semibold text-[#44513f]">
                                        {getApplicationName(applicationNamesBySrl, applicationSrl)}
                                    </span>
                                    <span className="block truncate font-mono text-xs text-[#596653]">{imageTag}</span>
                                </span>
                                <span className="hidden text-xs text-[#636a5f] sm:block">
                                    {formatBuildDate(startedAt)}
                                </span>
                            </>
                        )}
                        renderDetail={renderBuildJobDetail}
                    />
                )}
            </main>
        </div>
    );
}
