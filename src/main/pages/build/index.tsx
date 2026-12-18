import { getApplications } from '@apis/app/application.api';
import type { Application } from '@apis/app/application.model';
import { getBuildJobs, postBuildJob, postFailBuildJob } from '@apis/app/build.api';
import type { BuildJob, BuildJobSave } from '@apis/app/build.model';
import { useToast } from '@components/toast';
import useMount from '@hooks/use-mount';
import useRequest from '@hooks/use-request';
import { CircleAlert, LoaderCircle, Plus, RefreshCw, Sprout } from 'lucide-react';
import { useCallback, useMemo, useState, type FormEvent } from 'react';

const BUILD_STEP_LABEL: Record<BuildJob['step'], string> = {
    DOWNLOAD: '다운로드',
    BUILD: '빌드',
    PUSH: '푸시',
};

const BUILD_STEP_CLASS: Record<BuildJob['step'], string> = {
    DOWNLOAD: 'bg-[#e8f0f7] text-[#557791]',
    BUILD: 'bg-[#f4f0dc] text-[#927e45]',
    PUSH: 'bg-[#ece8f5] text-[#74628f]',
};

const JOB_STATUS_LABEL: Record<BuildJob['status'], string> = {
    PENDING: '대기',
    PROGRESS: '진행 중',
    SUCCESS: '성공',
    FAIL: '실패',
};

const JOB_STATUS_CLASS: Record<BuildJob['status'], string> = {
    PENDING: 'bg-[#f1f4ee] text-[#778174]',
    PROGRESS: 'bg-[#e8f0f7] text-[#557791]',
    SUCCESS: 'bg-[#e8f1e4] text-[#58704f]',
    FAIL: 'bg-[#fbefec] text-[#a56f66]',
};

function createImageTag(): string {
    const now = new Date();
    const timestamp =
        `${now.getFullYear()}` +
        `${now.getMonth() + 1}`.padStart(2, '0') +
        `${now.getDate()}`.padStart(2, '0') +
        `${now.getHours()}`.padStart(2, '0') +
        `${now.getMinutes()}`.padStart(2, '0') +
        `${now.getSeconds()}`.padStart(2, '0');
    const randomOne = Math.floor(Math.random() * 32768);
    const randomTwo = Math.floor(Math.random() * 32768);
    const randomNumber = (randomOne * 32768 + randomTwo) % 100000000;
    return `${timestamp}${String(randomNumber).padStart(8, '0')}`;
}

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

function formatDate(value: string): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || '-';
    return new Intl.DateTimeFormat('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).format(date);
}

export default function BuildPage() {
    const toast = useToast();
    const { fetch: fetchApplications, loading: isLoadingApplications } = useRequest(getApplications);
    const { fetch: fetchBuildJobs, loading: isLoadingBuildJobs } = useRequest(getBuildJobs);
    const { fetch: createBuildJob, loading: isCreatingBuildJob } = useRequest(postBuildJob);
    const { fetch: failBuildJob, loading: isFailingBuildJob } = useRequest(postFailBuildJob);
    const [applications, setApplications] = useState<Application[]>([]);
    const [buildJobs, setBuildJobs] = useState<BuildJob[]>([]);
    const [selectedApplicationSrl, setSelectedApplicationSrl] = useState<number | null>(null);
    const [imageTag, setImageTag] = useState(createImageTag);
    const [loadError, setLoadError] = useState('');
    const [failingBuildJobSrl, setFailingBuildJobSrl] = useState<number | null>(null);
    const [failReason, setFailReason] = useState('');

    const loadBuildPage = useCallback(async () => {
        setLoadError('');
        try {
            const [applicationList, buildJobList] = await Promise.all([fetchApplications({}), fetchBuildJobs({})]);
            setApplications(applicationList);
            setBuildJobs(buildJobList);
            setSelectedApplicationSrl((current) =>
                applicationList.some((application) => application.srl === current)
                    ? current
                    : (applicationList[0]?.srl ?? null),
            );
        } catch (error) {
            const message = getErrorMessage(error);
            setLoadError(message);
            toast.error('빌드 현황을 불러오지 못했습니다.', { error: message });
        }
    }, [fetchApplications, fetchBuildJobs, toast]);

    useMount(() => {
        void loadBuildPage();
    });

    const applicationNames = useMemo(
        () => new Map(applications.map((application) => [application.srl, application.name])),
        [applications],
    );
    const sortedBuildJobs = useMemo(() => [...buildJobs].sort((left, right) => right.srl - left.srl), [buildJobs]);

    const handleCreateBuildJob = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (selectedApplicationSrl === null) {
            toast.error('빌드를 생성할 애플리케이션을 선택해 주세요.');
            return;
        }
        const trimmedImageTag = imageTag.trim();
        if (!trimmedImageTag) {
            toast.error('이미지 태그를 입력해 주세요.');
            return;
        }

        const buildJobSave: BuildJobSave = {
            applicationSrl: selectedApplicationSrl,
            imageTag: trimmedImageTag,
        };
        try {
            await createBuildJob({ body: buildJobSave });
            toast.success('빌드 작업을 생성했습니다.');
            setImageTag(createImageTag());
            const buildJobList = await fetchBuildJobs({});
            setBuildJobs(buildJobList);
        } catch (error) {
            toast.error('빌드 작업을 생성하지 못했습니다.', { error: getErrorMessage(error) });
        }
    };

    const handleFailBuildJob = async (event: FormEvent<HTMLFormElement>, buildJobSrl: number) => {
        event.preventDefault();
        const trimmedReason = failReason.trim();
        if (!trimmedReason) {
            toast.error('실패 사유를 입력해 주세요.');
            return;
        }

        try {
            await failBuildJob({ path: { srl: buildJobSrl }, body: { reason: trimmedReason } });
            toast.success('빌드 작업을 실패 처리했습니다.');
            setFailingBuildJobSrl(null);
            setFailReason('');
            const buildJobList = await fetchBuildJobs({});
            setBuildJobs(buildJobList);
        } catch (error) {
            toast.error('빌드 작업을 실패 처리하지 못했습니다.', { error: getErrorMessage(error) });
        }
    };

    const isLoading = isLoadingApplications || isLoadingBuildJobs;

    return (
        <div className="min-h-full overflow-y-auto bg-[#f7f9f5] text-[#354132]">
            <header className="border-b border-[#e7ece3] bg-white/80">
                <div className="mx-auto flex max-w-295 items-center justify-between gap-4 px-5 py-5 sm:px-8">
                    <a href="/" className="flex items-center gap-3" aria-label="Flower 홈으로">
                        <Sprout className="h-6 w-6 text-[#78916e]" />
                        <span className="text-sm font-bold tracking-tight">Flower</span>
                        <span className="text-[#b8c0b3]">/</span>
                        <span className="text-sm font-semibold text-[#6c7866]">빌드</span>
                    </a>
                    <button
                        type="button"
                        onClick={() => void loadBuildPage()}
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
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#90a083]">Build garden</p>
                        <h1 className="mt-2 text-3xl font-bold tracking-[-1.2px] text-[#354132] sm:text-4xl">
                            빌드 정원
                        </h1>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#818a7d]">
                            애플리케이션을 선택해 빌드 작업을 만들고 현재 진행 상황을 확인하세요.
                        </p>
                    </div>
                </section>

                <section className="mt-8 rounded-[28px] bg-linear-to-br from-[#eef4e8] via-[#f5f7ef] to-[#f7f6ec] p-5 sm:p-8">
                    <div className="mb-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#91a184]">
                            Plant a build
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-[#42503e]">새 빌드 작업</h2>
                    </div>
                    <form
                        className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end"
                        onSubmit={(event) => void handleCreateBuildJob(event)}
                    >
                        <label className="text-sm font-medium text-[#52604d]">
                            애플리케이션
                            <select
                                className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                value={selectedApplicationSrl ?? ''}
                                onChange={(event) =>
                                    setSelectedApplicationSrl(event.target.value ? Number(event.target.value) : null)
                                }
                                disabled={isLoadingApplications || applications.length === 0}
                                required
                            >
                                {applications.length === 0 && <option value="">애플리케이션 없음</option>}
                                {applications.map((application) => (
                                    <option key={application.srl} value={application.srl}>
                                        {application.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="text-sm font-medium text-[#52604d]">
                            이미지 태그
                            <div className="mt-2 flex items-center gap-2">
                                <input
                                    className="min-w-0 flex-1 rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 font-mono text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                    value={imageTag}
                                    onChange={(event) => setImageTag(event.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setImageTag(createImageTag())}
                                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border border-[#dfe7da] bg-white px-3 text-xs font-semibold text-[#65755f] transition hover:bg-[#f1f4ee]"
                                    aria-label="이미지 태그 새로 생성"
                                >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    새로 생성
                                </button>
                            </div>
                        </label>
                        <button
                            type="submit"
                            disabled={
                                isCreatingBuildJob ||
                                isLoadingApplications ||
                                selectedApplicationSrl === null ||
                                !imageTag.trim()
                            }
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#6f8a61] px-5 text-sm font-semibold text-white transition hover:bg-[#5f7952] disabled:cursor-wait disabled:opacity-60"
                        >
                            <Plus className="h-4 w-4" />
                            {isCreatingBuildJob ? '생성 중...' : '빌드 생성'}
                        </button>
                    </form>
                </section>

                <section className="mt-10" aria-labelledby="build-job-list-title">
                    <div className="mb-5">
                        <h2 id="build-job-list-title" className="text-lg font-bold text-[#465342]">
                            빌드 현황
                        </h2>
                        <p className="mt-1 text-xs text-[#929a8e]">{buildJobs.length}개의 빌드 작업이 있습니다.</p>
                    </div>

                    {isLoadingBuildJobs && buildJobs.length === 0 ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-[#899383]"
                            role="status"
                        >
                            <LoaderCircle className="h-6 w-6 animate-spin text-[#8ca17e]" />
                            빌드 현황을 확인하고 있어요...
                        </div>
                    ) : loadError && buildJobs.length === 0 ? (
                        <div
                            className="flex min-h-52 flex-col items-center justify-center gap-3 text-center"
                            role="alert"
                        >
                            <CircleAlert className="h-7 w-7 text-[#cb8d82]" />
                            <p className="text-sm font-semibold text-[#6a7464]">빌드 현황을 불러오지 못했습니다.</p>
                            <p className="max-w-md break-all text-xs text-[#989f93]">{loadError}</p>
                            <button
                                type="button"
                                onClick={() => void loadBuildPage()}
                                className="mt-1 rounded-full bg-[#edf3e8] px-4 py-2 text-xs font-semibold text-[#66785e]"
                            >
                                다시 시도
                            </button>
                        </div>
                    ) : sortedBuildJobs.length === 0 ? (
                        <div className="flex min-h-64 flex-col items-center justify-center text-center">
                            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#edf3e8] text-[#8ca17e]">
                                <Sprout className="h-6 w-6" />
                            </div>
                            <h3 className="mt-4 text-sm font-bold text-[#5b6655]">아직 생성된 빌드 작업이 없습니다.</h3>
                            <p className="mt-2 text-xs text-[#929a8e]">
                                위에서 애플리케이션과 이미지 태그를 선택해 첫 빌드를 시작하세요.
                            </p>
                        </div>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {sortedBuildJobs.map((buildJob) => (
                                <article
                                    key={buildJob.srl}
                                    className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)]"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-semibold text-[#929b8b]">
                                                Build · {buildJob.srl}
                                            </p>
                                            <h3 className="mt-1 truncate text-base font-bold text-[#44513f]">
                                                {applicationNames.get(buildJob.applicationSrl) ??
                                                    `애플리케이션 ${buildJob.applicationSrl}`}
                                            </h3>
                                        </div>
                                        <div className="flex shrink-0 flex-col items-end gap-1">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${JOB_STATUS_CLASS[buildJob.status]}`}
                                            >
                                                {JOB_STATUS_LABEL[buildJob.status]}
                                            </span>
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${BUILD_STEP_CLASS[buildJob.step]}`}
                                            >
                                                {BUILD_STEP_LABEL[buildJob.step]}
                                            </span>
                                        </div>
                                    </div>
                                    <p className="mt-4 break-all font-mono text-xs text-[#596653]">
                                        {buildJob.imageTag}
                                    </p>
                                    {buildJob.message && (
                                        <p className="mt-3 break-all rounded-xl bg-[#f6f7f3] px-3 py-2 text-xs leading-5 text-[#879080]">
                                            {buildJob.message}
                                        </p>
                                    )}
                                    {buildJob.status === 'FAIL' && buildJob.reason && (
                                        <p
                                            className="mt-3 break-all rounded-xl bg-[#fbefec] px-3 py-2 text-xs leading-5 text-[#a56f66]"
                                            role="alert"
                                        >
                                            실패 사유: {buildJob.reason}
                                        </p>
                                    )}
                                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#edf0e9] pt-4 text-xs">
                                        <div>
                                            <p className="text-[10px] text-[#929b8b]">시작</p>
                                            <p className="mt-1 text-[#697463]">{formatDate(buildJob.startedAt)}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] text-[#929b8b]">종료</p>
                                            <p className="mt-1 text-[#697463]">{formatDate(buildJob.endedAt)}</p>
                                        </div>
                                    </div>
                                    {(buildJob.status === 'PENDING' || buildJob.status === 'PROGRESS') &&
                                        (failingBuildJobSrl === buildJob.srl ? (
                                            <form
                                                className="mt-4 flex flex-col gap-2 border-t border-[#edf0e9] pt-4"
                                                onSubmit={(event) => void handleFailBuildJob(event, buildJob.srl)}
                                            >
                                                <label className="text-xs font-medium text-[#52604d]">
                                                    실패 사유
                                                    <input
                                                        className="mt-1.5 w-full rounded-xl border border-[#dfe7da] bg-[#fbfcf9] px-3 py-2 text-xs text-[#374234] outline-none focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                                        value={failReason}
                                                        onChange={(event) => setFailReason(event.target.value)}
                                                        disabled={isFailingBuildJob}
                                                        required
                                                    />
                                                </label>
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setFailingBuildJobSrl(null);
                                                            setFailReason('');
                                                        }}
                                                        disabled={isFailingBuildJob}
                                                        className="rounded-full px-3 py-2 text-xs font-semibold text-[#798374] transition hover:bg-[#f1f4ee] disabled:opacity-50"
                                                    >
                                                        취소
                                                    </button>
                                                    <button
                                                        type="submit"
                                                        disabled={isFailingBuildJob || !failReason.trim()}
                                                        className="rounded-full bg-[#a56f66] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#955f57] disabled:opacity-50"
                                                    >
                                                        {isFailingBuildJob ? '처리 중...' : '실패 처리'}
                                                    </button>
                                                </div>
                                            </form>
                                        ) : (
                                            <div className="mt-4 border-t border-[#edf0e9] pt-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setFailingBuildJobSrl(buildJob.srl);
                                                        setFailReason('');
                                                    }}
                                                    disabled={isFailingBuildJob}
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
