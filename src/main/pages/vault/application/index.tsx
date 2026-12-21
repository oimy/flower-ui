import { deleteApplication, getApplicationList, postApplication } from '@apis/vault/application.api';
import type { ApplicationCreate } from '@apis/vault/application.model';
import { getUserpassList } from '@apis/vault/userpass.api';
import { getTokenHeader } from '@apis/vault/vault.util';
import Tooltip from '@components/tooltip';
import useRequest from '@hooks/use-request';
import useVaultAuthRequired from '@hooks/use-vault-auth-required';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import { isAxiosError } from 'axios';
import { useEffect, useMemo, useState } from 'react';

const SELF_USER_TOOLTIP = '본인은 새로운 어플리케이션에 무조건 등록되어 있어야 합니다';

const pageClass =
    'flex h-full w-full flex-col gap-6 overflow-auto p-[30px_34px] text-[#202b3c] max-[760px]:gap-[18px] max-[760px]:p-[20px_14px]';
const fieldClass =
    'w-full rounded-lg border border-[#e2e8ef] bg-[#fbfcfe] px-3 py-2.5 text-sm text-[#29374a] outline-none focus:border-[#9dbcf0]';

export default function VaultApplicationPage() {
    const user = useVaultAuthRequired();
    const clearToken = useVaultTokenStore((state) => state.clearToken);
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

    useEffect(() => {
        if (!user) return;
        let isCurrent = true;
        Promise.all([
            fetchUserpassList({ headers: getTokenHeader(user.token) }),
            fetchApplicationList({ headers: getTokenHeader(user.token) }),
        ])
            .then(([userpassList, applicationList]) => {
                if (!isCurrent) return;
                const availableUsernames = userpassList.data.keys;
                setUsernames(availableUsernames);
                setSelectedUsernames(availableUsernames.filter((username) => user.name === username));
                setApplications(applicationList);
                setError('');
            })
            .catch((requestError: unknown) => {
                if (!isCurrent) return;
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('Vault 목록을 불러오지 못했습니다. 토큰이 만료되었다면 다시 로그인해 주세요.');
            });
        return () => {
            isCurrent = false;
        };
    }, [clearToken, fetchApplicationList, fetchUserpassList, user]);

    const applicationExists = useMemo(
        () => applications.includes(applicationName.trim()),
        [applicationName, applications],
    );

    const handleCreate = (event: React.SubmitEvent<HTMLFormElement>) => {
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
                setNotice('어플리케이션을 생성했습니다.');
                setApplicationName('');
                setSelectedUsernames([]);
                return fetchApplicationList({ headers: getTokenHeader(user.token) });
            })
            .then(setApplications)
            .catch((requestError: unknown) => {
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('어플리케이션을 생성하거나 목록을 새로고침하지 못했습니다.');
            });
    };

    const handleDelete = (application: string) => {
        if (!user || !window.confirm(`"${application}" 어플리케이션을 삭제할까요?`)) return;
        setError('');
        setNotice('');
        setDeletingApplication(application);
        removeApplication({ path: { name: application }, headers: getTokenHeader(user.token) })
            .then(() => fetchApplicationList({ headers: getTokenHeader(user.token) }))
            .then((applicationList) => {
                setApplications(applicationList);
                setNotice(`"${application}" 어플리케이션을 삭제했습니다.`);
            })
            .catch((requestError: unknown) => {
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('어플리케이션을 삭제하거나 목록을 새로고침하지 못했습니다.');
            })
            .finally(() => setDeletingApplication(null));
    };

    if (!user) {
        return (
            <div className={pageClass}>
                <p className="text-sm text-[#7a8798]">Vault 로그인을 확인하고 있습니다...</p>
            </div>
        );
    }

    return (
        <section className={pageClass}>
            <header>
                <p className="mb-1 text-[11px] font-bold tracking-[1.5px] text-[#7a8aa0]">VAULT</p>
                <h1 className="m-0 text-[25px] font-bold tracking-[-0.8px] text-[#182538]">어플리케이션 관리</h1>
                <p className="mt-2 text-[13px] text-[#7a8798]">
                    Vault 어플리케이션을 생성하고 등록된 목록을 확인합니다.
                </p>
            </header>

            <div className="grid items-start gap-4 min-[900px]:grid-cols-2">
                <div>
                    <form
                        className={
                            'flex flex-col gap-4 rounded-2xl border border-[#e8edf3] bg-white p-5 shadow-[0_4px_16px_rgb(22_46_78/3%)]'
                        }
                        onSubmit={handleCreate}
                    >
                        <h2 className="m-0 text-base font-bold text-[#26364d]">새 어플리케이션</h2>
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#5d6c80]">
                            어플리케이션 이름
                            <input
                                className={fieldClass}
                                value={applicationName}
                                onChange={(event) => {
                                    setApplicationName(event.target.value);
                                    setNotice('');
                                }}
                                required
                            />
                        </label>
                        {applicationExists ? (
                            <>
                                <p
                                    className="m-0 rounded-lg border border-[#f1dfb8] bg-[#ffebf7] px-3 py-2.5 text-xs leading-relaxed text-[#8c283e]"
                                    role="status"
                                >
                                    해당 어플리케이션은 이미 존재합니다.
                                </p>
                            </>
                        ) : (
                            <button
                                className="min-h-10 rounded-lg bg-[#326fd2] px-4 text-sm font-semibold text-white disabled:opacity-50"
                                type="submit"
                                disabled={
                                    creating ||
                                    usersLoading ||
                                    selectedUsernames.length === 0 ||
                                    !applicationName.trim()
                                }
                            >
                                {creating ? '생성 중...' : '생성'}
                            </button>
                        )}
                    </form>
                    <div
                        className={
                            'grid grid-cols-2 gap-4 rounded-2xl border border-[#e8edf3] bg-white p-5 shadow-[0_4px_16px_rgb(22_46_78/3%)]'
                        }
                    >
                        <section>
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="m-0 text-base font-bold text-[#26364d]">어플리케이션 목록</h2>
                                <span className="rounded-full bg-[#f0f4fa] px-2.5 py-1 text-xs font-bold text-[#63748b]">
                                    {applications.length}
                                </span>
                            </div>
                            {applicationsLoading ? (
                                <p className="m-0 text-xs text-[#8995a4]">목록을 불러오는 중...</p>
                            ) : applications.length ? (
                                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                                    {applications.map((application) => (
                                        <li
                                            className="flex items-center justify-between gap-3 rounded-lg border border-[#edf0f4] px-3 py-2.5 text-sm text-[#39495f]"
                                            key={application}
                                        >
                                            <span className="min-w-0 break-all">{application}</span>
                                            <button
                                                className="min-h-8 shrink-0 rounded-lg border border-[#f0d7d4] bg-white px-3 text-xs font-semibold text-[#b94d48] disabled:opacity-50"
                                                type="button"
                                                onClick={() => handleDelete(application)}
                                                disabled={deletingApplication !== null}
                                            >
                                                {deletingApplication === application ? '삭제 중...' : '삭제'}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="m-0 py-5 text-center text-xs text-[#8995a4]">
                                    등록된 어플리케이션이 없습니다.
                                </p>
                            )}
                        </section>
                        <section className="m-0 flex flex-col gap-2 border-0 p-0">
                            <legend className="mb-2 text-xs font-semibold text-[#5d6c80]">사용자 선택</legend>
                            {usersLoading ? (
                                <p className="m-0 text-xs text-[#8995a4]">사용자 목록을 불러오는 중...</p>
                            ) : usernames.length ? (
                                <div className="flex max-h-52 flex-col gap-2 overflow-auto rounded-lg border border-[#edf0f4] p-3">
                                    {usernames.map((username) => {
                                        const isCurrentUser = username === user.name;
                                        const checkbox = (
                                            <label
                                                className="flex items-center gap-2 text-sm text-[#39495f]"
                                                key={username}
                                                tabIndex={isCurrentUser ? 0 : undefined}
                                                aria-describedby={
                                                    isCurrentUser ? 'vault-current-user-tooltip' : undefined
                                                }
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedUsernames.includes(username)}
                                                    onChange={(event) => {
                                                        setSelectedUsernames((current) =>
                                                            event.target.checked
                                                                ? [...current, username]
                                                                : current.filter((selected) => selected !== username),
                                                        );
                                                    }}
                                                    disabled={isCurrentUser}
                                                />
                                                {username}
                                            </label>
                                        );

                                        return isCurrentUser ? (
                                            <Tooltip
                                                key={username}
                                                content={SELF_USER_TOOLTIP}
                                                id="vault-current-user-tooltip"
                                            >
                                                {checkbox}
                                            </Tooltip>
                                        ) : (
                                            checkbox
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="m-0 text-xs text-[#8995a4]">선택할 수 있는 사용자가 없습니다.</p>
                            )}
                        </section>
                    </div>
                </div>
            </div>
            {error && (
                <p className="m-0 text-xs text-[#b94d48]" role="alert">
                    {error}
                </p>
            )}
            {notice && (
                <p className="m-0 text-xs text-[#43835a]" role="status">
                    {notice}
                </p>
            )}
            <button
                className="w-fit rounded-lg border border-[#e1e7ef] bg-white px-3 py-2 text-xs font-semibold text-[#63748b]"
                type="button"
                onClick={clearToken}
            >
                Vault 로그아웃
            </button>
        </section>
    );
}
