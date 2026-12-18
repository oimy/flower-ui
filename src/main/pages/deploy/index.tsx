import { getApplications } from '@apis/app/application.api';
import type { Application } from '@apis/app/application.model';
import { getBuildJobs } from '@apis/app/build.api';
import type { BuildJob } from '@apis/app/build.model';
import { getDeployJobs, postDeployJob, postFailDeployJob } from '@apis/app/deploy.api';
import type { DeployJob, DeployJobSave } from '@apis/app/deploy.model';
import { postAppRoleId, postAppSecretId } from '@apis/vault/approle.api';
import { postUserpassLogin } from '@apis/vault/userpass.api';
import type { UserpassLogin } from '@apis/vault/userpass.model';
import { getTokenHeader } from '@apis/vault/vault.util';
import { useToast } from '@components/toast';
import useMount from '@hooks/use-mount';
import useRequest from '@hooks/use-request';
import { CircleAlert, LoaderCircle, Plus, RefreshCw, Sprout } from 'lucide-react';
import { useCallback, useMemo, useState, type FormEvent } from 'react';

const DEPLOY_STEP_LABEL: Record<DeployJob['step'], string> = {
    PENDING: '대기',
    RUNNING: '실행 중',
    SUCCEEDED: '완료',
    FAILED: '실패',
    UNKNOWN: '알 수 없음',
    CONTAINER_CREATING: '컨테이너 생성',
    TERMINATING: '종료 중',
    CRASH_LOOP_BACK_OFF: '재시작 반복',
    IMAGE_PULL_BACK_OFF: '이미지 가져오기 반복',
};

const DEPLOY_STEP_CLASS: Record<DeployJob['step'], string> = {
    PENDING: 'bg-[#f1f4ee] text-[#778174]',
    RUNNING: 'bg-[#e8f0f7] text-[#557791]',
    SUCCEEDED: 'bg-[#e8f1e4] text-[#58704f]',
    FAILED: 'bg-[#fbefec] text-[#a56f66]',
    UNKNOWN: 'bg-[#f1f4ee] text-[#778174]',
    CONTAINER_CREATING: 'bg-[#e8f0f7] text-[#557791]',
    TERMINATING: 'bg-[#f4f0dc] text-[#927e45]',
    CRASH_LOOP_BACK_OFF: 'bg-[#fbefec] text-[#a56f66]',
    IMAGE_PULL_BACK_OFF: 'bg-[#f4f0dc] text-[#927e45]',
};

const JOB_STATUS_LABEL: Record<DeployJob['status'], string> = {
    PENDING: '대기',
    PROGRESS: '진행 중',
    SUCCESS: '성공',
    FAIL: '실패',
};

const JOB_STATUS_CLASS: Record<DeployJob['status'], string> = {
    PENDING: 'bg-[#f1f4ee] text-[#778174]',
    PROGRESS: 'bg-[#e8f0f7] text-[#557791]',
    SUCCESS: 'bg-[#e8f1e4] text-[#58704f]',
    FAIL: 'bg-[#fbefec] text-[#a56f66]',
};

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

export default function DeployPage() {
    const toast = useToast();
    const { fetch: fetchApplications, loading: isLoadingApplications } = useRequest(getApplications);
    const { fetch: fetchBuildJobs, loading: isLoadingBuildJobs } = useRequest(getBuildJobs);
    const { fetch: fetchDeployJobs, loading: isLoadingDeployJobs } = useRequest(getDeployJobs);
    const { fetch: failDeployJob, loading: isFailingDeployJob } = useRequest(postFailDeployJob);
    const { fetch: loginToVault, loading: isLoggingIn } = useRequest(postUserpassLogin);
    const { fetch: fetchRoleId, loading: isFetchingRoleId } = useRequest(postAppRoleId);
    const { fetch: fetchSecretId, loading: isFetchingSecretId } = useRequest(postAppSecretId);
    const { fetch: createDeployJob, loading: isCreatingDeployJob } = useRequest(postDeployJob);
    const [applications, setApplications] = useState<Application[]>([]);
    const [buildJobs, setBuildJobs] = useState<BuildJob[]>([]);
    const [deployJobs, setDeployJobs] = useState<DeployJob[]>([]);
    const [selectedBuildSrl, setSelectedBuildSrl] = useState<number | null>(null);
    const [credentials, setCredentials] = useState<UserpassLogin>({ username: '', password: '' });
    const [loadError, setLoadError] = useState('');
    const [failingDeployJobSrl, setFailingDeployJobSrl] = useState<number | null>(null);
    const [failReason, setFailReason] = useState('');

    const loadDeployPage = useCallback(async () => {
        setLoadError('');
        try {
            const [applicationList, buildJobList, deployJobList] = await Promise.all([
                fetchApplications({}),
                fetchBuildJobs({}),
                fetchDeployJobs({}),
            ]);
            setApplications(applicationList);
            setBuildJobs(buildJobList);
            setDeployJobs(deployJobList);
            const completedBuildJobs = buildJobList
                .filter((buildJob) => buildJob.status === 'SUCCESS')
                .sort((left, right) => right.srl - left.srl);
            setSelectedBuildSrl((current) =>
                completedBuildJobs.some((buildJob) => buildJob.srl === current)
                    ? current
                    : (completedBuildJobs[0]?.srl ?? null),
            );
        } catch (error) {
            const message = getErrorMessage(error);
            setLoadError(message);
            toast.error('배포 현황을 불러오지 못했습니다.', { error: message });
        }
    }, [fetchApplications, fetchBuildJobs, fetchDeployJobs, toast]);

    useMount(() => {
        void loadDeployPage();
    });

    const applicationNames = useMemo(
        () => new Map(applications.map((application) => [application.srl, application.name])),
        [applications],
    );
    const completedBuildJobs = useMemo(
        () => buildJobs.filter((buildJob) => buildJob.status === 'SUCCESS').sort((left, right) => right.srl - left.srl),
        [buildJobs],
    );
    const sortedDeployJobs = useMemo(() => [...deployJobs].sort((left, right) => right.srl - left.srl), [deployJobs]);
    const selectedBuildJob = completedBuildJobs.find((buildJob) => buildJob.srl === selectedBuildSrl);
    const selectedApplicationName = selectedBuildJob
        ? (applicationNames.get(selectedBuildJob.applicationSrl) ?? '')
        : '';
    const isPreparingCredentials = isLoggingIn || isFetchingRoleId || isFetchingSecretId;
    const isLoading = isLoadingApplications || isLoadingBuildJobs || isLoadingDeployJobs;

    const handleCreateDeployJob = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedBuildJob) {
            toast.error('배포할 완료 빌드 작업을 선택해 주세요.');
            return;
        }
        if (!credentials.username.trim() || !credentials.password) {
            toast.error('Vault 사용자 이름과 비밀번호를 입력해 주세요.');
            return;
        }
        if (!selectedApplicationName) {
            toast.error('선택한 빌드의 애플리케이션 정보를 찾지 못했습니다.');
            return;
        }

        const approleName = `${selectedApplicationName}-app`;
        try {
            const token = await loginToVault({ body: credentials });
            if (!token) throw new Error('Vault 로그인 토큰을 받지 못했습니다.');

            const headers = getTokenHeader(token);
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

            const deployJobSave: DeployJobSave = {
                buildJobSrl: selectedBuildJob.srl,
                applicationSrl: selectedBuildJob.applicationSrl,
                roleId,
                secretId,
            };
            await createDeployJob({ body: deployJobSave });
            toast.success('배포 작업을 생성했습니다.');
            setCredentials({ username: '', password: '' });
            const deployJobList = await fetchDeployJobs({});
            setDeployJobs(deployJobList);
        } catch (error) {
            toast.error('배포 작업을 생성하지 못했습니다.', { error: getErrorMessage(error) });
        }
    };

    const handleFailDeployJob = async (event: FormEvent<HTMLFormElement>, deployJobSrl: number) => {
        event.preventDefault();
        const trimmedReason = failReason.trim();
        if (!trimmedReason) {
            toast.error('실패 사유를 입력해 주세요.');
            return;
        }

        try {
            await failDeployJob({ path: { srl: deployJobSrl }, body: { reason: trimmedReason } });
            toast.success('배포 작업을 실패 처리했습니다.');
            setFailingDeployJobSrl(null);
            setFailReason('');
            const deployJobList = await fetchDeployJobs({});
            setDeployJobs(deployJobList);
        } catch (error) {
            toast.error('배포 작업을 실패 처리하지 못했습니다.', { error: getErrorMessage(error) });
        }
    };

    return (
        <div className="min-h-full overflow-y-auto bg-[#f7f9f5] text-[#354132]">
            <header className="border-b border-[#e7ece3] bg-white/80">
                <div className="mx-auto flex max-w-295 items-center justify-between gap-4 px-5 py-5 sm:px-8">
                    <a href="/" className="flex items-center gap-3" aria-label="Flower 홈으로">
                        <Sprout className="h-6 w-6 text-[#78916e]" />
                        <span className="text-sm font-bold tracking-tight">Flower</span>
                        <span className="text-[#b8c0b3]">/</span>
                        <span className="text-sm font-semibold text-[#6c7866]">배포</span>
                    </a>
                    <button
                        type="button"
                        onClick={() => void loadDeployPage()}
                        disabled={isLoading}
                        className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-[#798374] transition hover:bg-[#eff3eb] disabled:opacity-50"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                        새로고침
                    </button>
                </div>
            </header>

            <main className="mx-auto max-w-295 px-5 py-8 sm:px-8 sm:py-12">
                <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#90a083]">Deploy garden</p>
                        <h1 className="mt-2 text-3xl font-bold tracking-[-1.2px] text-[#354132] sm:text-4xl">
                            배포 정원
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#818a7d]">
                            완료된 빌드를 선택하고 Vault 계정으로 AppRole 인증 정보를 확인해 배포 작업을 시작하세요.
                        </p>
                    </div>
                </section>

                <section className="mt-8 rounded-[28px] bg-linear-to-br from-[#eef4e8] via-[#f5f7ef] to-[#f7f6ec] p-5 sm:p-8">
                    <div className="mb-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#91a184]">
                            Bloom a deploy
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-[#42503e]">새 배포 작업</h2>
                    </div>
                    <form
                        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
                        onSubmit={(event) => void handleCreateDeployJob(event)}
                    >
                        <div>
                            <label className="text-sm font-medium text-[#52604d]">
                                완료된 빌드 작업
                                <select
                                    className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                    value={selectedBuildSrl ?? ''}
                                    onChange={(event) =>
                                        setSelectedBuildSrl(event.target.value ? Number(event.target.value) : null)
                                    }
                                    disabled={isLoadingBuildJobs || completedBuildJobs.length === 0}
                                    required
                                >
                                    {completedBuildJobs.length === 0 && <option value="">완료된 빌드 작업 없음</option>}
                                    {completedBuildJobs.map((buildJob) => (
                                        <option key={buildJob.srl} value={buildJob.srl}>
                                            {applicationNames.get(buildJob.applicationSrl) ??
                                                `애플리케이션 ${buildJob.applicationSrl}`}{' '}
                                            · 빌드 {buildJob.srl} · {buildJob.imageTag}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {selectedBuildJob && (
                                <div className="mt-3 rounded-xl bg-white/70 px-4 py-3 text-xs leading-5 text-[#758070]">
                                    <span className="font-semibold text-[#596653]">{selectedApplicationName}</span>의{' '}
                                    <code>{selectedBuildJob.imageTag}</code> 이미지를 배포합니다.
                                    <br />
                                    AppRole: <code>{selectedApplicationName}-app</code>
                                </div>
                            )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <label className="text-sm font-medium text-[#52604d]">
                                Vault 사용자 이름
                                <input
                                    autoComplete="username"
                                    className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                    value={credentials.username}
                                    onChange={(event) =>
                                        setCredentials({ ...credentials, username: event.target.value })
                                    }
                                    required
                                />
                            </label>
                            <label className="text-sm font-medium text-[#52604d]">
                                Vault 비밀번호
                                <input
                                    autoComplete="current-password"
                                    type="password"
                                    className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                    value={credentials.password}
                                    onChange={(event) =>
                                        setCredentials({ ...credentials, password: event.target.value })
                                    }
                                    required
                                />
                            </label>
                        </div>

                        <div className="lg:col-span-2">
                            <button
                                type="submit"
                                disabled={
                                    isCreatingDeployJob ||
                                    isPreparingCredentials ||
                                    isLoadingBuildJobs ||
                                    selectedBuildJob === undefined ||
                                    !selectedApplicationName ||
                                    !credentials.username.trim() ||
                                    !credentials.password
                                }
                                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#6f8a61] px-5 text-sm font-semibold text-white transition hover:bg-[#5f7952] disabled:cursor-wait disabled:opacity-60"
                            >
                                <Plus className="h-4 w-4" />
                                {isPreparingCredentials
                                    ? 'Vault 인증 중...'
                                    : isCreatingDeployJob
                                      ? '생성 중...'
                                      : '배포 생성'}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="mt-10" aria-labelledby="deploy-job-list-title">
                    <div className="mb-5">
                        <h2 id="deploy-job-list-title" className="text-lg font-bold text-[#465342]">
                            배포 현황
                        </h2>
                        <p className="mt-1 text-xs text-[#929a8e]">{deployJobs.length}개의 배포 작업이 있습니다.</p>
                    </div>

                    {isLoadingDeployJobs && deployJobs.length === 0 ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-[#899383]"
                            role="status"
                        >
                            <LoaderCircle className="h-6 w-6 animate-spin text-[#8ca17e]" />
                            배포 현황을 확인하고 있어요...
                        </div>
                    ) : loadError && deployJobs.length === 0 ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-center"
                            role="alert"
                        >
                            <CircleAlert className="h-7 w-7 text-[#cb8d82]" />
                            <p className="text-sm font-semibold text-[#6a7464]">배포 현황을 불러오지 못했습니다.</p>
                            <p className="max-w-md break-all text-xs text-[#989f93]">{loadError}</p>
                            <button
                                type="button"
                                onClick={() => void loadDeployPage()}
                                className="mt-1 rounded-full bg-[#edf3e8] px-4 py-2 text-xs font-semibold text-[#66785e]"
                            >
                                다시 시도
                            </button>
                        </div>
                    ) : sortedDeployJobs.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center text-center">
                            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#edf3e8] text-[#8ca17e]">
                                <Sprout className="h-6 w-6" />
                            </div>
                            <h3 className="mt-4 text-sm font-bold text-[#5b6655]">아직 생성된 배포 작업이 없습니다.</h3>
                            <p className="mt-2 text-xs text-[#929a8e]">
                                완료된 빌드를 선택하고 Vault 계정으로 첫 배포를 시작하세요.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {sortedDeployJobs.map((deployJob) => (
                                <article
                                    key={deployJob.srl}
                                    className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)]"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-semibold text-[#929b8b]">
                                                Deploy · {deployJob.srl}
                                            </p>
                                            <h3 className="mt-1 truncate text-base font-bold text-[#44513f]">
                                                {applicationNames.get(deployJob.applicationSrl) ??
                                                    `애플리케이션 ${deployJob.applicationSrl}`}
                                            </h3>
                                        </div>
                                        <div className="flex shrink-0 flex-col items-end gap-1">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${JOB_STATUS_CLASS[deployJob.status]}`}
                                            >
                                                {JOB_STATUS_LABEL[deployJob.status]}
                                            </span>
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${DEPLOY_STEP_CLASS[deployJob.step]}`}
                                            >
                                                {DEPLOY_STEP_LABEL[deployJob.step]}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="mt-4 rounded-xl bg-[#f6f7f3] px-3 py-2 text-xs text-[#697463]">
                                        빌드 작업 <span className="font-semibold">{deployJob.buildJobSrl}</span>
                                    </div>
                                    {deployJob.message && (
                                        <p className="mt-3 break-all rounded-xl bg-[#f6f7f3] px-3 py-2 text-xs leading-5 text-[#879080]">
                                            {deployJob.message}
                                        </p>
                                    )}
                                    {deployJob.status === 'FAIL' && deployJob.reason && (
                                        <p
                                            className="mt-3 break-all rounded-xl bg-[#fbefec] px-3 py-2 text-xs leading-5 text-[#a56f66]"
                                            role="alert"
                                        >
                                            실패 사유: {deployJob.reason}
                                        </p>
                                    )}
                                    {(deployJob.status === 'PENDING' || deployJob.status === 'PROGRESS') &&
                                        (failingDeployJobSrl === deployJob.srl ? (
                                            <form
                                                className="mt-4 flex flex-col gap-2 border-t border-[#edf0e9] pt-4"
                                                onSubmit={(event) => void handleFailDeployJob(event, deployJob.srl)}
                                            >
                                                <label className="text-xs font-medium text-[#52604d]">
                                                    실패 사유
                                                    <input
                                                        className="mt-1.5 w-full rounded-xl border border-[#dfe7da] bg-[#fbfcf9] px-3 py-2 text-xs text-[#374234] outline-none focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                                        value={failReason}
                                                        onChange={(event) => setFailReason(event.target.value)}
                                                        disabled={isFailingDeployJob}
                                                        required
                                                    />
                                                </label>
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setFailingDeployJobSrl(null);
                                                            setFailReason('');
                                                        }}
                                                        disabled={isFailingDeployJob}
                                                        className="rounded-full px-3 py-2 text-xs font-semibold text-[#798374] transition hover:bg-[#f1f4ee] disabled:opacity-50"
                                                    >
                                                        취소
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        disabled={isFailingDeployJob || !failReason.trim()}
                                                        className="rounded-full bg-[#a56f66] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#955f57] disabled:opacity-50"
                                                    >
                                                        {isFailingDeployJob ? '처리 중...' : '실패 처리'}
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            <div className="mt-4 border-t border-[#edf0e9] pt-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setFailingDeployJobSrl(deployJob.srl);
                                                        setFailReason('');
                                                    }}
                                                    disabled={isFailingDeployJob}
                                                    className="rounded-full bg-[#fbefec] px-3 py-2 text-xs font-semibold text-[#a56f66] transition hover:bg-[#f7e3df] disabled:opacity-50"
                                                >
                                                    실패 처리
                                                </button>
                                            </div>
                                        ))}
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
