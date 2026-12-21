import { postAppRoleId, postAppSecretId } from '@apis/vault/approle.api';
import { getTokenHeader } from '@apis/vault/vault.util';
import useRequest from '@hooks/use-request';
import useVaultAuthRequired from '@hooks/use-vault-auth-required';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import { isAxiosError } from 'axios';
import { useState } from 'react';

const fieldClass =
    'w-full rounded-lg border border-[#e2e8ef] bg-[#fbfcfe] px-3 py-2.5 text-sm text-[#29374a] outline-none focus:border-[#9dbcf0]';

export default function VaultAppRolePage() {
    const user = useVaultAuthRequired();
    const clearToken = useVaultTokenStore((state) => state.clearToken);
    const [applicationName, setApplicationName] = useState('');
    const [roleId, setRoleId] = useState('');
    const [secretId, setSecretId] = useState('');
    const [error, setError] = useState('');
    const [copied, setCopied] = useState<'role' | 'secret' | ''>('');
    const { fetch: fetchRoleId, loading: roleIdLoading } = useRequest(postAppRoleId);
    const { fetch: fetchSecretId, loading: secretIdLoading } = useRequest(postAppSecretId);

    if (!user) {
        return (
            <div className="flex h-full w-full overflow-auto p-[30px_34px] text-sm text-[#7a8798] max-[760px]:p-[20px_14px]">
                Vault 로그인을 확인하고 있습니다...
            </div>
        );
    }

    const handleGetRoleId = () => {
        setError('');
        setCopied('');
        fetchRoleId({ path: { approleName: applicationName.trim() }, headers: getTokenHeader(user.token) })
            .then((response) => {
                const roleId = response.data?.roleId;
                if (typeof roleId !== 'string') throw new Error('Role ID 응답 형식이 올바르지 않습니다.');
                setRoleId(roleId);
            })
            .catch((requestError: unknown) => {
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('Role ID를 가져오지 못했습니다. 어플리케이션 이름과 토큰을 확인해 주세요.');
            });
    };

    const handleGetSecretId = () => {
        setError('');
        setCopied('');
        fetchSecretId({ path: { approleName: applicationName.trim() }, headers: getTokenHeader(user.token) })
            .then((response) => {
                const secretId = response.wrapInfo?.token;
                if (typeof secretId !== 'string') throw new Error('Secret ID 응답 형식이 올바르지 않습니다.');
                setSecretId(secretId);
            })
            .catch((requestError: unknown) => {
                if (isAxiosError(requestError) && requestError.response?.status === 401) clearToken();
                setError('Secret ID를 발급하지 못했습니다. 어플리케이션 이름과 토큰을 확인해 주세요.');
            });
    };

    const handleCopy = async (value: string, field: 'role' | 'secret') => {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(field);
            setError('');
        } catch {
            setError('클립보드에 복사하지 못했습니다. 브라우저의 클립보드 권한을 확인해 주세요.');
        }
    };

    return (
        <section className="flex h-full w-full flex-col gap-6 overflow-auto p-[30px_34px] text-[#202b3c] max-[760px]:gap-4.5 max-[760px]:p-[20px_14px]">
            <header>
                <p className="mb-1 text-[11px] font-bold tracking-[1.5px] text-[#7a8aa0]">VAULT</p>
                <h1 className="m-0 text-[25px] font-bold tracking-[-0.8px] text-[#182538]">AppRole 인증 정보</h1>
                <p className="mt-2 text-[13px] text-[#7a8798]">
                    어플리케이션의 Role ID와 Secret ID를 발급하고 복사합니다.
                </p>
            </header>

            <section className="flex max-w-180 flex-col gap-5 rounded-2xl border border-[#e8edf3] bg-white p-5 shadow-[0_4px_16px_rgb(22_46_78/3%)]">
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#5d6c80]">
                    어플리케이션 이름
                    <input
                        className={fieldClass}
                        value={applicationName}
                        onChange={(event) => {
                            setApplicationName(event.target.value);
                            setRoleId('');
                            setSecretId('');
                            setCopied('');
                        }}
                        required
                    />
                </label>
                <div className="flex flex-wrap gap-2">
                    <button
                        className="min-h-9 rounded-lg bg-[#326fd2] px-3 text-xs font-semibold text-white disabled:opacity-50"
                        type="button"
                        onClick={handleGetRoleId}
                        disabled={!applicationName.trim() || roleIdLoading}
                    >
                        {roleIdLoading ? '가져오는 중...' : 'Role ID 가져오기'}
                    </button>
                    <button
                        className="min-h-9 rounded-lg border border-[#dce6f4] bg-[#f5f8fd] px-3 text-xs font-semibold text-[#3260a0] disabled:opacity-50"
                        type="button"
                        onClick={handleGetSecretId}
                        disabled={!applicationName.trim() || secretIdLoading}
                    >
                        {secretIdLoading ? '발급 중...' : 'Secret ID 발급'}
                    </button>
                </div>

                {roleId && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#edf0f4] bg-[#fbfcfe] p-3">
                        <div className="min-w-0">
                            <p className="mb-1 text-[11px] font-semibold text-[#7a8798]">Role ID</p>
                            <code className="break-all text-sm text-[#34445a]">{roleId}</code>
                        </div>
                        <button
                            className="min-h-8 shrink-0 rounded-lg border border-[#e1e7ef] bg-white px-3 text-xs font-semibold text-[#63748b]"
                            type="button"
                            onClick={() => void handleCopy(roleId, 'role')}
                        >
                            {copied === 'role' ? '복사됨' : '복사'}
                        </button>
                    </div>
                )}
                {secretId && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#edf0f4] bg-[#fbfcfe] p-3">
                        <div className="min-w-0">
                            <p className="mb-1 text-[11px] font-semibold text-[#7a8798]">Secret ID</p>
                            <code className="break-all text-sm text-[#34445a]">{secretId}</code>
                        </div>
                        <button
                            className="min-h-8 shrink-0 rounded-lg border border-[#e1e7ef] bg-white px-3 text-xs font-semibold text-[#63748b]"
                            type="button"
                            onClick={() => void handleCopy(secretId, 'secret')}
                        >
                            {copied === 'secret' ? '복사됨' : '복사'}
                        </button>
                    </div>
                )}
                {error && (
                    <p className="m-0 text-xs text-[#b94d48]" role="alert">
                        {error}
                    </p>
                )}
            </section>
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
