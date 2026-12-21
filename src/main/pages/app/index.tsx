import { deleteApplication, getApplication, getApplications, postApplication } from '@apis/app/application.api';
import type { Application, ApplicationCreate, ApplicationFetch } from '@apis/app/application.model';
import {
    deleteApplication as deleteVaultApplication,
    postApplication as postVaultApplication,
} from '@apis/vault/application.api';
import type { ApplicationCreate as VaultApplicationCreate } from '@apis/vault/application.model';
import { getUserpassList } from '@apis/vault/userpass.api';
import { getTokenHeader } from '@apis/vault/vault.util';
import { useToast } from '@components/toast';
import Tooltip from '@components/tooltip';
import useMount from '@hooks/use-mount';
import useRequest from '@hooks/use-request';
import useVaultAuth from '@hooks/use-vault-auth';
import { isAxiosError } from 'axios';
import { ArrowDownToLine, CircleAlert, LoaderCircle, Plus, RefreshCw, Sprout, Trash2 } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import ApplicationDetailPartial from './partials/application-detail.partial';
import ApplicationFormPartial from './partials/application-form.partial';

function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

interface VaultUserSelection {
    username: string;
    token: string;
    usernames: string[];
    selectedUsernames: string[];
    error: string;
}

export default function AppPage() {
    const toast = useToast();
    const shouldReduceMotion = useReducedMotion();
    const { user: vaultUser, requireAuth: requireVaultAuth, clearAuth: clearVaultToken } = useVaultAuth();
    const { fetch: fetchApplications, loading: isLoadingApplications } = useRequest(getApplications);
    const { fetch: fetchApplication, loading: isLoadingApplication } = useRequest(getApplication);
    const { fetch: fetchPostApplication, loading: isCreatingApplication } = useRequest(postApplication);
    const { fetch: fetchPostVaultApplication, loading: isCreatingVaultApplication } = useRequest(postVaultApplication);
    const { fetch: fetchDeleteApplication } = useRequest(deleteApplication);
    const { fetch: fetchDeleteVaultApplication } = useRequest(deleteVaultApplication);
    const { fetch: fetchVaultUsers, loading: isLoadingVaultUsers } = useRequest(getUserpassList);
    const [applications, setApplications] = useState<Application[]>([]);
    const [vaultUserSelection, setVaultUserSelection] = useState<VaultUserSelection | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
    const [activeApplicationSrl, setActiveApplicationSrl] = useState<number | null>(null);
    const [selectedApplication, setSelectedApplication] = useState<ApplicationFetch | null>(null);
    const [deletingApplicationSrl, setDeletingApplicationSrl] = useState<number | null>(null);
    const applicationRequestId = useRef(0);
    const currentVaultUserSelection =
        vaultUserSelection?.username === vaultUser?.name && vaultUserSelection?.token === vaultUser?.token
            ? vaultUserSelection
            : null;
    const vaultUsernames = currentVaultUserSelection?.usernames ?? [];
    const selectedVaultUsernames = currentVaultUserSelection?.selectedUsernames ?? [];
    const vaultUsersError = currentVaultUserSelection?.error ?? '';
    const isLoadingVaultUserSelection = Boolean(vaultUser && !currentVaultUserSelection) || isLoadingVaultUsers;

    const loadVaultUsers = useCallback(() => {
        if (!vaultUser) return;

        let isCurrent = true;
        fetchVaultUsers({ headers: getTokenHeader(vaultUser.token) })
            .then(({ data }) => {
                if (!isCurrent) return;
                setVaultUserSelection({
                    username: vaultUser.name,
                    token: vaultUser.token,
                    usernames: data.keys,
                    selectedUsernames: data.keys.filter((username) => username === vaultUser.name),
                    error: data.keys.includes(vaultUser.name)
                        ? ''
                        : '현재 로그인한 사용자를 Vault 사용자 목록에서 찾을 수 없습니다.',
                });
            })
            .catch((error: unknown) => {
                if (!isCurrent) return;
                if (isAxiosError(error) && error.response?.status === 401) clearVaultToken();
                setVaultUserSelection({
                    username: vaultUser.name,
                    token: vaultUser.token,
                    usernames: [],
                    selectedUsernames: [],
                    error: 'Vault 사용자 목록을 불러오지 못했습니다. 다시 로그인해 주세요.',
                });
                toast.error('Vault 사용자 목록을 불러오지 못했습니다.', { error: getErrorMessage(error) });
            });

        return () => {
            isCurrent = false;
        };
    }, [clearVaultToken, fetchVaultUsers, toast, vaultUser]);

    const loadApplications = useCallback(async () => {
        setLoadError(null);
        try {
            const result = await fetchApplications({});
            setApplications(result);
        } catch (error) {
            const message = getErrorMessage(error);
            setLoadError(message);
            toast.error('애플리케이션 목록을 불러오지 못했습니다.', { error: message });
        }
    }, [fetchApplications, toast]);

    useMount(() => {
        void loadApplications();
    });

    useEffect(() => {
        if (!vaultUser) return;
        return loadVaultUsers();
    }, [loadVaultUsers, vaultUser]);

    const createApplication = async (application: ApplicationCreate) => {
        const authenticatedVaultUser = requireVaultAuth();
        if (!authenticatedVaultUser) {
            return;
        }
        if (!selectedVaultUsernames.includes(authenticatedVaultUser.name)) {
            toast.error('Vault에 등록할 사용자를 선택해 주세요. 현재 로그인한 사용자는 필수입니다.');
            return;
        }

        try {
            await fetchPostApplication({ body: application });
            const vaultApplication: VaultApplicationCreate = { usernames: selectedVaultUsernames };
            try {
                await fetchPostVaultApplication({
                    path: { name: application.name },
                    headers: getTokenHeader(authenticatedVaultUser.token),
                    body: vaultApplication,
                });
            } catch (error) {
                if (isAxiosError(error) && error.response?.status === 401) clearVaultToken();
                toast.error('애플리케이션은 생성했지만 Vault 정보를 만들지 못했습니다.', {
                    applicationName: application.name,
                    error: getErrorMessage(error),
                });
                setIsCreateFormOpen(false);
                await loadApplications();
                return;
            }

            toast.success('애플리케이션을 정원에 추가했습니다.');
            setIsCreateFormOpen(false);
            await loadApplications();
        } catch (error) {
            toast.error('애플리케이션을 만들지 못했습니다.', { error: getErrorMessage(error) });
        }
    };

    const showApplication = async (application: Application) => {
        const requestId = ++applicationRequestId.current;
        setIsCreateFormOpen(false);
        setSelectedApplication(null);
        setActiveApplicationSrl(application.srl);
        try {
            const detail = await fetchApplication({ path: { srl: application.srl } });
            if (applicationRequestId.current === requestId) setSelectedApplication(detail);
        } catch (error) {
            if (applicationRequestId.current === requestId) {
                setActiveApplicationSrl(null);
                toast.error('애플리케이션 정보를 불러오지 못했습니다.', {
                    applicationSrl: application.srl,
                    error: getErrorMessage(error),
                });
            }
        }
    };

    const refreshSelectedApplication = async () => {
        if (activeApplicationSrl === null) return;
        const requestId = ++applicationRequestId.current;
        const detail = await fetchApplication({ path: { srl: activeApplicationSrl } });
        if (applicationRequestId.current === requestId) setSelectedApplication(detail);
    };

    const returnToApplicationList = () => {
        applicationRequestId.current += 1;
        setActiveApplicationSrl(null);
        setSelectedApplication(null);
    };

    const removeApplication = async (application: Application) => {
        if (!vaultUser) {
            toast.error('Vault 정보를 삭제하려면 먼저 Vault에 로그인해 주세요.');
            setIsCreateFormOpen(true);
            return;
        }

        const confirmed = window.confirm(
            `${application.name} 애플리케이션과 Vault 정보를 삭제할까요? 이 작업은 되돌릴 수 없습니다.`,
        );
        if (!confirmed) return;

        setDeletingApplicationSrl(application.srl);
        try {
            try {
                await fetchDeleteVaultApplication({
                    path: { name: application.name },
                    headers: getTokenHeader(vaultUser.token),
                });
            } catch (error) {
                if (!(isAxiosError(error) && error.response?.status === 404)) {
                    if (isAxiosError(error) && error.response?.status === 401) clearVaultToken();
                    toast.error('Vault 정보를 삭제하지 못해 애플리케이션은 그대로 유지했습니다.', {
                        applicationName: application.name,
                        error: getErrorMessage(error),
                    });
                    return;
                }
            }

            try {
                await fetchDeleteApplication({ path: { srl: application.srl } });
            } catch (error) {
                toast.error('Vault 정보는 삭제했지만 애플리케이션을 삭제하지 못했습니다. 다시 시도해 주세요.', {
                    applicationSrl: application.srl,
                    error: getErrorMessage(error),
                });
                await loadApplications();
                return;
            }

            toast.success(`${application.name} 애플리케이션을 삭제했습니다.`);
            setSelectedApplication((selected) => (selected?.srl === application.srl ? null : selected));
            await loadApplications();
        } finally {
            setDeletingApplicationSrl(null);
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
                        <span className="text-sm font-semibold text-[#6c7866]">애플리케이션</span>
                    </a>
                    <button
                        type="button"
                        onClick={() =>
                            void (activeApplicationSrl === null ? loadApplications() : refreshSelectedApplication())
                        }
                        disabled={isLoadingApplications || isLoadingApplication}
                        className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-[#798374] transition hover:bg-[#eff3eb] disabled:opacity-50"
                        aria-label={activeApplicationSrl === null ? '목록 새로고침' : '상세 정보 새로고침'}
                    >
                        <RefreshCw
                            className={`h-3.5 w-3.5 ${
                                isLoadingApplications || isLoadingApplication ? 'animate-spin' : ''
                            }`}
                        />
                        새로고침
                    </button>
                </div>
            </header>

            <main className="mx-auto max-w-295 px-5 py-8 sm:px-8 sm:py-12">
                <LazyMotion features={domAnimation}>
                    <AnimatePresence mode="wait" initial={false}>
                        {activeApplicationSrl !== null ? (
                            <m.div
                                key="application-detail"
                                initial={{ opacity: 0, x: shouldReduceMotion ? 0 : 36 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: shouldReduceMotion ? 0 : 36 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {selectedApplication ? (
                                    <ApplicationDetailPartial
                                        application={selectedApplication}
                                        onBack={returnToApplicationList}
                                        onRefresh={refreshSelectedApplication}
                                    />
                                ) : (
                                    <div className="flex min-h-72 flex-col items-center justify-center gap-3 text-sm text-[#899383]">
                                        <div className="flex items-center gap-3" role="status">
                                            <LoaderCircle className="h-6 w-6 animate-spin text-[#8ca17e]" />
                                            상세 정보를 가져오는 중…
                                        </div>
                                        <button
                                            type="button"
                                            onClick={returnToApplicationList}
                                            className="rounded-full px-4 py-2 text-xs font-semibold text-[#788174] transition hover:bg-[#eff3eb]"
                                        >
                                            목록으로 돌아가기
                                        </button>
                                    </div>
                                )}
                            </m.div>
                        ) : (
                            <m.div
                                key="application-list"
                                initial={{ opacity: 0, x: shouldReduceMotion ? 0 : -36 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: shouldReduceMotion ? 0 : -48 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                            >
                                <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#90a083]">
                                            Your living applications
                                        </p>
                                        <h1 className="mt-2 text-3xl font-bold tracking-[-1.2px] text-[#354132] sm:text-4xl">
                                            애플리케이션 정원
                                        </h1>
                                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#818a7d]">
                                            서비스를 심고, 빌드와 배포의 성장을 관리하세요.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsCreateFormOpen((isOpen) => !isOpen)}
                                        className="inline-flex cursor-pointer h-11 items-center justify-center gap-2 rounded-full bg-[#6f8a61] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(111,138,97,0.18)] transition hover:-translate-y-0.5 hover:bg-[#5f7952]"
                                    >
                                        {isCreateFormOpen ? (
                                            <ArrowDownToLine className="h-4 w-4 rotate-180" />
                                        ) : (
                                            <Plus className="h-4 w-4" />
                                        )}
                                        {isCreateFormOpen ? '만들기 닫기' : '애플리케이션 만들기'}
                                    </button>
                                </section>

                                {isCreateFormOpen ? (
                                    <section className="mt-8 rounded-[28px] bg-linear-to-br from-[#eef4e8] via-[#f5f7ef] to-[#f7f6ec] p-5 sm:p-8">
                                        <div className="mb-6">
                                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#91a184]">
                                                Plant a service
                                            </p>
                                            <h2 className="mt-1 text-xl font-bold text-[#42503e]">
                                                새 애플리케이션 심기
                                            </h2>
                                            <p className="mt-2 text-xs leading-5 text-[#84907d]">
                                                이미지에 사용할 프로젝트와 컨테이너 실행 정보를 입력해주세요.
                                            </p>
                                        </div>
                                        {vaultUser ? (
                                            <>
                                                <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dfe7da] bg-white/70 px-4 py-3 text-xs text-[#687563]">
                                                    <span>Vault 로그인됨: {vaultUser.name}</span>
                                                    <button
                                                        type="button"
                                                        onClick={clearVaultToken}
                                                        className="font-semibold text-[#788174] underline underline-offset-2"
                                                    >
                                                        로그아웃
                                                    </button>
                                                </div>
                                                <fieldset className="mb-6 rounded-xl border border-[#dfe7da] bg-white/70 p-4">
                                                    <legend className="px-1 text-xs font-semibold text-[#52604d]">
                                                        Vault에 추가할 사용자
                                                    </legend>
                                                    {isLoadingVaultUserSelection ? (
                                                        <p className="m-0 text-xs text-[#84907d]" role="status">
                                                            Vault 사용자 목록을 불러오는 중...
                                                        </p>
                                                    ) : vaultUsernames.length ? (
                                                        <div className="flex flex-wrap gap-x-5 gap-y-3">
                                                            {vaultUsernames.map((username) => {
                                                                const isCurrentUser = username === vaultUser.name;
                                                                const userOption = (
                                                                    <label
                                                                        className="flex items-center gap-2 text-sm text-[#52604d]"
                                                                        key={username}
                                                                    >
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={selectedVaultUsernames.includes(
                                                                                username,
                                                                            )}
                                                                            disabled={isCurrentUser}
                                                                            onChange={(event) => {
                                                                                const isChecked = event.target.checked;
                                                                                setVaultUserSelection((current) => {
                                                                                    if (
                                                                                        !current ||
                                                                                        current.username !==
                                                                                            vaultUser.name ||
                                                                                        current.token !==
                                                                                            vaultUser.token
                                                                                    ) {
                                                                                        return current;
                                                                                    }

                                                                                    return {
                                                                                        ...current,
                                                                                        selectedUsernames: isChecked
                                                                                            ? [
                                                                                                  ...current.selectedUsernames,
                                                                                                  username,
                                                                                              ]
                                                                                            : current.selectedUsernames.filter(
                                                                                                  (selected) =>
                                                                                                      selected !==
                                                                                                      username,
                                                                                              ),
                                                                                    };
                                                                                });
                                                                            }}
                                                                        />
                                                                        {username}
                                                                        {isCurrentUser && (
                                                                            <span className="text-xs text-[#84907d]">
                                                                                (필수)
                                                                            </span>
                                                                        )}
                                                                    </label>
                                                                );

                                                                return isCurrentUser ? (
                                                                    <Tooltip
                                                                        key={username}
                                                                        content="현재 로그인한 사용자는 항상 포함되어야 합니다."
                                                                    >
                                                                        {userOption}
                                                                    </Tooltip>
                                                                ) : (
                                                                    userOption
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <p className="m-0 text-xs text-[#b94d48]" role="alert">
                                                            {vaultUsersError ||
                                                                '선택할 수 있는 Vault 사용자가 없습니다.'}
                                                        </p>
                                                    )}
                                                    {vaultUsersError && vaultUsernames.length > 0 && (
                                                        <p className="mb-0 mt-3 text-xs text-[#b94d48]" role="alert">
                                                            {vaultUsersError}
                                                        </p>
                                                    )}
                                                </fieldset>
                                            </>
                                        ) : (
                                            <div className="mb-6">
                                                <p className="mb-3 text-xs text-[#788174]">
                                                    애플리케이션을 만들려면 Vault 로그인이 필요합니다.
                                                </p>
                                                <p className="text-sm text-[#7a8798]">
                                                    애플리케이션 만들기 제출 시 로그인 창이 열립니다.
                                                </p>
                                            </div>
                                        )}
                                        <ApplicationFormPartial
                                            isSubmitting={
                                                isCreatingApplication ||
                                                isCreatingVaultApplication ||
                                                isLoadingVaultUserSelection
                                            }
                                            onCancel={() => setIsCreateFormOpen(false)}
                                            onSubmit={createApplication}
                                        />
                                    </section>
                                ) : (
                                    <section className="mt-10" aria-labelledby="application-list-title">
                                        <div className="mb-5 flex items-center justify-between gap-4">
                                            <div>
                                                <h2
                                                    id="application-list-title"
                                                    className="text-lg font-bold text-[#465342]"
                                                >
                                                    심어진 애플리케이션
                                                </h2>
                                                <p className="mt-1 text-xs text-[#929a8e]">
                                                    {applications.length}개의 서비스가 정원에서 자라고 있어요.
                                                </p>
                                            </div>
                                        </div>

                                        {isLoadingApplications && applications.length === 0 ? (
                                            <div
                                                className="flex min-h-52 flex-col items-center justify-center gap-3 text-sm text-[#899383]"
                                                role="status"
                                            >
                                                <LoaderCircle className="h-6 w-6 animate-spin text-[#8ca17e]" />
                                                정원의 애플리케이션을 확인하고 있어요…
                                            </div>
                                        ) : loadError && applications.length === 0 ? (
                                            <div
                                                className="flex min-h-52 flex-col items-center justify-center gap-3 text-center"
                                                role="alert"
                                            >
                                                <CircleAlert className="h-7 w-7 text-[#cb8d82]" />
                                                <p className="text-sm font-semibold text-[#6a7464]">
                                                    목록을 불러오지 못했어요.
                                                </p>
                                                <p className="max-w-md break-all text-xs text-[#989f93]">{loadError}</p>
                                                <button
                                                    type="button"
                                                    onClick={() => void loadApplications()}
                                                    className="mt-1 rounded-full bg-[#edf3e8] px-4 py-2 text-xs font-semibold text-[#66785e]"
                                                >
                                                    다시 시도
                                                </button>
                                            </div>
                                        ) : applications.length === 0 ? (
                                            <div className="flex min-h-64 flex-col items-center justify-center text-center">
                                                <div className="grid h-14 w-14 place-items-center rounded-full bg-[#edf3e8] text-[#8ca17e]">
                                                    <Sprout className="h-6 w-6" />
                                                </div>
                                                <h3 className="mt-4 text-sm font-bold text-[#5b6655]">
                                                    아직 심어진 애플리케이션이 없어요
                                                </h3>
                                                <p className="mt-2 text-xs text-[#929a8e]">
                                                    첫 애플리케이션을 만들고 서비스의 성장을 시작해보세요.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsCreateFormOpen(true)}
                                                    className="mt-4 text-xs font-bold text-[#718a61] hover:underline"
                                                >
                                                    첫 애플리케이션 만들기
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                                {applications.map((application) => (
                                                    <article
                                                        key={application.srl}
                                                        onClick={() => void showApplication(application)}
                                                        className="group cursor-pointer relative overflow-hidden rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_44px_rgba(58,74,52,0.10)]"
                                                    >
                                                        <div className="relative">
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div
                                                                    className="min-w-0 text-left"
                                                                    aria-label={`${application.name} 상세 정보 보기`}
                                                                >
                                                                    <span className="flex items-center gap-2">
                                                                        <span className="h-2 w-2 rounded-full bg-[#8eaa7e]" />
                                                                        <span className="truncate text-base font-bold text-[#44513f]">
                                                                            {application.name}
                                                                        </span>
                                                                    </span>
                                                                    <span className="mt-2 block truncate text-xs text-[#92998d]">
                                                                        {application.project
                                                                            ? `${application.project.owner}/${application.project.name}`
                                                                            : '프로젝트 정보 없음'}
                                                                    </span>
                                                                </div>
                                                                <button
                                                                    type="button"
                                                                    onClick={(event) => {
                                                                        event.stopPropagation();
                                                                        void removeApplication(application);
                                                                    }}
                                                                    disabled={deletingApplicationSrl !== null}
                                                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#a2a99d] transition hover:bg-[#fbefec] hover:text-[#bd7770] disabled:opacity-50"
                                                                    aria-label={`${application.name} 삭제`}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                            <div className="mt-5 grid w-full grid-cols-3 gap-2 border-t border-[#edf0e9] pt-4 text-left">
                                                                <span>
                                                                    <span className="block text-[10px] text-[#9ba294]">
                                                                        네임스페이스
                                                                    </span>
                                                                    <span className="mt-1 block truncate text-xs font-semibold text-[#697463]">
                                                                        {application.namespace}
                                                                    </span>
                                                                </span>
                                                                <span>
                                                                    <span className="block text-[10px] text-[#9ba294]">
                                                                        버전
                                                                    </span>
                                                                    <span className="mt-1 block truncate text-xs font-semibold text-[#697463]">
                                                                        {application.version}
                                                                    </span>
                                                                </span>
                                                                <span>
                                                                    <span className="block text-[10px] text-[#9ba294]">
                                                                        복제본
                                                                    </span>
                                                                    <span className="mt-1 block truncate text-xs font-semibold text-[#697463]">
                                                                        {application.deployment?.replicas ?? '-'}
                                                                    </span>
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </article>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                )}
                            </m.div>
                        )}
                    </AnimatePresence>
                </LazyMotion>
            </main>
        </div>
    );
}
