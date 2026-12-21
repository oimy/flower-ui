import { postUserpassLogin } from '@apis/vault/userpass.api';
import type { UserpassLogin } from '@apis/vault/userpass.model';
import { parseVaultLoginResponse } from '@apis/vault/vault.util';
import useRequest from '@hooks/use-request';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import { useState } from 'react';

export default function VaultAuthPartial({ onSuccess }: { onSuccess?: () => void }) {
    const [credentials, setCredentials] = useState<UserpassLogin>({ username: '', password: '' });
    const [error, setError] = useState('');
    const { fetch: login, loading } = useRequest(postUserpassLogin);
    const setUser = useVaultTokenStore((state) => state.setUser);

    const handleLogin = (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        login({ body: credentials })
            .then((response) => {
                const loginResult = parseVaultLoginResponse(response);
                if (!loginResult) {
                    setError('로그인 응답에서 토큰을 받지 못했습니다.');
                    return;
                }
                setUser(credentials.username, loginResult.token, loginResult.expiresAtMs);
                onSuccess?.();
            })
            .catch(() => setError('로그인에 실패했습니다. 사용자 이름과 비밀번호를 확인해 주세요.'));
    };

    return (
        <section className="mx-auto flex w-full max-w-110 flex-col gap-5 rounded-2xl border border-[#e8edf3] bg-white p-6 shadow-[0_4px_16px_rgb(22_46_78/3%)]">
            <div>
                <p className="mb-1 text-[11px] font-bold tracking-[1.5px] text-[#7a8aa0]">VAULT AUTH</p>
                <h1 className="m-0 text-xl font-bold text-[#182538]">Vault 로그인</h1>
                <p className="mt-2 text-xs leading-relaxed text-[#7a8798]">
                    로그인 토큰은 만료되거나 로그아웃할 때까지 이 브라우저에 저장됩니다.
                </p>
            </div>
            <form className="flex flex-col gap-3" onSubmit={handleLogin}>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#5d6c80]">
                    사용자 이름
                    <input
                        autoComplete="username"
                        className="rounded-lg border border-[#e2e8ef] bg-[#fbfcfe] px-3 py-2.5 text-sm text-[#29374a] outline-none focus:border-[#9dbcf0]"
                        value={credentials.username}
                        onChange={(event) => setCredentials({ ...credentials, username: event.target.value })}
                        required
                    />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#5d6c80]">
                    비밀번호
                    <input
                        autoComplete="current-password"
                        className="rounded-lg border border-[#e2e8ef] bg-[#fbfcfe] px-3 py-2.5 text-sm text-[#29374a] outline-none focus:border-[#9dbcf0]"
                        type="password"
                        value={credentials.password}
                        onChange={(event) => setCredentials({ ...credentials, password: event.target.value })}
                        required
                    />
                </label>
                {error && (
                    <p className="m-0 text-xs text-[#b94d48]" role="alert">
                        {error}
                    </p>
                )}
                <button
                    className="mt-1 min-h-10 rounded-lg bg-[#326fd2] px-4 text-sm font-semibold text-white disabled:opacity-50"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? '로그인 중...' : '로그인'}
                </button>
            </form>
        </section>
    );
}
