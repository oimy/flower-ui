import { deleteApplication, getApplicationList, postApplication } from '@apis/vault/application.api';
import type { ApplicationCreate } from '@apis/vault/application.model';
import { getUserpassList } from '@apis/vault/userpass.api';
import { getTokenHeader } from '@apis/vault/vault.util';
import PageHeader from '@components/page-header';
import Tooltip from '@components/tooltip';
import useRequest from '@hooks/use-request';
import useVaultAuthRequired from '@hooks/use-vault-auth-required';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import { isAxiosError } from 'axios';
import { KeyRound } from 'lucide-react';
import { useCallback, useEffect, useState, type SubmitEvent } from 'react';

const SELF_USER_TOOLTIP = '본인은 새로운 애플리케이션에 무조건 등록되어 있어야 합니다';

export default function VaultApplicationPage() {
    const user = useVaultAuthRequired();
    const clearToken = useVaultTokenStore((state) => state.clearToken);
    const requireVaultAuth = useVaultTokenStore((state) => state.requireVaultAuth);
    const [applicationName, setApplicationName] = useState('');
    const [usernames, setUsernames] = useState<string[]>([]);
    const [selectedUsernames, setSelectedUsernames] = useState<string[]>([]);
    const [applications, setApplications] = useState<string[]>([]);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [deletingApplication, setDeletingApplication] = useState<string | null>(null);
    const { fetch: fetchUserpassList, loading: usersLoading } = useRequest(getUserpassList);
    const { fetch: fetchApplicationList, loading: applicationsLoading } = useRequest(getApplicationList);
    const { fetch: createApplication, loading: creating } = useRequest(postApplication);
    const { fetch: removeApplication } = useRequest(deleteApplication);

    const loadVaultPage = useCallback(async () => {
        if (!user) return;
        const headers = getTokenHeader(user.token);
        try {
            const [userpassList, applicationList] = await Promise.all([
                fetchUserpassList({ headers }),
                fetchApplicationList({ headers }),
            ]);
            const availableUsernames = userpassList.data.keys;
            setUsernames(availableUsernames);
            setSelectedUsernames((current) =>
                availableUsernames.filter((username) => username === user.name || current.includes(username)),
            );
            setApplications(applicationList);
            setError('');
        } catch (requestError) {
            if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
            setError('Vault 목록을 불러오지 못했습니다. 새로고침하거나 다시 로그인해 주세요.');
        }
    }, [clearToken, fetchApplicationList, fetchUserpassList, user]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadVaultPage();
    }, [loadVaultPage]);

    const applicationExists = applications.includes(applicationName.trim());

    const handleCreate = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user) return;
        setError('');
        setNotice('');
        const payload: ApplicationCreate = {
            usernames: selectedUsernames,
        };
        createApplication({
            path: { name: applicationName.trim() },
            headers: getTokenHeader(user.token),
            body: payload,
        })
            .then(() => {
                setNotice('애플리케이션을 생성했습니다.');
                setApplicationName('');
                setSelectedUsernames([user.name]);
                return fetchApplicationList({ headers: getTokenHeader(user.token) });
            })
            .then(setApplications)
            .catch((requestError: unknown) => {
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('애플리케이션을 생성하거나 목록을 새로고침하지 못했습니다.');
            });
    };

    const handleDelete = (application: string) => {
        if (!user || !window.confirm(`"${application}" 애플리케이션을 삭제할까요?`)) return;
        setError('');
        setNotice('');
        setDeletingApplication(application);
        removeApplication({ path: { name: application }, headers: getTokenHeader(user.token) })
            .then(() => fetchApplicationList({ headers: getTokenHeader(user.token) }))
            .then((applicationList) => {
                setApplications(applicationList);
                setNotice(`"${application}" 애플리케이션을 삭제했습니다.`);
            })
            .catch((requestError: unknown) => {
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('애플리케이션을 삭제하거나 목록을 새로고침하지 못했습니다.');
            })
            .finally(() => setDeletingApplication(null));
    };

    return (
        <div className="min-h-full bg-[#f7f9f5] text-[#354132]">
            <PageHeader
                title="시크릿"
                isRefreshing={usersLoading || applicationsLoading}
                onRefresh={() => void loadVaultPage()}
            />
            <main className="mx-auto max-w-295 px-5 py-8 sm:px-8 sm:py-12">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">시크릿 정원</h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#626c5b]">
                    Vault 애플리케이션을 만들고 접근할 수 있는 사용자를 정하세요.
                </p>

                {!user ? (
                    <section className="mt-8 flex min-h-64 flex-col items-center justify-center rounded-[28px] bg-white p-6 text-center">
                        <KeyRound className="h-8 w-8 text-[#738b6a]" aria-hidden="true" />
                        <h2 className="mt-4 text-base font-bold">Vault 로그인이 필요합니다</h2>
                        <p className="mt-2 text-sm text-[#626c5b]">로그인하면 애플리케이션 목록을 볼 수 있습니다.</p>
                        <button
                            type="button"
                            onClick={requireVaultAuth}
                            className="mt-5 rounded-full bg-[#5f7952] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4f6744]"
                        >
                            Vault 로그인
                        </button>
                    </section>
                ) : (
                    <>
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-[#626c5b]">
                            <span>
                                Vault 로그인됨: <strong>{user.name}</strong>
                            </span>
                            <button
                                className="rounded-full px-3 py-2 text-xs font-semibold text-[#52604d] transition hover:bg-[#eff3eb]"
                                type="button"
                                onClick={clearToken}
                            >
                                Vault 로그아웃
                            </button>
                        </div>
                        {error && (
                            <p className="mt-3 rounded-xl bg-[#fbefec] px-4 py-3 text-sm text-[#8f4b42]" role="alert">
                                {error}
                            </p>
                        )}
                        {notice && (
                            <p className="mt-3 rounded-xl bg-[#e8f1e4] px-4 py-3 text-sm text-[#4b6342]" role="status">
                                {notice}
                            </p>
                        )}

                        <div className="mt-4 grid items-start gap-4 md:grid-cols-2">
                            <form
                                className="flex flex-col gap-5 rounded-[28px] bg-linear-to-br from-[#eef4e8] via-[#f5f7ef] to-[#f7f6ec] p-5 sm:p-8"
                                onSubmit={handleCreate}
                            >
                                <h2 className="text-xl font-bold">새 애플리케이션</h2>
                                <label className="text-sm font-medium text-[#52604d]">
                                    애플리케이션 이름
                                    <input
                                        className="mt-2 w-full rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                                        value={applicationName}
                                        onChange={(event) => {
                                            setApplicationName(event.target.value);
                                            setNotice('');
                                        }}
                                        aria-invalid={applicationExists}
                                        required
                                    />
                                </label>
                                {applicationExists && (
                                    <p className="text-sm text-[#8f4b42]" role="alert">
                                        같은 이름의 애플리케이션이 이미 있습니다.
                                    </p>
                                )}
                                <fieldset>
                                    <legend className="text-sm font-medium text-[#52604d]">접근할 사용자</legend>
                                    {usersLoading && usernames.length === 0 ? (
                                        <p className="mt-2 text-sm text-[#626c5b]" role="status">
                                            사용자 목록을 불러오는 중...
                                        </p>
                                    ) : usernames.length ? (
                                        <div className="mt-2 flex max-h-52 flex-col items-start gap-3 overflow-auto rounded-xl bg-white/80 p-4">
                                            {usernames.map((username) => {
                                                const isCurrentUser = username === user.name;
                                                const userOption = (
                                                    <label key={username} className="flex items-center gap-2 text-sm">
                                                        <input
                                                            type="checkbox"
                                                            className="h-4 w-4 accent-[#5f7952]"
                                                            checked={selectedUsernames.includes(username)}
                                                            onChange={(event) => {
                                                                const isChecked = event.target.checked;
                                                                setSelectedUsernames((current) =>
                                                                    isChecked
                                                                        ? [...current, username]
                                                                        : current.filter(
                                                                              (selected) => selected !== username,
                                                                          ),
                                                                );
                                                            }}
                                                            disabled={isCurrentUser}
                                                        />
                                                        {username}
                                                        {isCurrentUser && (
                                                            <span className="text-xs text-[#626c5b]">(필수)</span>
                                                        )}
                                                    </label>
                                                );

                                                return isCurrentUser ? (
                                                    <Tooltip key={username} content={SELF_USER_TOOLTIP}>
                                                        {userOption}
                                                    </Tooltip>
                                                ) : (
                                                    userOption
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="mt-2 text-sm text-[#626c5b]">선택할 수 있는 사용자가 없습니다.</p>
                                    )}
                                </fieldset>
                                <button
                                    className="min-h-11 rounded-full bg-[#5f7952] px-5 text-sm font-semibold text-white transition hover:bg-[#4f6744] disabled:opacity-50"
                                    type="submit"
                                    disabled={
                                        creating ||
                                        usersLoading ||
                                        applicationExists ||
                                        selectedUsernames.length === 0 ||
                                        !applicationName.trim()
                                    }
                                >
                                    {creating ? '생성 중...' : '애플리케이션 만들기'}
                                </button>
                            </form>

                            <section
                                className="rounded-[28px] bg-white p-5 shadow-[0_8px_30px_rgba(58,74,52,0.045)] sm:p-8"
                                aria-labelledby="vault-application-list-title"
                            >
                                <h2 id="vault-application-list-title" className="text-xl font-bold">
                                    애플리케이션 {applications.length}개
                                </h2>
                                {applicationsLoading && applications.length === 0 ? (
                                    <p className="mt-5 text-sm text-[#626c5b]" role="status">
                                        목록을 불러오는 중...
                                    </p>
                                ) : applications.length ? (
                                    <ul className="mt-5 flex flex-col gap-2">
                                        {applications.map((application) => (
                                            <li
                                                className="flex items-center justify-between gap-3 rounded-2xl bg-[#f3f5f0] px-4 py-3 text-sm"
                                                key={application}
                                            >
                                                <span className="min-w-0 break-all">{application}</span>
                                                <button
                                                    className="shrink-0 rounded-full px-3 py-2 text-xs font-semibold text-[#8f4b42] transition hover:bg-[#fbefec] disabled:opacity-50"
                                                    type="button"
                                                    onClick={() => handleDelete(application)}
                                                    disabled={deletingApplication !== null}
                                                    aria-label={`${application} 삭제`}
                                                >
                                                    {deletingApplication === application ? '삭제 중...' : '삭제'}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="py-10 text-center text-sm text-[#626c5b]">
                                        등록된 애플리케이션이 없습니다.
                                    </p>
                                )}
                            </section>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
