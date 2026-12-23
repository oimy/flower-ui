import { postUserpassLogin } from '@apis/vault/userpass.api';
import type { UserpassLogin } from '@apis/vault/userpass.model';
import { parseVaultLoginResponse } from '@apis/vault/vault.util';
import useRequest from '@hooks/use-request';
import { useVaultTokenStore } from '@hooks/use-vault-token-store';
import { useState } from 'react';

export default function VaultAuthPartial({ onCancel }: { onCancel: () => void }) {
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
            })
            .catch(() => setError('로그인에 실패했습니다. 사용자 이름과 비밀번호를 확인해 주세요.'));
    };

    return (
        <section className="flex flex-col gap-5">
            <div>
                <p className="mb-1 text-xs font-bold tracking-[1.5px] text-[#626c5b]">VAULT AUTH</p>
                <h2 className="text-xl font-bold text-[#354132]">Vault 로그인</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#626c5b]">
                    로그인 토큰은 만료되거나 로그아웃할 때까지 이 브라우저에 저장됩니다.
                </p>
            </div>
            <form className="flex flex-col gap-3" onSubmit={handleLogin}>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#52604d]">
                    사용자 이름
                    <input
                        autoComplete="username"
                        className="rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                        value={credentials.username}
                        onChange={(event) => setCredentials({ ...credentials, username: event.target.value })}
                        required
                    />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#52604d]">
                    비밀번호
                    <input
                        autoComplete="current-password"
                        className="rounded-xl border border-[#dfe7da] bg-white px-3.5 py-3 text-sm text-[#374234] outline-none transition focus:border-[#8da47e] focus:ring-4 focus:ring-[#e8efe2]"
                        type="password"
                        value={credentials.password}
                        onChange={(event) => setCredentials({ ...credentials, password: event.target.value })}
                        required
                    />
                </label>
                {error && (
                    <p className="m-0 text-xs text-[#ae4844]" role="alert">
                        {error}
                    </p>
                )}
                <button
                    className="mt-1 min-h-11 rounded-full bg-[#5f7952] px-4 text-sm font-semibold text-white transition hover:bg-[#4f6744] disabled:opacity-50"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? '로그인 중...' : '로그인'}
                </button>
                <button
                    className="min-h-11 rounded-full px-4 text-sm font-semibold text-[#626c5b] transition hover:bg-[#f1f4ee]"
                    type="button"
                    onClick={onCancel}
                >
                    닫기
                </button>
            </form>
        </section>
    );
}
